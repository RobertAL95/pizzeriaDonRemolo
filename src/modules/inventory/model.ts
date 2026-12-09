import {pool} from '../../database/connection.js';
export async function catalog(){
 const [categories,products,info]=await Promise.all([
 pool.query('SELECT * FROM categories ORDER BY label'),
 pool.query(`SELECT p.id,p.category,p.name,p.image,p.price::float8 AS price,p.ingredients,p.sizes,p.display_only AS "displayOnly",
 NOT p.display_only AND EXISTS(SELECT 1 FROM recipes r WHERE r.product_id=p.id AND r.size=CASE WHEN p.sizes THEN 'CH' ELSE '' END)
 AND NOT EXISTS(SELECT 1 FROM recipes r JOIN supplies s ON s.id=r.supply_id WHERE r.product_id=p.id AND r.size=CASE WHEN p.sizes THEN 'CH' ELSE '' END AND s.received-s.consumed-s.reserved<r.quantity) AS available
 FROM products p ORDER BY p.name`),
 pool.query('SELECT name,phone,hours,payment_delivery,notice FROM business_info WHERE id=1')]);
 return {categories:categories.rows,products:products.rows.map(({available,...p})=>p),availability:Object.fromEntries(products.rows.map(p=>[p.id,p.available])),businessInfo:info.rows[0]};
}
export async function stock(){return (await pool.query('SELECT id,name,unit,received::float8,consumed::float8,reserved::float8 FROM supplies ORDER BY name')).rows;}
export async function addCategory(value:{id:string;label:string;image:string;icon:string}){await pool.query('INSERT INTO categories(id,label,image,icon) VALUES($1,$2,$3,$4)',[value.id,value.label,value.image,value.icon]);}
export async function updateBusiness(value:{name:string;phone:string;hours:string;payment_delivery:string;notice:string}){await pool.query('UPDATE business_info SET name=$1,phone=$2,hours=$3,payment_delivery=$4,notice=$5 WHERE id=1',[value.name,value.phone,value.hours,value.payment_delivery,value.notice]);}
