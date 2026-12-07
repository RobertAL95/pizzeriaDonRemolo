import { govern } from '@nanostate/core';
import type { CartItem } from '../cart/cart.governor';

export const statuses = ['En preparación','Enviando','Entregado'] as const;
export type Status = typeof statuses[number];
export type Ticket = {id:string;date:string;time:string;phone:string;customer:string;items:{name:string;quantity:number;price:number}[];status:Status};
export type OrderCommand = {type:'create';ticket:Ticket}|{type:'status';id:string;status:Status};
export const orderGovernor = govern('OrderGovernor',({state})=>{
  const orders=state<Ticket[]>('orders',[]);
  const order=state<Ticket|null>('order',null);
  const command=state<OrderCommand|null>('command',null);
  command.signal(0,'Validate order',({value,read})=>{
    if(!value)return;
    if(value.type==='create'){
      if(!value.ticket.items.length||!/^\+\d{8,15}$/.test(value.ticket.phone)||read(orders).some(item=>item.id===value.ticket.id))throw Error('Pedido inválido');
    }else if(!read(orders).some(item=>item.id===value.id)||!statuses.includes(value.status))throw Error('Estado inválido');
  });
  command.signal(1,'Publish order',async ({value,read,set})=>{
    if(!value)return;
    if(value.type==='create'){
      await set(orders,[value.ticket,...read(orders)],{silent:true});
      await set(order,value.ticket,{silent:true});
    }else{
      await set(orders,read(orders).map(item=>item.id===value.id?{...item,status:value.status}:item),{silent:true});
      const last=read(order);
      if(last?.id===value.id)await set(order,{...last,status:value.status},{silent:true});
    }
  });
  return {orders,order,command};
});
export function createTicket(items:CartItem[],phone:string):Ticket {
  const now=new Date();
  return {id:crypto.randomUUID().slice(0,8).toUpperCase(),date:[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-'),time:now.toTimeString().slice(0,5),phone,customer:'Cliente demo',items:items.map(item=>({name:item.name+(item.size?' ('+item.size+')':''),quantity:item.quantity,price:item.price})),status:'En preparación'};
}
