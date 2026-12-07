'use client';
import { Alert, Box, Button, Paper, Typography } from '@mui/material';
import Link from 'next/link';
import Shell from '@/components/Shell';
export default function Confirmation() {
  return <Shell active="carrito"><Box sx={{maxWidth:550,mx:'auto',textAlign:'center',py:4}}>
    <Typography component="h1" color="primary" fontSize={30} fontWeight={700}>Confirmación del pedido</Typography>
    <Paper elevation={0} sx={{p:3,mt:3,bgcolor:'#e8f7dd',textAlign:'left'}}>
      <Typography fontWeight={700}>¡Bienvenido a la Pizzería Don Remolo!</Typography>
      <Typography mt={2}>Vista previa del mensaje de WhatsApp:</Typography>
      <Typography mt={1}>Pizza Mozzarella · $4.00<br/>Gaseosa · $2.00<br/>Torta de almendra · $5.00<br/>Total: $11.00</Typography>
      <Typography mt={2}>¡Gracias por su preferencia!</Typography>
    </Paper>
    <Alert severity="info" sx={{mt:2}}>Demostración visual. No se ha enviado ni confirmado un pedido real.</Alert>
    <Button component={Link} href="/" variant="contained" sx={{mt:3}}>Volver al menú</Button>
  </Box></Shell>;
}
