import {createHash,timingSafeEqual} from 'node:crypto';
import Stripe from 'stripe';
import {z} from 'zod';
import {transaction} from '../../database/connection.js';
import {HttpError} from '../../shared/errors.js';
import {publish} from '../../realtime/websocket.js';
import {getOrder} from '../orders/model.js';
import * as model from './model.js';
const schema=z.object({id:z.string().uuid(),buyerToken:z.string().regex(/^[a-f0-9]{64}$/),phone:z.string().regex(/^\+[1-9][0-9]{7,14}$/),items:z.array(z.object({productId:z.string().min(1).max(80),size:z.enum(['','CH','M','G']),quantity:z.number().int().min(1).max(99)})).min(1).max(50)});
const hash=(token:string)=>createHash('sha256').update(token).digest('hex');
function authorized(p:model.Payment,token:string){
 return /^[a-f0-9]{64}$/.test(token)&&!!p.buyer_token_hash&&/^[a-f0-9]{64}$/.test(p.buyer_token_hash)&&timingSafeEqual(Buffer.from(p.buyer_token_hash,'hex'),Buffer.from(hash(token),'hex'));
}
function stripe(){
 const key=process.env.STRIPE_SECRET_KEY??'';
 if(!key.startsWith('sk_test_'))throw new HttpError(503,'Stripe Sandbox no configurado');
 // An isolated test runner may direct the real SDK to a local fake provider.
 const mock=process.env.NODE_ENV==='test'&&process.env.QA_STRIPE_LOCAL==='1';
 return new Stripe(key,{timeout:10000,maxNetworkRetries:mock?0:1,...(mock?{host:'stripe-mock',port:12111,protocol:'http' as const}:{})});
}
const notify=(order=false)=>{if(order)publish('order.created',true);publish('stock.updated',true);publish('availability.updated');};
export async function start(input:unknown){
 const value=schema.parse(input),api=stripe();
 const origin=process.env.FRONTEND_ORIGIN??'http://localhost:3000';
 const result=await transaction(async c=>{
  await model.lock(c);
  const old=await model.get(c,value.id);
  if(old){
   if(!authorized(old,value.buyerToken))throw new HttpError(403,'Pago no autorizado');
   if(old.phone!==value.phone||JSON.stringify(old.lines.map(({productId,size,quantity})=>({productId,size,quantity})))!==JSON.stringify(value.items))throw new HttpError(409,'Identificador de pago en uso');
   if(old.status!=='pending'||!old.checkout_url)throw new HttpError(409,'Pago ya finalizado');
   return {id:old.id,url:old.checkout_url};
  }
  const q=await model.quote(c,value.items);
  const session=await api.checkout.sessions.create({mode:'payment',payment_method_types:['card'],line_items:q.lines.map(l=>({quantity:l.quantity,price_data:{currency:'usd',unit_amount:l.unitCents,product_data:{name:l.name+(l.size?' ('+l.size+')':'')}}})),client_reference_id:value.id,metadata:{paymentId:value.id},success_url:origin+'/pago?resultado=retorno',cancel_url:origin+'/pago?resultado=cancelado',expires_at:Math.floor(Date.now()/1000)+35*60},{idempotencyKey:'donremolo-'+value.id});
  if(session.livemode||!session.url)throw Error('Invalid test Checkout session');
  await c.query('INSERT INTO payments(id,phone,lines,needs,total_cents,currency,status,stripe_session_id,checkout_url,buyer_token_hash) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)',[value.id,value.phone,JSON.stringify(q.lines),JSON.stringify(q.needs),q.total,'usd','pending',session.id,session.url,hash(value.buyerToken)]);
  return {id:value.id,url:session.url};
 });
 notify();return result;
}
async function apply(session:Stripe.Checkout.Session,cancelled=false){
 if(session.livemode||!session.metadata?.paymentId)return;
 const id=z.string().uuid().safeParse(session.metadata.paymentId);if(!id.success)return;
 const change=await transaction(async c=>{
  await model.lock(c);
  const p=await model.get(c,id.data);
  if(!p||p.stripe_session_id!==session.id||p.status!=='pending')return null;
  if(session.status==='complete'&&session.payment_status==='paid'){
   if(session.amount_total!==p.total_cents||session.currency!==p.currency)throw Error('Payment amount mismatch');
   await model.finalize(c,p);return 'approved';
  }
  if(session.status==='expired'){await model.release(c,p,cancelled?'cancelled':'expired');return 'released';}
  return null;
 });
 if(change)notify(change==='approved');
}
export async function status(raw:unknown,token:string,cancel=false){
 const id=z.string().uuid().parse(raw);
 const p=await transaction(c=>model.get(c,id));
 if(!p)throw new HttpError(404,'Pago inexistente');
 if(!authorized(p,token))throw new HttpError(403,'Pago no autorizado');
 if(p.status==='pending'&&p.stripe_session_id){
  const api=stripe();let session=await api.checkout.sessions.retrieve(p.stripe_session_id);
  if(cancel&&session.status==='open'){
   try{session=await api.checkout.sessions.expire(session.id);}catch{session=await api.checkout.sessions.retrieve(session.id);}
  }
  await apply(session,cancel);
 }
 return transaction(async c=>{const current=await model.get(c,id);if(!current)throw new HttpError(404,'Pago inexistente');return {id,status:current.status,order:current.status==='approved'?await getOrder(c,id):null};});
}
export async function webhook(body:Buffer,signature:string){
 const secret=process.env.STRIPE_WEBHOOK_SECRET??'';
 if(!secret.startsWith('whsec_'))throw new HttpError(503,'Webhook no configurado');
 let event:Stripe.Event;
 try{event=stripe().webhooks.constructEvent(body,signature,secret);}catch{throw new HttpError(400,'Firma de webhook inválida');}
 if(event.livemode)throw new HttpError(400,'Solo modo de prueba');
 if(['checkout.session.completed','checkout.session.expired','checkout.session.async_payment_succeeded'].includes(event.type)){
  const session=event.data.object as Stripe.Checkout.Session;
  await apply(await stripe().checkout.sessions.retrieve(session.id));
 }
}

 // Claim a bounded batch with a retry lease; no provider I/O inside the claim transaction.
 export async function reconcilePending(intervalMs=60000){
  const rows=await transaction(async c=>(await c.query<{id:string;stripe_session_id:string}>(`
    WITH due AS (SELECT id FROM payments WHERE status='pending' AND reconcile_after<=now()
      ORDER BY reconcile_after,id LIMIT 10 FOR UPDATE SKIP LOCKED)
    UPDATE payments p SET reconcile_after=now()+($1::int * interval '1 millisecond')
    FROM due WHERE p.id=due.id RETURNING p.id,p.stripe_session_id`,[Math.max(intervalMs,1000)])).rows);
  if(!rows.length)return;
  const api=stripe();
  for(const row of rows){
   try{await apply(await api.checkout.sessions.retrieve(row.stripe_session_id));}
   catch{console.warn('Payment reconciliation deferred');}
  }
 }
 export function startReconciler(){
  const interval=process.env.NODE_ENV==='test'?1000:60000;
  if(process.env.NODE_ENV==='test'&&process.env.QA_RECONCILE==='0')return async()=>{};
  let stopped=false,timer:ReturnType<typeof setTimeout>|undefined,running:Promise<void>|undefined;
  const tick=()=>{if(stopped)return;running=reconcilePending(interval).catch(()=>console.warn('Payment reconciliation unavailable')).finally(()=>{if(!stopped)timer=setTimeout(tick,interval);});};
  timer=setTimeout(tick,interval);
  return async()=>{stopped=true;clearTimeout(timer);await running;};
 }
