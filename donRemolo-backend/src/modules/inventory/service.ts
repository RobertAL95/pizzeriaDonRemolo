import {randomUUID} from 'node:crypto';
import {z} from 'zod';
import {transaction} from '../../database/connection.js';
import {HttpError} from '../../shared/errors.js';
import {publish} from '../../realtime/websocket.js';
import * as model from './model.js';
const id=z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/);
const image=z.string().max(120).regex(/^[a-zA-Z0-9_.-]*$/);
const quantity=z.number().positive().max(1000000).refine(n=>Math.abs(n*1000-Math.round(n*1000))<1e-6,'Máximo tres decimales');
export const getCatalog=model.catalog;
export const getStock=model.stock;
export async function createCategory(input:unknown){const value=z.object({id,label:z.string().trim().min(1).max(100),image:image.default(''),icon:z.string().max(12).default('')}).parse(input);await model.addCategory(value);publish('catalog.updated');return value;}
export async function createProduct(input:unknown){
 const value=z.object({id,category:id,name:z.string().trim().min(1).max(100),image:image.default(''),price:z.number().nonnegative().max(100000),ingredients:z.array(z.string().max(200)).max(50),sizes:z.boolean().default(false),recipes:z.array(z.object({size:z.enum(['','CH','M','G']),supplyId:id,quantity})).min(1).max(150)}).parse(input);
 const sizes=value.sizes?['CH','M','G']:[''];
 if(value.recipes.some(r=>!sizes.includes(r.size))||sizes.some(size=>!value.recipes.some(r=>r.size===size)))throw new HttpError(400,'Recetas requeridas para cada tamaño');
 await transaction(async c=>{
  await c.query('INSERT INTO products(id,category,name,image,price,ingredients,sizes) VALUES($1,$2,$3,$4,$5,$6,$7)',[value.id,value.category,value.name,value.image,value.price,value.ingredients,value.sizes]);
  for(const recipe of value.recipes)await c.query('INSERT INTO recipes(product_id,size,supply_id,quantity) VALUES($1,$2,$3,$4)',[value.id,recipe.size,recipe.supplyId,recipe.quantity]);
 });
 publish('catalog.updated');return value;
}
export async function replenish(input:unknown){
 const value=z.object({id:id.optional(),name:z.string().trim().min(1).max(100),unit:z.enum(['kg','g','l','ml','unidades']),quantity}).parse(input);
 if(value.unit==='unidades'&&!Number.isInteger(value.quantity))throw new HttpError(400,'Cantidad entera requerida');
 const result=await transaction(async c=>{
  // Serialize stock writes with order transactions.
  await c.query('SELECT pg_advisory_xact_lock(72191)');
  const existing=(await c.query('SELECT * FROM supplies WHERE id=$1 OR lower(name)=lower($2)',[value.id??'',value.name])).rows;
  if(existing.length>1)throw new HttpError(409,'Identificador y nombre no coinciden');
  let supplyId=existing[0]?.id??randomUUID();
  if(existing[0]&&existing[0].unit!==value.unit)throw new HttpError(409,'Unidad incompatible');
  if(existing[0])await c.query('UPDATE supplies SET received=received+$2 WHERE id=$1',[supplyId,value.quantity]);
  else await c.query('INSERT INTO supplies(id,name,unit,received) VALUES($1,$2,$3,$4)',[supplyId,value.name,value.unit,value.quantity]);
  await c.query('INSERT INTO stock_movements(supply_id,quantity) VALUES($1,$2)',[supplyId,value.quantity]);
  return (await c.query('SELECT id,name,unit,received::float8,consumed::float8 FROM supplies WHERE id=$1',[supplyId])).rows[0];
 });
 publish('stock.updated',true);publish('availability.updated');return result;
}
export async function saveBusiness(input:unknown){const value=z.object({name:z.string().trim().min(1).max(100),phone:z.string().max(30),hours:z.string().max(200),payment_delivery:z.string().max(500),notice:z.string().max(500)}).parse(input);await model.updateBusiness(value);publish('catalog.updated');return value;}
