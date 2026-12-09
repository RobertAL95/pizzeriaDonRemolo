import {govern} from '@nanostate/core';
import type {Ticket} from '@/governors/order/order.governor';
export type PaymentStatus='idle'|'starting'|'pending'|'approved'|'expired'|'cancelled'|'error';
export type PaymentSnapshot={id:string|null;status:PaymentStatus;order:Ticket|null;error?:string};
export const paymentGovernor=govern('PaymentGovernor',({state})=>{
 const initial:PaymentSnapshot={id:null,status:'idle',order:null};
 const payment=state('payment',initial);
 const update=state('update',initial);
 update.signal(0,'Validate payment snapshot',({value})=>{
  if(value.status==='approved'&&(!value.order||value.order.id!==value.id))throw Error('Pago sin pedido confirmado');
 });
 update.signal(1,'Publish payment status',async({value,set})=>{await set(payment,value,{silent:true});});
 return {payment,update};
});
