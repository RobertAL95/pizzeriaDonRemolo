export type ShopEvent='authenticated'|'catalog.updated'|'availability.updated'|'stock.updated'|'order.created'|'order.updated';
const events=new Set<string>(['authenticated','catalog.updated','availability.updated','stock.updated','order.created','order.updated']);
export function connectShop(token:string|null,onEvent:(event:ShopEvent)=>void,onConnect:()=>void,onAuthFailure:()=>void){
 let stopped=false, socket:WebSocket|undefined, timer:ReturnType<typeof setTimeout>|undefined, delay=1000;
 function connect(){
  if(stopped)return;
  socket=new WebSocket(process.env.NEXT_PUBLIC_WS_URL??'ws://127.0.0.1:4000/ws');
  socket.onopen=()=>{delay=1000;onConnect();if(token)socket?.send(JSON.stringify({type:'authenticate',token}));};
  socket.onmessage=event=>{try{const data=JSON.parse(event.data);if(events.has(data.type))onEvent(data.type);}catch{/* ignore malformed events */}};
  socket.onclose=event=>{if(stopped)return;if(event.code===1008&&token){onAuthFailure();return;}timer=setTimeout(connect,delay);delay=Math.min(delay*2,15000);};
  socket.onerror=()=>socket?.close();
 }
 connect();
 return ()=>{stopped=true;clearTimeout(timer);if(socket){socket.onopen=null;socket.onmessage=null;socket.onclose=null;socket.onerror=null;socket.close();}};
}
