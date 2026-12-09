'use client';
import {useState} from 'react';
import {useNanoState} from '@nanostate/react';
import {Alert,Box,Button,Card,Divider,Stack,TextField,Typography} from '@mui/material';
import Link from 'next/link';
import Shell from '@/components/Shell';
import ProductImage from '@/components/ProductImage';
import Quantity from '@/components/Quantity';
import {useCartGovernor,useShopActions} from '@/providers/NanoStateProvider';
import {cartTotal} from '@/governors/cart/cart.governor';
export default function Cart(){
  const cart=useCartGovernor(),actions=useShopActions();
  const items=useNanoState(cart.items),phone=useNanoState(cart.customerPhone);
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  async function run(task:()=>Promise<unknown>){setBusy(true);setError('');try{await task();}catch(e){setError(e instanceof Error?e.message:'Operación no completada');}finally{setBusy(false);}}
  return <Shell active="carrito">
    <Typography component="h1" color="primary" fontSize={32} fontWeight={700} mb={2}>CARRITO DE COMPRA</Typography>
    <Alert severity="info" sx={{mb:2}}>Pago exclusivamente de prueba. El pedido se registra solo después de confirmar el pago.</Alert>
    {error&&<Alert severity="error" sx={{mb:2}}>{error}</Alert>}
    {!items.length&&<Typography>El carrito está vacío.</Typography>}
    <Stack spacing={1}>{items.map(item=><Card key={item.id} sx={{display:'grid',gridTemplateColumns:{xs:'65px 1fr',md:'100px 2fr 1fr 1fr 100px'},alignItems:'center',gap:2,p:1.5}}>
      <ProductImage file={item.image} alt={item.name} height={64}/><Box><Typography fontWeight={700}>{item.name}</Typography><Typography>{item.size}</Typography></Box>
      <Quantity value={item.quantity} onChange={busy?undefined:quantity=>void run(()=>actions.cart({type:'quantity',id:item.id,quantity}))}/>
      <Typography textAlign="right">${(item.price*item.quantity).toFixed(2)}</Typography><Button disabled={busy} onClick={()=>void run(()=>actions.cart({type:'remove',id:item.id}))}>Eliminar</Button>
    </Card>)}</Stack>
    <Divider sx={{my:2}}/><Typography textAlign="right" fontSize={24}>Total: <b>${cartTotal(items).toFixed(2)}</b></Typography>
    <Stack direction={{xs:'column',md:'row'}} spacing={2} mt={2}>
      <TextField label="Teléfono con código de país" placeholder="+540000000001" type="tel" value={phone} disabled={busy} onChange={event=>{void cart.customerPhone.set(event.target.value,{silent:true});}} fullWidth/>
      <Button component={Link} href="/" variant="outlined">Seguir comprando</Button>
      <Button disabled={busy||!items.length} variant="contained" color="secondary" onClick={()=>void run(async()=>{await actions.checkout();})}>Pagar en Sandbox</Button>
    </Stack>
    <Card variant="outlined" sx={{mt:3,p:2,bgcolor:'#f8f9fa'}}>
      <Typography fontWeight={700}>Datos de tarjeta de prueba · Stripe Sandbox</Typography>
      <Typography variant="body2" sx={{mt:1}}>Tarjeta: <b>4242 4242 4242 4242</b></Typography>
      <Typography variant="body2">Vencimiento: <b>04/32</b> · CVC: <b>777</b></Typography>
      <Typography variant="caption" display="block" mt={1}>Datos ficticios, exclusivamente para el entorno de pruebas. Nunca introduzcas datos bancarios reales.</Typography>
      <Button component="a" href="https://docs.stripe.com/testing?testing-method=card-numbers#visa" target="_blank" rel="noopener noreferrer" size="small" sx={{mt:1}}>Documentación de tarjetas de prueba</Button>
    </Card>
  </Shell>;
}
