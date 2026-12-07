import {z} from 'zod';
import {transaction} from '../../database/connection.js';
import {HttpError} from '../../shared/errors.js';
import {publish} from '../../realtime/websocket.js';
import * as model from './model.js';
const phoneSchema=z.string().trim().transform(s=>s.replace(/[\s().-]/g,'')).pipe(z.string().regex(/^\+[1-9][0-9]{7,14}$/));
const statusSchema=z.enum(['En preparación','Enviando','Entregado']);
const orderSchema=z.object({id:z.string().uuid(),phone:phoneSchema,items:z.array(z.object({productId:z.string().min(1).max(80),size:z.enum(['','CH','M','G']),quantity:z.number().int().min(1).max(99)})).min(1).max(50)});
export async function createOrder(input:unknown){
 const value=orderSchema.parse(input);
 const ticket=await transaction(async c=>{
  await c.query('SELECT pg_advisory_xact_lock(72191)');
  if(await model.getOrder(c,value.id))throw new HttpError(409,'Pedido ya registrado');
  const needs=new Map<string,number>();
  const lines:{productId:string;name:string;size:string;quantity:number;price:number}[]=[];
  let cents=0;
  for(const item of value.items){
   const product=(await c.query('SELECT * FROM products WHERE id=$1',[item.productId])).rows[0];
   if(!product||product.display_only||(product.sizes?!item.size:!!item.size))throw new HttpError(409,'Producto o tamaño no disponible');
   const recipes=(await c.query('SELECT supply_id,quantity FROM recipes WHERE product_id=$1 AND size=$2',[item.productId,item.size])).rows;
   if(!recipes.length)throw new HttpError(409,'Producto sin receta');
   for(const recipe of recipes)needs.set(recipe.supply_id,(needs.get(recipe.supply_id)??0)+Math.round(Number(recipe.quantity)*1000)*item.quantity);
   const priceCents=Math.round(Number(product.price)*100)*(item.size==='G'?3:item.size==='M'?2:1);
   cents+=priceCents*item.quantity;
   lines.push({...item,name:product.name,price:priceCents/100});
  }
  const customer=(await c.query('INSERT INTO customers(phone) VALUES($1) ON CONFLICT(phone) DO UPDATE SET phone=EXCLUDED.phone RETURNING id',[value.phone])).rows[0];
  await c.query("INSERT INTO orders(id,customer_id,status,total) VALUES($1,$2,'En preparación',$3)",[value.id,customer.id,cents/100]);
  for(const [supplyId,amount] of needs){
   const result=await c.query('UPDATE supplies SET consumed=consumed+$2 WHERE id=$1 AND received-consumed >= $2 RETURNING id',[supplyId,amount/1000]);
   if(!result.rowCount)throw new HttpError(409,'Insumos insuficientes');
   await c.query('INSERT INTO stock_movements(supply_id,order_id,quantity) VALUES($1,$2,$3)',[supplyId,value.id,-amount/1000]);
  }
  for(const line of lines)await c.query('INSERT INTO order_items(order_id,product_id,name,size,quantity,price) VALUES($1,$2,$3,$4,$5,$6)',[value.id,line.productId,line.name,line.size,line.quantity,line.price]);
  return model.getOrder(c,value.id);
 });
 publish('order.created',true);publish('stock.updated',true);publish('availability.updated');return ticket;
}
export async function listOrders(phone:unknown){return model.listOrders(phone===undefined?undefined:phoneSchema.parse(phone));}
export async function changeStatus(id:unknown,input:unknown){const value=z.object({status:statusSchema}).parse(input);const result=await model.changeStatus(z.string().uuid().parse(id),value.status);if(!result)throw new HttpError(404,'Pedido inexistente');publish('order.updated',true);return result;}
