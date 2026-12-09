import {createServer} from 'node:http';
const sessions=new Map(),keys=new Map();
let failCreate=false;
const send=(res,code,data)=>{res.writeHead(code,{'content-type':'application/json'});res.end(JSON.stringify(data));};
createServer(async(req,res)=>{
 const path=new URL(req.url,'http://local').pathname;
 let raw='';for await(const chunk of req)raw+=chunk;
 if(path==='/health')return send(res,200,{ok:true});
 if(path==='/qa/reset'){sessions.clear();keys.clear();failCreate=false;return send(res,200,{ok:true});}
 if(path==='/qa/fail'){failCreate=true;return send(res,200,{ok:true});}
 if(path.startsWith('/qa/session/')){
  const id=path.split('/').at(-1),s=sessions.get(id);
  if(!s)return send(res,404,{error:'missing'});
  Object.assign(s,JSON.parse(raw));return send(res,200,s);
 }
 if(path==='/v1/checkout/sessions'&&req.method==='POST'){
  if(failCreate){failCreate=false;return send(res,500,{error:{type:'api_error',message:'QA simulated outage'}});}
  const key=req.headers['idempotency-key'];
  if(keys.has(key))return send(res,200,sessions.get(keys.get(key)));
  const p=new URLSearchParams(raw),paymentId=p.get('metadata[paymentId]'),id='cs_test_'+paymentId;
  let total=0;for(let i=0;p.has('line_items['+i+'][quantity]');i++)total+=Number(p.get('line_items['+i+'][quantity]'))*Number(p.get('line_items['+i+'][price_data][unit_amount]'));
  const s={id,object:'checkout.session',livemode:false,status:'open',payment_status:'unpaid',currency:'usd',amount_total:total,metadata:{paymentId},url:'https://checkout.stripe.com/mock/'+id};
  sessions.set(id,s);keys.set(key,id);return send(res,200,s);
 }
 const match=path.match(/^\/v1\/checkout\/sessions\/([^/]+)(\/expire)?$/);
 if(match){const s=sessions.get(match[1]);if(!s)return send(res,404,{error:{type:'invalid_request_error',message:'missing'}});if(match[2]){if(s.status!=='open')return send(res,400,{error:{type:'invalid_request_error',message:'not open'}});s.status='expired';}return send(res,200,s);}
 send(res,404,{error:{type:'invalid_request_error',message:'unexpected route'}});
}).listen(12111,'0.0.0.0');
