'use client';
import { Box, Button, Card, Typography, TextField, MenuItem } from '@mui/material';
import type { Product } from '@/data/menu';
import Quantity from './Quantity';
import ProductImage from './ProductImage';
export default function ProductCard({product,available=true}:{product:Product;available?:boolean}) {
  return <Card elevation={0} sx={{p:3,borderRadius:2,display:'flex',flexDirection:'column',width:'100%',maxWidth:280,minHeight:{xs:380,md:456},gap:1}}>
    <ProductImage file={product.image} alt={product.name} />
    <Typography component="h2" align="center" color="primary" fontSize={28} fontWeight={700}>{product.name}</Typography>
    <Typography align="center" fontSize={14} color="#2f0000" fontWeight={700}>{product.sizes?'CH-$1   M-$2   G-$3':'Precio: $'+product.price}</Typography>
    <Box component="ul" sx={{pl:2.5,my:1,fontSize:14,flex:1}}>{product.ingredients.map(item=><li key={item}>{item}</li>)}</Box>
    {product.sizes&&<TextField select size="small" defaultValue="" disabled slotProps={{select:{displayEmpty:true}}}><MenuItem value="">Tamaño</MenuItem></TextField>}
    <Quantity/>
    {!product.displayOnly&&<Typography align="center" fontSize={13} color={available?'success.main':'error.main'} fontWeight={700}>{available?'Disponible':'Agotado'}</Typography>}
    <Button disabled fullWidth variant="contained" color="secondary" sx={{'&.Mui-disabled':{color:'#fff',bgcolor:available&&!product.displayOnly?'secondary.main':'#777'},fontSize:16}}>{product.displayOnly?'Solo referencia':available?'Añadir al carrito':'No disponible'}</Button>
  </Card>;
}
