'use client';
import {useEffect,useState} from 'react';
import {useNanoState} from '@nanostate/react';
import {Alert,Box,Button,Paper,Typography} from '@mui/material';
import Link from 'next/link';
import Shell from '@/components/Shell';
import {useOrderGovernor,usePaymentGovernor,useShopActions} from '@/providers/NanoStateProvider';

export default function Confirmation(){
  const order=useNanoState(useOrderGovernor().order);
  const payment=useNanoState(usePaymentGovernor().payment);
  const confirmed=payment.status==='approved'&&order!==null&&payment.id===order.id&&payment.order?.id===order.id;
  const actions=useShopActions();
  const [restoring,setRestoring]=useState(true),[error,setError]=useState('');
  useEffect(()=>{let active=true;void actions.restoreReceipt().catch(e=>{if(active)setError(e instanceof Error?e.message:'No se pudo recuperar el comprobante');}).finally(()=>{if(active)setRestoring(false);});return ()=>{active=false;};},[]);
  const total=order?.items.reduce((sum,item)=>sum+item.quantity*item.price,0)??0;
  const message=confirmed&&order?[
    '🍕 PIZZERÍA DON REMOLO — PEDIDO DE DEMOSTRACIÓN',
    'Pedido #'+order.id,
    'Pago de prueba confirmado (Stripe Sandbox)',
    '',
    ...order.items.map(item=>item.quantity+' × '+item.name+' · $'+(item.quantity*item.price).toFixed(2)),
    '',
    'Total: $'+total.toFixed(2)+' USD',
    'Estado: '+order.status
  ].join('\n'):'';
  const number=(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER??'5548999939806').replace(/\D/g,'');
  const whatsapp=confirmed&&/^[1-9][0-9]{7,14}$/.test(number)?'https://wa.me/'+number+'?text='+encodeURIComponent(message):null;
  return <Shell active="carrito"><Box sx={{maxWidth:550,mx:'auto',textAlign:'center',py:4}}>
    <Typography component="h1" color="primary" fontSize={30} fontWeight={700}>Confirmación del pedido</Typography>
    {confirmed&&order?<Paper elevation={0} sx={{p:3,mt:3,bgcolor:'#e8f7dd',textAlign:'left'}}>
      <Typography fontWeight={700}>Pizzería Don Remolo · Pedido #{order.id}</Typography>
      <Typography mt={2}>Vista previa del mensaje de WhatsApp:</Typography>
      {order.items.map((item,index)=><Typography key={index}>{item.quantity} × {item.name} · ${(item.price*item.quantity).toFixed(2)}</Typography>)}
      <Typography fontWeight={700}>Total: ${total.toFixed(2)} USD</Typography>
      <Alert severity="success" sx={{mt:2}}>Pago de prueba confirmado por el servidor.</Alert>
      {whatsapp?<Button component="a" href={whatsapp} target="_blank" rel="noopener noreferrer" variant="contained" fullWidth sx={{mt:2,bgcolor:'#128c4a','&:hover':{bgcolor:'#08743b'}}}>Enviar pedido por WhatsApp</Button>:<Alert severity="warning" sx={{mt:2}}>Número de WhatsApp no configurado.</Alert>}
      <Typography variant="caption" display="block" mt={1}>Se abrirá WhatsApp con el mensaje preparado. Pulsa Enviar para compartirlo. No se incluyen datos de tarjeta ni el teléfono del cliente.</Typography>
    </Paper>:<Alert severity={error?"error":"info"} sx={{mt:2}}>{error|| (restoring?"Verificando comprobante...":"No hay un pedido con pago confirmado en esta sesión.")}</Alert>}
    <Button component={Link} href="/" variant="contained" sx={{mt:3}}>Volver al menú</Button><Button component={Link} href="/admin" sx={{mt:3}}>Ver administrador</Button>
  </Box></Shell>;
}
