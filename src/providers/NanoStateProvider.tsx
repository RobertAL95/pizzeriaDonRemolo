'use client';
import {createContext,useContext,useEffect,useState,useRef,type ReactNode} from 'react';
import {createGovernor,useNanoState} from '@nanostate/react';
import {menuGovernor} from '@/governors/menu/menu.governor';
import {cartGovernor,type CartCommand} from '@/governors/cart/cart.governor';
import {orderGovernor,type OrderCommand,type Ticket} from '@/governors/order/order.governor';
import {stockGovernor,type Supply} from '@/governors/stock/stock.governor';
import {authGovernor} from '@/governors/auth/auth.governor';
import {fetchMenu} from '@/services/menu.service';
import {login} from '@/services/auth.service';
import {fetchOrders,updateStatus} from '@/services/order.service';
import {fetchStock,replenishStock} from '@/services/inventory.service';
import {connectShop} from '@/network/websocket';
import {paymentGovernor,type PaymentStatus} from '@/governors/payment/payment.governor';
import {saveDraft,loadDraft,removeDraft,startPayment,checkPayment,saveReceiptId,loadReceiptId,removeReceiptId} from '@/services/payment.service';
import type {MenuSnapshot} from '@/governors/menu/menu.types';
const menu=createGovernor(menuGovernor),cart=createGovernor(cartGovernor),order=createGovernor(orderGovernor),stock=createGovernor(stockGovernor),auth=createGovernor(authGovernor),payment=createGovernor(paymentGovernor);
export const useMenuGovernor=menu.useGovernor,useCartGovernor=cart.useGovernor,useOrderGovernor=order.useGovernor,useStockGovernor=stock.useGovernor,useAuthGovernor=auth.useGovernor,usePaymentGovernor=payment.useGovernor;
type Actions={
 cart:(command:CartCommand)=>Promise<void>;checkout:()=>Promise<void>;paymentStatus:(cancel?:boolean)=>Promise<PaymentStatus>;restoreReceipt:()=>Promise<void>;order:(command:OrderCommand)=>Promise<void>;
 replenish:(supply:Supply,amount:number)=>Promise<void>;catalog:(snapshot:MenuSnapshot)=>Promise<void>;
 login:(email:string,password:string)=>Promise<void>;logout:()=>Promise<void>;history:(phone:string)=>Promise<Ticket[]>;
};
const Context=createContext<Actions|null>(null);
export function useShopActions(){const value=useContext(Context);if(!value)throw Error('Shop provider missing');return value;}
function assertResult(result:{status:string;error?:unknown}){if(!['completed','silent','unchanged'].includes(result.status))throw result.error??Error('Operación no completada');}
function Coordinator({children}:{children:ReactNode}){
 const m=useMenuGovernor(),c=useCartGovernor(),o=useOrderGovernor(),s=useStockGovernor(),a=useAuthGovernor(),p=usePaymentGovernor();
 const token=useNanoState(a.token);
 const [attempt,setAttempt]=useState(0),[status,setStatus]=useState<'loading'|'ready'|'error'>('loading'),[error,setError]=useState('');
 const [syncError,setSyncError]=useState('');
 const queue=useRef<Promise<void>>(Promise.resolve());
 const expiresAt=useRef(0);
 function run(task:()=>Promise<void>){const next=queue.current.then(task);queue.current=next.catch(()=>{});return next;}
 function requireToken(){const value=a.token.getSnapshot();if(!value)throw Error('Autenticación requerida');return value;}
 async function refreshMenu(){assertResult(await m.update.set(await fetchMenu(),{all:true,blocking:true}));}
 async function refreshStock(t:string){const data=await fetchStock(t);if(a.token.getSnapshot()===t)assertResult(await s.supplies.set(data,{all:true,blocking:true}));}
 async function refreshOrders(t:string){const data=await fetchOrders(t);if(a.token.getSnapshot()===t)assertResult(await o.orders.set(data,{silent:true}));}
 async function logout(){
  assertResult(await a.session.set(null,{all:true,blocking:true}));
  assertResult(await o.orders.set([],{silent:true}));assertResult(await s.supplies.set([],{silent:true}));
 }
 useEffect(()=>{
  const abort=new AbortController();setStatus('loading');
  void (async()=>{try{const snapshot=await fetchMenu(abort.signal);if(abort.signal.aborted)return;assertResult(await m.update.set(snapshot,{all:true,blocking:true}));if(!abort.signal.aborted)setStatus('ready');}catch(e){if(!abort.signal.aborted){setError(e instanceof Error?e.message:'No se pudo conectar');setStatus('error');}}})();
  return ()=>abort.abort();
 },[m,attempt]);
 useEffect(()=>{
  if(status!=='ready')return;
  let active=true,scheduled=false;
  const dirty=new Set<string>();
  function flush(){
   if(scheduled)return;scheduled=true;
   void run(async()=>{
    scheduled=false;if(!active)return;
    const batch=new Set(dirty);dirty.clear();
    try{
     if(batch.has('menu'))await refreshMenu();
     if(token&&a.token.getSnapshot()===token){if(batch.has('stock'))await refreshStock(token);if(batch.has('orders'))await refreshOrders(token);}
     if(active)setSyncError('');
    }catch(e){if(active)setSyncError(e instanceof Error?e.message:'Error de sincronización');}
   });
  }
  function all(){dirty.add('menu');if(token){dirty.add('stock');dirty.add('orders');}flush();}
  const disconnect=connectShop(token,event=>{
   if(event==='catalog.updated'||event==='availability.updated')dirty.add('menu');
   if(event==='stock.updated')dirty.add('stock');
   if(event==='order.created'||event==='order.updated')dirty.add('orders');
   if(event==='authenticated'){dirty.add('stock');dirty.add('orders');}
   flush();
  },all,()=>{if(active&&a.token.getSnapshot()===token)void run(logout).catch(()=>{});});
  // REST hydration does not depend on the socket being available.
  all();
  const onFocus=()=>all();window.addEventListener('focus',onFocus);
  const expiry=token?setTimeout(()=>{if(a.token.getSnapshot()===token)void run(logout).catch(()=>{});},Math.max(0,expiresAt.current-Date.now())):undefined;
  return ()=>{active=false;disconnect();clearTimeout(expiry);window.removeEventListener('focus',onFocus);};
 // Stable governor ports; token changes replace the connection.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[m,c,o,s,a,token,status]);
 async function reconcile(task:()=>Promise<void>){try{await task();setSyncError('');}catch(e){setSyncError(e instanceof Error?e.message:'No se pudo sincronizar');}}
 const actions:Actions={
  login:(email,password)=>run(async()=>{const result=await login(email,password);expiresAt.current=Date.now()+result.expiresIn*1000;assertResult(await a.session.set(result.token,{all:true,blocking:true}));}),
  logout:()=>run(logout),
  history:phone=>fetchOrders(requireToken(),phone),
  cart:command=>run(async()=>{
   if(command.type==='add'){const product=m.products.getSnapshot().find(p=>p.id===command.item.productId);if(!product||product.displayOnly||!m.availability.getSnapshot()[product.id])throw Error('Producto no disponible');}
   assertResult(await c.command.set(command,{all:true,blocking:true}));
  }),
  order:command=>run(async()=>{
   if(command.type!=='status')throw Error('Utiliza el carrito para crear pedidos');
   const t=requireToken();await updateStatus(t,command.id,command.status);
   assertResult(await o.command.set(command,{all:true,blocking:true}));
   await reconcile(()=>refreshOrders(t));
  }),
  catalog:async()=>{throw Error('Edición de catálogo pendiente');},
  replenish:(supply,amount)=>run(async()=>{
   const t=requireToken();const saved=await replenishStock(t,supply,amount);
   const previous=s.supplies.getSnapshot();
   assertResult(await s.supplies.set([...previous.filter(i=>i.id!==saved.id),saved],{all:true,blocking:true}));
   await reconcile(async()=>{await refreshStock(t);await refreshMenu();});
  }),
  checkout:()=>run(async()=>{
   const items=c.items.getSnapshot(),phone=c.customerPhone.getSnapshot().replace(/[\s().-]/g,'');
   if(!items.length||!/^\+[1-9]\d{7,14}$/.test(phone))throw Error('Carrito vacío o teléfono inválido');
   const previous=loadDraft();
   if(previous){window.location.assign('/pago');return;}
   const draft={id:crypto.randomUUID(),buyerToken:Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join(''),phone,items};
   removeReceiptId();
   assertResult(await o.order.set(null,{silent:true}));
   saveDraft(draft);
   assertResult(await p.update.set({id:draft.id,status:'starting',order:null},{all:true,blocking:true}));
   try{
    const result=await startPayment(draft);
    assertResult(await p.update.set({id:draft.id,status:'pending',order:null},{all:true,blocking:true}));
    window.location.assign(result.url);
   }catch(e){
    // Keep the ID on an uncertain network outcome; the return page can reconcile it.
    assertResult(await p.update.set({id:draft.id,status:'error',order:null,error:e instanceof Error?e.message:'Error de pago'},{all:true,blocking:true}));
    throw e;
   }
  }),
  paymentStatus:async(cancel=false)=>{
   let status:PaymentStatus='idle';
   await run(async()=>{
    const draft=loadDraft();
    if(!draft){status=p.payment.getSnapshot().status;return;}
    let result;
    try{result=await checkPayment(draft.id,draft.buyerToken,cancel);}
    catch(e){
     // Definitive missing payment means no committed reservation/order.
     if(e instanceof Error&&e.message==='Pago inexistente'){
      assertResult(await c.items.set(draft.items,{silent:true}));assertResult(await c.customerPhone.set(draft.phone,{silent:true}));
      removeDraft();status='cancelled';assertResult(await p.update.set({id:draft.id,status,order:null},{all:true,blocking:true}));return;
     }
     throw e;
    }
    status=result.status;
    if(result.status==='approved'&&result.order){
     assertResult(await o.order.set(result.order,{silent:true}));
     assertResult(await c.command.set({type:'clear'},{all:true,blocking:true}));saveReceiptId(result.id,draft.buyerToken);removeDraft();
     await reconcile(refreshMenu);
    }else if(result.status==='expired'||result.status==='cancelled'){
     assertResult(await c.items.set(draft.items,{silent:true}));assertResult(await c.customerPhone.set(draft.phone,{silent:true}));removeDraft();
     await reconcile(refreshMenu);
    }
    assertResult(await p.update.set(result,{all:true,blocking:true}));
   });
   return status;
  },
  restoreReceipt:()=>run(async()=>{
   const receipt=loadReceiptId();if(!receipt||loadDraft())return;
   const {id,buyerToken}=receipt;
   const current=p.payment.getSnapshot();if(current.status==='approved'&&current.id===id&&o.order.getSnapshot()?.id===id)return;
   const result=await checkPayment(id,buyerToken);
   if(result.id!==id||result.status!=='approved'||result.order?.id!==id){removeReceiptId();return;}
   assertResult(await o.order.set(result.order,{silent:true}));
   assertResult(await p.update.set(result,{all:true,blocking:true}));
  })
 };
 if(status==='loading')return <main role="status" style={{padding:24}}>Cargando catálogo...</main>;
 if(status==='error')return <main role="alert" style={{padding:24}}><p>No se pudo cargar el catálogo: {error}</p><button onClick={()=>setAttempt(n=>n+1)}>Reintentar</button></main>;
 return <Context.Provider value={actions}>{syncError&&<div role="alert" style={{padding:8,background:'#fff3cd',color:'#503900'}}>Sincronización: {syncError}. Vuelve a enfocar la ventana para reintentar.</div>}{children}</Context.Provider>;
}
export default function NanoStateProvider({children}:{children:ReactNode}){
 return <payment.Provider><auth.Provider><menu.Provider><cart.Provider><order.Provider><stock.Provider><Coordinator>{children}</Coordinator></stock.Provider></order.Provider></cart.Provider></menu.Provider></auth.Provider></payment.Provider>;
}
