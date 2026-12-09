import {test,before,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,randomBytes} from 'node:crypto';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import pg from 'pg';
import Stripe from 'stripe';
const db=new pg.Pool({connectionString:process.env.DATABASE_URL});
const base='http://127.0.0.1:4000/api/v1',mock='http://stripe-mock:12111';
const stripe=new Stripe('sk_test_local_qa_not_real');
let child;
async function wait(url){for(let i=0;i<100;i++){try{if((await fetch(url,{signal:AbortSignal.timeout(1000)})).ok)return;}catch{}await new Promise(r=>setTimeout(r,200));}throw Error('Not ready: '+url);}
async function start(reconcile=false){child=spawn(process.execPath,['dist/app.js'],{stdio:'inherit',env:{...process.env,QA_RECONCILE:reconcile?'1':'0'}});await wait('http://127.0.0.1:4000/ready');}
async function stop(){if(child&&child.exitCode===null&&child.signalCode===null){const done=once(child,'exit');child.kill('SIGTERM');await done;}}
async function http(path,method='GET',body,headers={}){const res=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...headers},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(15000)});return {code:res.status,data:await res.json()};}
async function control(path,body={}){const r=await fetch(mock+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});assert.equal(r.status,200);return r.json();}
const draft=(quantity=1)=>({id:randomUUID(),buyerToken:randomBytes(32).toString('hex'),phone:'+12025550128',items:[{productId:'mozzarella',size:'CH',quantity}]});
const checkout=d=>http('/payments/checkout','POST',d);
async function create(d=draft()){const r=await checkout(d);assert.equal(r.code,201,JSON.stringify(r.data));return d;}
async function row(id){return (await db.query('SELECT status,stripe_session_id FROM payments WHERE id=$1',[id])).rows[0];}
async function inventory(){return (await db.query('SELECT id,received::float8,consumed::float8,reserved::float8 FROM supplies ORDER BY id')).rows;}
async function counts(id){const r=await db.query('SELECT (SELECT count(*)::int FROM orders WHERE id=$1) AS orders,(SELECT count(*)::int FROM stock_movements WHERE order_id=$1) AS movements',( [id]));return r.rows[0];}
async function event(d,type,signature=true,extra={}){
 const p=await row(d.id);const payload={id:'evt_'+d.id,object:'event',livemode:false,type,data:{object:{id:p.stripe_session_id}},...extra};
 const sig=signature?stripe.webhooks.generateTestHeaderString({payload:JSON.stringify(payload),secret:process.env.STRIPE_WEBHOOK_SECRET}):'t=1,v1=invalid';
 return http('/payments/webhook','POST',payload,{'stripe-signature':sig});
}
async function mark(d,fields){return control('/qa/session/'+(await row(d.id)).stripe_session_id,fields);}
before(async()=>{assert.equal(process.env.NODE_ENV,'test');assert.equal(process.env.DATABASE_URL,'postgresql://qa:qa_only@db:5432/donremolo_qa');await wait(mock+'/health');await start();});
after(async()=>{await stop();await db.end();});
beforeEach(async()=>{await stop();await db.query('TRUNCATE payments,stock_movements,order_items,orders,customers RESTART IDENTITY CASCADE');await db.query('UPDATE supplies SET received=100,consumed=0,reserved=0');await control('/qa/reset');await start();});
test('BE-001 cancellation releases reservation without order',async()=>{const initial=await inventory(),d=await create();assert.notDeepEqual(await inventory(),initial);const r=await http('/payments/'+d.id+'/cancel','POST',undefined,{'x-payment-token':d.buyerToken});assert.equal(r.data.status,'cancelled');assert.deepEqual(await inventory(),initial);assert.deepEqual(await counts(d.id),{orders:0,movements:0});});
test('BE-002 expiration webhook releases inventory without customer return',async()=>{const initial=await inventory(),d=await create();await mark(d,{status:'expired'});assert.equal((await event(d,'checkout.session.expired')).code,200);assert.equal((await row(d.id)).status,'expired');assert.deepEqual(await inventory(),initial);assert.equal((await counts(d.id)).orders,0);});
test('BE-003 concurrent duplicate signed webhooks create exactly one order',async()=>{const d=await create();await mark(d,{status:'complete',payment_status:'paid'});const responses=await Promise.all(Array.from({length:5},()=>event(d,'checkout.session.completed')));assert.ok(responses.every(r=>r.code===200));assert.deepEqual(await counts(d.id),{orders:1,movements:4});const stock=await inventory();assert.equal(stock.find(x=>x.id==='cheese').consumed,0.2);assert.ok(stock.every(x=>x.reserved===0));});
test('BE-004 invalid signature rejects notification',async()=>{const d=await create(),initial=await inventory();await mark(d,{status:'complete',payment_status:'paid'});assert.equal((await event(d,'checkout.session.completed',false)).code,400);assert.equal((await row(d.id)).status,'pending');assert.equal((await counts(d.id)).orders,0);assert.deepEqual(await inventory(),initial);});
test('BE-005 external provider outage rolls back reservation',async()=>{const initial=await inventory(),d=draft();await control('/qa/fail');assert.equal((await checkout(d)).code,500);assert.equal(await row(d.id),undefined);assert.deepEqual(await inventory(),initial);await create(d);assert.equal((await row(d.id)).status,'pending');});
test('BE-007 concurrent purchases cannot oversell',async()=>{await db.query("UPDATE supplies SET received=0.2 WHERE id='cheese'");const a=draft(),b=draft(),results=await Promise.all([checkout(a),checkout(b)]);assert.deepEqual(results.map(r=>r.code).sort(),[201,409]);assert.equal((await inventory()).find(x=>x.id==='cheese').reserved,0.2);});
test('BE-010 direct order and unauthenticated admin reads blocked',async()=>{assert.equal((await http('/orders','POST',draft())).code,403);assert.equal((await http('/orders')).code,401);assert.equal((await http('/inventory/stock')).code,401);});
test('BE-011 unpaid and mismatched amount cannot create order',async()=>{const d=await create();assert.equal((await event(d,'checkout.session.completed')).code,200);assert.equal((await counts(d.id)).orders,0);await mark(d,{status:'complete',payment_status:'paid',amount_total:999});assert.equal((await event(d,'checkout.session.completed')).code,500);assert.equal((await counts(d.id)).orders,0);});
test('BE-012 server restart and missed webhook recovered by status query',async()=>{const d=await create();await stop();await mark(d,{status:'complete',payment_status:'paid'});await start();const r=await http('/payments/'+d.id,'GET',undefined,{'x-payment-token':d.buyerToken});assert.equal(r.code,200);assert.equal(r.data.status,'approved');assert.equal(r.data.order.id,d.id);assert.equal((await counts(d.id)).orders,1);});
test('BE-013 repeated checkout identifier does not reserve twice',async()=>{const d=await create(),initial=await inventory();assert.equal((await checkout(d)).code,201);assert.deepEqual(await inventory(),initial);});
test('BE-014 receipt and cancel require matching buyer token',async()=>{
 const d=await create(),initial=await inventory();
 assert.equal((await http('/payments/'+d.id)).code,403);
 const wrong={'x-payment-token':randomBytes(32).toString('hex')};
 assert.equal((await http('/payments/'+d.id+'/cancel','POST',undefined,wrong)).code,403);
 assert.equal((await checkout({...d,buyerToken:wrong['x-payment-token']})).code,403);
 assert.deepEqual(await inventory(),initial);
 assert.equal((await row(d.id)).status,'pending');
 await mark(d,{status:'complete',payment_status:'paid'});await event(d,'checkout.session.completed');
 assert.equal((await http('/payments/'+d.id)).code,403);
 assert.equal((await http('/payments/'+d.id,'GET',undefined,wrong)).code,403);
 const ok=await http('/payments/'+d.id,'GET',undefined,{'x-payment-token':d.buyerToken});
 assert.equal(ok.code,200);assert.equal(ok.data.order.id,d.id);
 const stored=(await db.query('SELECT buyer_token_hash FROM payments WHERE id=$1',[d.id])).rows[0].buyer_token_hash;
 assert.notEqual(stored,d.buyerToken);assert.match(stored,/^[a-f0-9]{64}$/);
});
async function untilStatus(id,status){
 for(let i=0;i<60;i++){if((await row(id)).status===status)return;await new Promise(r=>setTimeout(r,250));}
 assert.fail('Background reconciliation did not reach '+status);
}
test('BE-015 lost expiration webhook is reconciled without client traffic',async()=>{
 const initial=await inventory(),d=await create();await stop();await mark(d,{status:'expired'});await start(true);
 await untilStatus(d.id,'expired');assert.deepEqual(await inventory(),initial);assert.equal((await counts(d.id)).orders,0);
});
test('BE-016 lost paid webhook is reconciled exactly once',async()=>{
 const d=await create();await stop();await mark(d,{status:'complete',payment_status:'paid'});await start(true);
 await untilStatus(d.id,'approved');assert.deepEqual(await counts(d.id),{orders:1,movements:4});
 assert.equal((await event(d,'checkout.session.completed')).code,200);
 assert.deepEqual(await counts(d.id),{orders:1,movements:4});
});
