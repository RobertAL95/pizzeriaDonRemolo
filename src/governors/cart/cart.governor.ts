import { govern } from '@nanostate/core';

export type CartItem = { id:string; productId:string; name:string; image:string; size:string; quantity:number; price:number };
export type CartCommand = {type:'add';item:CartItem}|{type:'quantity';id:string;quantity:number}|{type:'remove';id:string}|{type:'clear'};
export const cartTotal = (items:CartItem[]) => items.reduce((sum,item)=>sum+item.quantity*item.price,0);

export const cartGovernor = govern('CartGovernor',({state})=>{
  const items = state<CartItem[]>('items',[]);
  const customerPhone = state('customerPhone','');
  const command = state<CartCommand|null>('command',null);
  command.signal(0,'Apply cart change',async ({value,read,set})=>{
    if(!value)return;
    const current = read(items);
    let next = current;
    if(value.type==='clear') next=[];
    if(value.type==='remove') next=current.filter(item=>item.id!==value.id);
    if(value.type==='quantity') {
      if(!Number.isInteger(value.quantity)||value.quantity<1||value.quantity>99)throw Error('Cantidad inválida');
      next=current.map(item=>item.id===value.id?{...item,quantity:value.quantity}:item);
    }
    if(value.type==='add') {
      const incoming=value.item;
      const existing=current.find(item=>item.id===incoming.id);
      const quantity=(existing?.quantity??0)+incoming.quantity;
      if(!Number.isInteger(quantity)||quantity<1||quantity>99||!Number.isFinite(incoming.price)||incoming.price<0)throw Error('Cantidad o precio inválido');
      next=existing?current.map(item=>item.id===incoming.id?{...item,quantity}:item):[...current,incoming];
    }
    await set(items,next,{silent:true});
  });
  return {items,customerPhone,command};
});
