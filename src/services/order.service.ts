import {request} from '@/network/http';
import type {CartItem} from '@/governors/cart/cart.governor';
import type {Ticket,Status} from '@/governors/order/order.governor';
type ServerOrder={id:string;phone:string;created_at:string;status:Status;items:{name:string;size:string;quantity:number;price:number}[]};
function toTicket(value:ServerOrder):Ticket{
 const d=new Date(value.created_at);
 return {id:value.id,date:[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'),time:d.toTimeString().slice(0,5),phone:value.phone,customer:'Cliente',status:value.status,items:value.items.map(i=>({name:i.name+(i.size?' ('+i.size+')':''),quantity:i.quantity,price:i.price}))};
}
export async function createOrder(id:string,phone:string,items:CartItem[]){
 return toTicket(await request<ServerOrder>('/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,phone,items:items.map(({productId,size,quantity})=>({productId,size,quantity}))})}));
}
export async function fetchOrders(token:string,phone?:string){
 return (await request<ServerOrder[]>('/orders'+(phone?'?phone='+encodeURIComponent(phone):''),{headers:{Authorization:'Bearer '+token}})).map(toTicket);
}
export async function updateStatus(token:string,id:string,status:Status){
 return request('/orders/'+encodeURIComponent(id)+'/status',{method:'PATCH',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({status})});
}
