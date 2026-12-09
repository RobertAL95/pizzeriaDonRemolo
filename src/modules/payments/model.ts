import type {PoolClient} from 'pg';
import {HttpError} from '../../shared/errors.js';
import {getOrder} from '../orders/model.js';
export type Line={productId:string;size:string;quantity:number;name:string;unitCents:number};
export type Need={supplyId:string;amount:number};
export type Payment={id:string;phone:string;lines:Line[];needs:Need[];total_cents:number;currency:string;status:'pending'|'approved'|'expired'|'cancelled';stripe_session_id:string|null;checkout_url:string|null;buyer_token_hash:string|null};
export async function lock(c:PoolClient){await c.query('SELECT pg_advisory_xact_lock(72191)');}
export async function get(c:PoolClient,id:string):Promise<Payment|undefined>{return (await c.query<Payment>('SELECT * FROM payments WHERE id=$1',[id])).rows[0];}
export async function quote(c:PoolClient,items:{productId:string;size:string;quantity:number}[]){
 const lines:Line[]=[],needs=new Map<string,number>();
 for(const item of items){
  const p=(await c.query('SELECT * FROM products WHERE id=$1',[item.productId])).rows[0];
  if(!p||p.display_only||(p.sizes?!item.size:!!item.size))throw new HttpError(409,'Producto o tamaño no disponible');
  const recipes=(await c.query('SELECT supply_id,quantity FROM recipes WHERE product_id=$1 AND size=$2',[item.productId,item.size])).rows;
  if(!recipes.length)throw new HttpError(409,'Producto sin receta');
  for(const rec of recipes)needs.set(rec.supply_id,(needs.get(rec.supply_id)??0)+Math.round(Number(rec.quantity)*1000)*item.quantity);
  lines.push({...item,name:p.name,unitCents:Math.round(Number(p.price)*100)*(item.size==='G'?3:item.size==='M'?2:1)});
 }
 const total=lines.reduce((n,l)=>n+l.unitCents*l.quantity,0);
 if(total<50||total>99999999)throw new HttpError(400,'Importe fuera del rango de prueba');
 for(const [id,amount] of needs){
  const result=await c.query('UPDATE supplies SET reserved=reserved+$2 WHERE id=$1 AND received-consumed-reserved >= $2 RETURNING id',[id,amount/1000]);
  if(!result.rowCount)throw new HttpError(409,'Insumos insuficientes');
 }
 return {lines,needs:[...needs].map(([supplyId,amount])=>({supplyId,amount:amount/1000})),total};
}
export async function finalize(c:PoolClient,p:Payment){
 const customer=(await c.query('INSERT INTO customers(phone) VALUES($1) ON CONFLICT(phone) DO UPDATE SET phone=EXCLUDED.phone RETURNING id',[p.phone])).rows[0];
 await c.query("INSERT INTO orders(id,customer_id,status,total) VALUES($1,$2,'En preparación',$3)",[p.id,customer.id,p.total_cents/100]);
 for(const n of p.needs){
  const result=await c.query('UPDATE supplies SET reserved=reserved-$2,consumed=consumed+$2 WHERE id=$1 AND reserved >= $2 RETURNING id',[n.supplyId,n.amount]);
  if(!result.rowCount)throw Error('Reservation invariant violated');
  await c.query('INSERT INTO stock_movements(supply_id,order_id,quantity) VALUES($1,$2,$3)',[n.supplyId,p.id,-n.amount]);
 }
 for(const l of p.lines)await c.query('INSERT INTO order_items(order_id,product_id,name,size,quantity,price) VALUES($1,$2,$3,$4,$5,$6)',[p.id,l.productId,l.name,l.size,l.quantity,l.unitCents/100]);
 await c.query("UPDATE payments SET status='approved' WHERE id=$1",[p.id]);
 return getOrder(c,p.id);
}
export async function release(c:PoolClient,p:Payment,status:'expired'|'cancelled'){
 for(const n of p.needs){const result=await c.query('UPDATE supplies SET reserved=reserved-$2 WHERE id=$1 AND reserved >= $2 RETURNING id',[n.supplyId,n.amount]);if(!result.rowCount)throw Error('Reservation invariant violated');}
 await c.query('UPDATE payments SET status=$2 WHERE id=$1',[p.id,status]);
}
