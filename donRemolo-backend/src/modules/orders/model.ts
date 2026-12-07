import {pool} from '../../database/connection.js';
import type {PoolClient} from 'pg';
const select=`SELECT o.id,o.status,o.created_at,o.total::float8,c.phone,
 COALESCE((SELECT json_agg(json_build_object('name',i.name,'size',i.size,'quantity',i.quantity,'price',i.price::float8) ORDER BY i.id) FROM order_items i WHERE i.order_id=o.id),'[]'::json) AS items
 FROM orders o JOIN customers c ON c.id=o.customer_id`;
export async function listOrders(phone?:string){return (await pool.query(select+(phone?' WHERE c.phone=$1':'')+' ORDER BY o.created_at DESC LIMIT 200',phone?[phone]:[])).rows;}
export async function getOrder(client:PoolClient,id:string){return (await client.query(select+' WHERE o.id=$1',[id])).rows[0];}
export async function changeStatus(id:string,status:string){return (await pool.query('UPDATE orders SET status=$2 WHERE id=$1 RETURNING id,status',[id,status])).rows[0];}
