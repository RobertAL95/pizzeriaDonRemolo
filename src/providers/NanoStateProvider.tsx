'use client';
import { createContext,useContext,useEffect,useState,type ReactNode } from 'react';
import { createGovernor } from '@nanostate/react';
import { menuGovernor } from '@/governors/menu/menu.governor';
import { cartGovernor,type CartCommand } from '@/governors/cart/cart.governor';
import { orderGovernor,type OrderCommand } from '@/governors/order/order.governor';
import { stockGovernor,type Supply } from '@/governors/stock/stock.governor';
import { fetchMenu } from '@/services/menu.service';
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
  const m=useMenuGovernor(),c=useCartGovernor();
  const [attempt,setAttempt]=useState(0);
  const [status,setStatus]=useState<'loading'|'ready'|'error'>('loading');
  const [error,setError]=useState('');
  useEffect(()=>{
    const abort=new AbortController();
    setStatus('loading');
    async function load(){
      try{
        const snapshot=await fetchMenu(abort.signal);
        if(abort.signal.aborted)return;
        assertResult(await m.update.set(snapshot,{all:true,blocking:true}));
        if(!abort.signal.aborted)setStatus('ready');
      }catch(error){
        if(!abort.signal.aborted){setError(error instanceof Error?error.message:'No se pudo conectar');setStatus('error');}
      }
    }
    void load();
    return ()=>abort.abort();
  },[m,attempt]);
  const pending=async()=>{throw Error('Operación pendiente de integración con el servidor');};
  const actions:Actions={
    cart:async command=>{
      if(command.type==='add'){
        const product=m.products.getSnapshot().find(p=>p.id===command.item.productId);
        if(!product||product.displayOnly||!m.availability.getSnapshot()[product.id])throw Error('Producto no disponible');
      }
      assertResult(await c.command.set(command,{all:true,blocking:true}));
    },
    order:pending,
    catalog:pending,
    replenish:pending,
    checkout:pending
  };
  if(status==='loading')return <main role="status" style={{padding:24}}>Cargando catálogo...</main>;
  if(status==='error')return <main role="alert" style={{padding:24}}><p>No se pudo cargar el catálogo: {error}</p><button onClick={()=>setAttempt(n=>n+1)}>Reintentar</button></main>;
  return <Context.Provider value={actions}>{children}</Context.Provider>;
}
export default function NanoStateProvider({children}:{children:ReactNode}){
  return <menu.Provider><cart.Provider><order.Provider><stock.Provider><Coordinator>{children}</Coordinator></stock.Provider></order.Provider></cart.Provider></menu.Provider>;
}
