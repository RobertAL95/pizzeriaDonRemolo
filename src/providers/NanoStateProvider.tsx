'use client';
import { createContext,useContext,useRef,type ReactNode } from 'react';
import { createGovernor } from '@nanostate/react';
import { menuGovernor } from '@/governors/menu/menu.governor';
import { cartGovernor,type CartCommand } from '@/governors/cart/cart.governor';
import { orderGovernor,createTicket,type OrderCommand } from '@/governors/order/order.governor';
import { stockGovernor,type Supply } from '@/governors/stock/stock.governor';
import { consume,canPrepare } from '@/services/stock.service';
import type { MenuSnapshot } from '@/governors/menu/menu.types';

const menu=createGovernor(menuGovernor);
const cart=createGovernor(cartGovernor);
const order=createGovernor(orderGovernor);
const stock=createGovernor(stockGovernor);
export const useMenuGovernor=menu.useGovernor;
export const useCartGovernor=cart.useGovernor;
export const useOrderGovernor=order.useGovernor;
export const useStockGovernor=stock.useGovernor;
type Actions={
  cart:(command:CartCommand)=>Promise<void>;
  checkout:()=>Promise<void>;
  order:(command:OrderCommand)=>Promise<void>;
  replenish:(supply:Supply,amount:number)=>Promise<void>;
  catalog:(snapshot:MenuSnapshot)=>Promise<void>;
};
const Context=createContext<Actions|null>(null);
export function useShopActions(){const value=useContext(Context);if(!value)throw Error('Shop provider missing');return value;}
function assertResult(result:{status:string;error?:unknown}){
  if(!['completed','silent','unchanged'].includes(result.status))throw result.error??Error('Operación no completada');
}
function Coordinator({children}:{children:ReactNode}){
  const m=useMenuGovernor(),c=useCartGovernor(),o=useOrderGovernor(),s=useStockGovernor();
  const queue=useRef<Promise<void>>(Promise.resolve());
  function run(task:()=>Promise<void>){const next=queue.current.then(task);queue.current=next.catch(()=>{});return next;}
  async function publish(snapshot:MenuSnapshot,supplies:Supply[]){
    const availability=Object.fromEntries(snapshot.products.map(p=>[p.id,!p.displayOnly&&canPrepare(p.id,supplies)]));
    assertResult(await m.update.set({...snapshot,availability},{all:true,blocking:true}));
  }
  const actions:Actions={
    cart:command=>run(async()=>{
      if(command.type==='add'){
        const item=command.item;
        const product=m.products.getSnapshot().find(p=>p.id===item.productId);
        if(!product||product.displayOnly||!canPrepare(product.id,s.supplies.getSnapshot(),item.size))throw Error('Producto no disponible');
      }
      assertResult(await c.command.set(command,{all:true,blocking:true}));
    }),
    order:command=>run(async()=>{assertResult(await o.command.set(command,{all:true,blocking:true}));}),
    catalog:snapshot=>run(()=>publish(snapshot,s.supplies.getSnapshot())),
    replenish:(supply,amount)=>run(async()=>{
      if(!Number.isFinite(amount)||amount<=0)throw Error('Cantidad inválida');
      const current=s.supplies.getSnapshot();
      const existing=current.find(item=>item.id===supply.id);
      const next=existing?current.map(item=>item.id===supply.id?{...item,received:item.received+amount}:item):[...current,{...supply,received:amount,consumed:0}];
      assertResult(await s.supplies.set(next,{all:true,blocking:true}));
      await publish(m.update.getSnapshot(),next);
    }),
    checkout:()=>run(async()=>{
      const items=c.items.getSnapshot();
      const phone=c.customerPhone.getSnapshot().replace(/[\s().-]/g,'');
      if(!items.length||!/^\+\d{8,15}$/.test(phone))throw Error('Carrito vacío o teléfono inválido');
      for(const item of items){
        const product=m.products.getSnapshot().find(p=>p.id===item.productId);
        if(!product||product.displayOnly||!m.availability.getSnapshot()[item.productId])throw Error('Producto no disponible: '+item.name);
      }
      const next=consume(items,s.supplies.getSnapshot());
      const ticket=createTicket(items,phone);
      assertResult(await o.command.set({type:'create',ticket},{all:true,blocking:true}));
      assertResult(await s.supplies.set(next,{all:true,blocking:true}));
      await publish(m.update.getSnapshot(),next);
      assertResult(await c.command.set({type:'clear'},{all:true,blocking:true}));
    })
  };
  return <Context.Provider value={actions}>{children}</Context.Provider>;
}
export default function NanoStateProvider({children}:{children:ReactNode}){
  return <menu.Provider><cart.Provider><order.Provider><stock.Provider><Coordinator>{children}</Coordinator></stock.Provider></order.Provider></cart.Provider></menu.Provider>;
}
