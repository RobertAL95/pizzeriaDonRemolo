'use client';
import { Alert, Box, Button, Card, Divider, MenuItem, Stack, TextField, Typography } from '@mui/material';
import Link from 'next/link';
import Shell from '@/components/Shell';
import ProductImage from '@/components/ProductImage';
import Quantity from '@/components/Quantity';
const demoRows=[{name:'Mozzarella',category:'Pizza',image:'muzzarella.jpg',quantity:1,price:4},{name:'Gaseosa 250 ml',category:'Bebida',image:'gaseosa.jpg',quantity:2,price:2},{name:'Torta de almendra',category:'Postre',image:'almendrado.jpg',quantity:2,price:5}];
export default function Cart() {
  return <Shell active="carrito">
    <Typography component="h1" color="primary" fontSize={32} fontWeight={700} mb={2}>CARRITO DE COMPRA</Typography>
    <Alert severity="success" icon={false} sx={{mb:1,borderLeft:'4px solid #008653',borderRadius:0}}>Estimado cliente: solo aceptamos efectivo y servicio delivery coordinado vía WhatsApp.</Alert>
    <Typography fontSize={12} color="text.secondary" mb={1}>Maqueta con datos de ejemplo. No se realiza ningún pedido.</Typography>
    <Stack spacing={1}>
      {demoRows.map(row=><Card elevation={0} key={row.name} sx={{display:'grid',gridTemplateColumns:{xs:'65px 1fr',md:'100px 2fr 1fr 1fr 100px'},alignItems:'center',gap:2,p:1.5}}>
        <ProductImage file={row.image} alt={row.name} height={64}/><Box><Typography fontWeight={700}>{row.category}</Typography><Typography>{row.name}</Typography></Box>
        <Box sx={{gridColumn:{xs:'2',md:'auto'}}}><Quantity value={row.quantity}/></Box><Typography textAlign="right">${row.price.toFixed(2)}</Typography><Button disabled>Eliminar</Button>
      </Card>)}
    </Stack>
    <Divider sx={{my:1}}/><Typography textAlign="right" fontSize={24}>Total: <b>$11.00</b></Typography>
    <Box sx={{display:'grid',gridTemplateColumns:{xs:'1fr',md:'1fr 1fr'},gap:3,mt:2}}>
      <Box><Typography mb={1}>* Por favor ingrese su número de teléfono con el código de área del país correspondiente.</Typography><Stack direction="row" spacing={1}><TextField select size="small" disabled defaultValue="+54"><MenuItem value="+54">+54 Argentina</MenuItem></TextField><TextField size="small" disabled placeholder="Número de teléfono"/></Stack></Box>
      <Stack direction="row" spacing={2} alignItems="end"><Button fullWidth component={Link} href="/" variant="outlined">Cancelar</Button><Button fullWidth component={Link} href="/confirmacion" variant="contained" color="secondary">Confirmar demo</Button></Stack>
    </Box>
  </Shell>;
}
