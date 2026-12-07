import {WebSocketServer,WebSocket} from 'ws';
import type {Server} from 'node:http';
import {verify} from '../modules/auth/service.js';
const clients=new Map<WebSocket,number>();
export function attachWebSocket(server:Server){
 const wss=new WebSocketServer({server,path:'/ws',maxPayload:4096});
 wss.on('connection',(socket,req)=>{
  if(req.headers.origin!==process.env.FRONTEND_ORIGIN){socket.close(1008,'Origin denied');return;}
  clients.set(socket,0);
  socket.on('error',()=>socket.close());
  socket.on('close',()=>clients.delete(socket));
  socket.on('message',async raw=>{
   try{const msg=JSON.parse(raw.toString());if(msg.type!=='authenticate'||typeof msg.token!=='string')return;const claims=await verify(msg.token);if(socket.readyState===WebSocket.OPEN){clients.set(socket,(claims.exp??0)*1000);socket.send(JSON.stringify({type:'authenticated'}));}}catch{socket.close(1008,'Invalid token');}
  });
 });
 return wss;
}
export function publish(type:string,adminOnly=false){
 for(const [socket,admin] of clients)if(socket.readyState===WebSocket.OPEN&&(!adminOnly||admin>Date.now()))socket.send(JSON.stringify({type}));
}
