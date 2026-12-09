'use client';
import {useNanoState} from '@nanostate/react';
import {Alert,Box,Button,Paper,Typography} from '@mui/material';
import Link from 'next/link';
import Shell from '@/components/Shell';
import {useOrderGovernor} from '@/providers/NanoStateProvider';
export default function Confirmation(){
  const order=useNanoState(useOrderGovernor().order);
  return <Shell active="carrito"><Box sx={{maxWidth:550,mx:'auto',textAlign:'center',py:4}}>
    <Typography component="h1" color="primary" fontSize={30} fontWeight={700}>Confirmación del pedido</Typography>
    {order?<Paper elevation={0} sx={{p:3,mt:3,bgcolor:'#e8f7dd',textAlign:'left'}}>
      <Typography fontWeight={700}>Pizzería Don Remolo · Pedido #{order.id}</Typography>
      <Typography mt={2}>Vista previa del mensaje de WhatsApp:</Typography>
      {order.items.map((item,index)=><Typography key={index}>{item.quantity} × {item.name} · ${(item.price*item.quantity).toFixed(2)}</Typography>)}
      <Typography fontWeight={700}>Total: ${order.items.reduce((sum,item)=>sum+item.quantity*item.price,0).toFixed(2)}</Typography>
    </Paper>:<Typography mt={2}>No hay un pedido reciente.</Typography>}
    <Alert severity="info" sx={{mt:2}}>El comprobante solo se muestra después de verificar el pago de prueba. No se ha enviado WhatsApp.</Alert>
    <Button component={Link} href="/" variant="contained" sx={{mt:3}}>Volver al menú</Button><Button component={Link} href="/admin" sx={{mt:3}}>Ver administrador</Button>
  </Box></Shell>;
}
