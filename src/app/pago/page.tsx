'use client';
import {useEffect,useState} from 'react';
import {useNanoState} from '@nanostate/react';
import {Alert,Box,Button,Stack,Typography} from '@mui/material';
import Link from 'next/link';
import Shell from '@/components/Shell';
import {usePaymentGovernor,useShopActions} from '@/providers/NanoStateProvider';
import {loadDraft} from '@/services/payment.service';
export default function PaymentPage(){
 const p=useNanoState(usePaymentGovernor().payment),actions=useShopActions();
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[missing,setMissing]=useState(false);
 useEffect(()=>{
  const draft=loadDraft();
  if(!draft){setMissing(true);return;}
  let active=true,timer:ReturnType<typeof setTimeout>|undefined;
  const cancel=new URLSearchParams(window.location.search).get('resultado')==='cancelado';
  async function refresh(first=false){
   try{const status=await actions.paymentStatus(first&&cancel);if(active&&status==='pending')timer=setTimeout(()=>void refresh(),2500);}
   catch(e){if(active)setError(e instanceof Error?e.message:'No se pudo consultar el pago');}
  }
  void refresh(true);return ()=>{active=false;clearTimeout(timer);};
 // The provider maintains the payment state across client navigation.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[]);
 async function retry(cancel=false){setBusy(true);setError('');try{await actions.paymentStatus(cancel);}catch(e){setError(e instanceof Error?e.message:'No se pudo consultar');}finally{setBusy(false);}}
 return <Shell active="carrito"><Box sx={{maxWidth:560,mx:'auto',py:5}}><Stack spacing={2}>
 <Typography variant="h4" color="primary" fontWeight={700}>Pago de demostración</Typography>
 {missing&&p.status!=='approved'?<Alert severity="info">No hay una sesión de pago en esta pestaña.</Alert>:null}
 {error&&<Alert severity="error">{error}</Alert>}
 {p.status==='approved'?<><Alert severity="success">Pago de prueba confirmado por el servidor. Pedido registrado.</Alert><Button component={Link} href="/confirmacion" variant="contained">Ver comprobante</Button></>:null}
 {p.status==='cancelled'||p.status==='expired'?<Alert severity="warning">Pago no realizado. Tu carrito se ha recuperado.</Alert>:null}
 {!missing&&['idle','starting','pending','error'].includes(p.status)&&<><Alert severity="info">Esperando confirmación del servidor. No se ha enviado ningún pedido al administrador.</Alert><Button disabled={busy} onClick={()=>void retry()}>Consultar estado</Button><Button disabled={busy} onClick={()=>void retry(true)}>Cancelar pago</Button></>}
 <Button component={Link} href="/carrito">Volver al carrito</Button>
 </Stack></Box></Shell>;
}
