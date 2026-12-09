import {request} from '@/network/http';
import type {CartItem} from '@/governors/cart/cart.governor';
import type {Ticket,Status} from '@/governors/order/order.governor';
type ServerOrder={id:string;phone:string;created_at:string;status:Status;items:{name:string;size:string;quantity:number;price:number}[]};
type Result={id:string;status:'pending'|'approved'|'expired'|'cancelled';order:ServerOrder|null};
export type CheckoutDraft={id:string;buyerToken:string;phone:string;items:CartItem[]};
const key='donremolo-sandbox-checkout';
export function saveDraft(draft:CheckoutDraft){sessionStorage.setItem(key,JSON.stringify(draft));}
export function loadDraft():CheckoutDraft|null{try{const raw=sessionStorage.getItem(key);return raw?JSON.parse(raw):null;}catch{return null;}}
export function removeDraft(){sessionStorage.removeItem(key);}
const receiptKey='donremolo-confirmed-payment-id';
export function saveReceiptId(id:string,buyerToken:string){sessionStorage.setItem(receiptKey,JSON.stringify({id,buyerToken}));}
export function loadReceiptId(){try{const raw=sessionStorage.getItem(receiptKey);return raw?JSON.parse(raw) as {id:string;buyerToken:string}:null;}catch{return null;}}
export function removeReceiptId(){sessionStorage.removeItem(receiptKey);}
export async function startPayment(draft:CheckoutDraft){
 const result=await request<{id:string;url:string}>('/payments/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:draft.id,buyerToken:draft.buyerToken,phone:draft.phone,items:draft.items.map(({productId,size,quantity})=>({productId,size,quantity}))})});
 const url=new URL(result.url);
 if(url.protocol!=='https:'||url.hostname!=='checkout.stripe.com'||result.id!==draft.id)throw Error('URL de pago no válida');
 return result;
}
export async function checkPayment(id:string,buyerToken:string,cancel=false){
 const result=await request<Result>('/payments/'+encodeURIComponent(id)+(cancel?'/cancel':''),{method:cancel?'POST':'GET',headers:{'x-payment-token':buyerToken}});
 let order:Ticket|null=null;
 if(result.order){
  const o=result.order,d=new Date(o.created_at);
  order={id:o.id,phone:o.phone,date:[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'),time:d.toTimeString().slice(0,5),customer:'Cliente',status:o.status,items:o.items.map(i=>({name:i.name+(i.size?' ('+i.size+')':''),quantity:i.quantity,price:i.price}))};
 }
 return {id:result.id,status:result.status,order};
}
