const {test,expect}=require('@playwright/test');
const {randomUUID,randomBytes}=require('node:crypto');
const origin='http://localhost:3100';
const product={id:'mozzarella',category:'pizzas',name:'Mozzarella',image:'muzzarella.jpg',price:1,sizes:true,ingredients:['Queso']};
const item={id:'mozzarella:CH',productId:'mozzarella',name:'Mozzarella',image:'muzzarella.jpg',size:'CH',quantity:1,price:1};
async function fixture(page){
 const id=randomUUID(),draft={id,buyerToken:randomBytes(32).toString('hex'),phone:'+12025550128',items:[item]};
 const order={id,phone:draft.phone,created_at:'2026-12-08T12:00:00Z',status:'En preparación',total:1,items:[{name:'Mozzarella',size:'CH',quantity:1,price:1}]};
 const state={status:'pending',fail:false,available:true,orders:[],sockets:[],reads:0};
 await page.route('https://checkout.stripe.com/**',r=>r.fulfill({contentType:'text/html',body:'<h1>Mock checkout — no external connection</h1>'}));
 await page.route('https://wa.me/**',r=>r.abort());
 await page.route('http://127.0.0.1:49199/api/v1/**',async route=>{
  const request=route.request(),path=new URL(request.url()).pathname.replace('/api/v1','');
  const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,PATCH,OPTIONS'};
  const reply=(json,status=200)=>route.fulfill({status,headers,json});
  if(request.method()==='OPTIONS')return route.fulfill({status:204,headers});
  if(path==='/inventory/catalog'){state.reads++;return reply({categories:[{id:'pizzas',label:'Pizzas',image:'muzzarella.jpg',icon:'🍕'}],products:[product],availability:{mozzarella:state.available}});}
  if(path==='/auth/login')return reply({token:'mock-admin-token',expiresIn:7200});
  if(path==='/inventory/stock')return reply([{id:'cheese',name:'Queso',unit:'kg',received:10,consumed:0,reserved:0}]);
  if(path==='/orders')return reply(state.orders);
  if(path==='/payments/checkout'){const input=request.postDataJSON();state.checkout=input;return reply({id:input.id,url:'https://checkout.stripe.com/mock'},201);}
  if(path.startsWith('/payments/')){
   if(request.headers()['x-payment-token']!==draft.buyerToken)return reply({error:'Pago no autorizado'},403);
   if(state.fail)return route.abort('internetdisconnected');
   if(path.endsWith('/cancel')&&state.status==='pending')state.status='cancelled';
   return reply({id,status:state.status,order:state.status==='approved'?order:null});
  }
  return reply({error:'Unexpected mock path '+path},404);
 });
 await page.routeWebSocket('ws://127.0.0.1:49199/ws',ws=>{state.sockets.push(ws);ws.onMessage(message=>{try{if(JSON.parse(message).type==='authenticate')ws.send(JSON.stringify({type:'authenticated'}));}catch{}});});
 async function begin(query='retorno'){
  await page.goto('/');await page.getByRole('link',{name:/pizzas/i}).first().waitFor();
  await page.evaluate(d=>sessionStorage.setItem('donremolo-sandbox-checkout',JSON.stringify(d)),draft);
  await page.goto('/pago?resultado='+query);
 }
 return {state,draft,order,begin};
}
test('PAY-001 cancelación recupera carrito sin comprobante',async({page})=>{
 const f=await fixture(page);await f.begin('cancelado');
 await expect(page.getByText('Pago no realizado. Tu carrito se ha recuperado.')).toBeVisible();
 await page.getByRole('link',{name:'Volver al carrito'}).click();
 await expect(page.getByText('Mozzarella',{exact:true})).toBeVisible();
 await expect(page.getByLabel('Teléfono con código de país')).toHaveValue(f.draft.phone);
});
test('PAY-002 expiración recupera carrito',async({page})=>{
 const f=await fixture(page);f.state.status='expired';await f.begin();
 await expect(page.getByText('Pago no realizado. Tu carrito se ha recuperado.')).toBeVisible();
 await page.getByRole('link',{name:'Volver al carrito'}).click();
 await expect(page.getByText('Mozzarella',{exact:true})).toBeVisible();
});
test('PAY-005 desconexión durante consulta y recuperación manual',async({page})=>{
 const f=await fixture(page);f.state.fail=true;await f.begin();
 await expect(page.getByRole('alert').filter({hasText:/fetch|network|conectar/i}).first()).toBeVisible();
 f.state.fail=false;f.state.status='approved';
 await page.getByRole('button',{name:'Consultar estado'}).click();
 await expect(page.getByRole('link',{name:'Ver comprobante'})).toBeVisible();
});
test('PAY-006 WebSocket reconecta y rehidrata catálogo',async({page})=>{
 const f=await fixture(page);await page.goto('/menu/pizzas');
 await expect(page.getByRole('button',{name:'Añadir al carrito'})).toBeEnabled();
 await expect.poll(()=>f.state.sockets.length).toBeGreaterThan(0);
 const count=f.state.sockets.length;f.state.available=false;
 f.state.sockets.at(-1).close({code:1001,reason:'QA disconnect'});
 await expect.poll(()=>f.state.sockets.length).toBeGreaterThan(count);
 await expect(page.getByRole('button',{name:'No disponible'})).toBeDisabled();
});
test('PAY-008 comprobante persiste al recargar',async({page})=>{
 const f=await fixture(page);f.state.status='approved';await f.begin();
 await page.getByRole('link',{name:'Ver comprobante'}).click();
 await expect(page.getByRole('link',{name:'Enviar pedido por WhatsApp'})).toBeVisible();
 const before=f.state.reads;
 await page.reload();
 await expect(page.getByRole('link',{name:'Enviar pedido por WhatsApp'})).toBeVisible({timeout:15000});
 expect(f.state.reads).toBeGreaterThan(before);
});
test('PAY-009 no hay WhatsApp antes del pago',async({page})=>{
 const f=await fixture(page);await f.begin();
 await expect(page.getByText(/Esperando confirmación del servidor/)).toBeVisible();
 await expect(page.getByRole('link',{name:'Ver comprobante'})).toHaveCount(0);
 await page.goto('/confirmacion');
 await expect(page.getByRole('link',{name:'Enviar pedido por WhatsApp'})).toHaveCount(0);
});
test('PAY-009b aprobación habilita mensaje sin contactar WhatsApp',async({page})=>{
 const f=await fixture(page);f.state.status='approved';await f.begin();
 await page.getByRole('link',{name:'Ver comprobante'}).click();
 const link=page.getByRole('link',{name:'Enviar pedido por WhatsApp'});
 await expect(link).toBeVisible();
 const url=new URL(await link.getAttribute('href'));
 expect(url.hostname).toBe('wa.me');expect(url.searchParams.get('text')).toContain(f.draft.id);
 expect(url.searchParams.get('text')).toContain('Mozzarella');
});
test('PAY-011 pago no confirmado conserva bloqueo',async({page})=>{
 const f=await fixture(page);await f.begin();
 await expect(page.getByText(/Esperando confirmación del servidor/)).toBeVisible();
 await page.getByRole('button',{name:'Consultar estado'}).click();
 await expect(page.getByRole('link',{name:'Ver comprobante'})).toHaveCount(0);
});

test('PAY-015 UUID without buyer token cannot restore receipt',async({page})=>{
 const f=await fixture(page);f.state.status='approved';
 await page.goto('/');await page.getByRole('link',{name:/pizzas/i}).first().waitFor();
 await page.evaluate(id=>sessionStorage.setItem('donremolo-confirmed-payment-id',JSON.stringify({id,buyerToken:'0'.repeat(64)})),f.draft.id);
 await page.goto('/confirmacion');
 await expect(page.getByText('Pago no autorizado')).toBeVisible();
 await expect(page.getByRole('link',{name:'Enviar pedido por WhatsApp'})).toHaveCount(0);
});
