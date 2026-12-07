'use client';
import { Box, Button, Card, Typography, TextField, MenuItem } from '@mui/material';
import { useState } from 'react';
import { useShopActions } from '@/providers/NanoStateProvider';
import type { Product } from '@/data/menu';
import Quantity from './Quantity';
import ProductImage from './ProductImage';
export default function ProductCard({product,available=true}:{product:Product;available?:boolean}) {
  const actions=useShopActions();
  const [size,setSize]=useState(product.sizes?'CH':'');
  const [quantity,setQuantity]=useState(1);
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  async function add(){
    setBusy(true);setMessage('');
    try{await actions.cart({type:'add',item:{id:product.id+':'+size,productId:product.id,name:product.name,image:product.image,size,quantity,price:product.sizes?product.price*(size==='G'?3:size==='M'?2:1):product.price}});setMessage('Agregado al carrito');}
    catch(error){setMessage(error instanceof Error?error.message:'No se pudo agregar');}
    finally{setBusy(false);}
  }
  return <Card elevation={0} sx={{p:3,borderRadius:2,display:'flex',flexDirection:'column',width:'100%',maxWidth:280,minHeight:{xs:380,md:456},gap:1}}>
    <ProductImage file={product.image} alt={product.name} />
    <Typography component="h2" align="center" color="primary" fontSize={28} fontWeight={700}>{product.name}</Typography>
    <Typography align="center" fontSize={14} color="#2f0000" fontWeight={700}>{product.sizes?'CH-:'Precio: $'+product.price}</Typography>
    <Box component="ul" sx={{pl:2.5,my:1,fontSize:14,flex:1}}>{product.ingredients.map(item=><li key={item}>{item}</li>)}</Box>
    {product.sizes&&<TextField select size="small" value={size} onChange={event=>setSize(event.target.value)} disabled={!available}><MenuItem value="CH">Chica</MenuItem><MenuItem value="M">Mediana</MenuItem><MenuItem value="G">Grande</MenuItem></TextField>}
    <Quantity value={quantity} onChange={available&&!product.displayOnly?setQuantity:undefined}/>
    {!product.displayOnly&&<Typography align="center" fontSize={13} color={available?'success.main':'error.main'} fontWeight={700}>{available?'Disponible':'Agotado'}</Typography>}
    <Button disabled={!available||!!product.displayOnly||busy} onClick={()=>void add()} fullWidth variant="contained" color="secondary" sx={{'&.Mui-disabled':{color:'#fff',bgcolor:available&&!product.displayOnly?'secondary.main':'#777'},fontSize:16}}>{product.displayOnly?'Solo referencia':available?'Añadir al carrito':'No disponible'}</Button>
    {message&&<Typography role="status" variant="caption">{message}</Typography>}
  </Card>;
}
+product.price+'   M-:'Precio: $'+product.price}</Typography>
    <Box component="ul" sx={{pl:2.5,my:1,fontSize:14,flex:1}}>{product.ingredients.map(item=><li key={item}>{item}</li>)}</Box>
    {product.sizes&&<TextField select size="small" value={size} onChange={event=>setSize(event.target.value)} disabled={!available}><MenuItem value="CH">Chica</MenuItem><MenuItem value="M">Mediana</MenuItem><MenuItem value="G">Grande</MenuItem></TextField>}
    <Quantity value={quantity} onChange={available&&!product.displayOnly?setQuantity:undefined}/>
    {!product.displayOnly&&<Typography align="center" fontSize={13} color={available?'success.main':'error.main'} fontWeight={700}>{available?'Disponible':'Agotado'}</Typography>}
    <Button disabled={!available||!!product.displayOnly||busy} onClick={()=>void add()} fullWidth variant="contained" color="secondary" sx={{'&.Mui-disabled':{color:'#fff',bgcolor:available&&!product.displayOnly?'secondary.main':'#777'},fontSize:16}}>{product.displayOnly?'Solo referencia':available?'Añadir al carrito':'No disponible'}</Button>
    {message&&<Typography role="status" variant="caption">{message}</Typography>}
  </Card>;
}
+(product.price*2)+'   G-:'Precio: $'+product.price}</Typography>
    <Box component="ul" sx={{pl:2.5,my:1,fontSize:14,flex:1}}>{product.ingredients.map(item=><li key={item}>{item}</li>)}</Box>
    {product.sizes&&<TextField select size="small" value={size} onChange={event=>setSize(event.target.value)} disabled={!available}><MenuItem value="CH">Chica</MenuItem><MenuItem value="M">Mediana</MenuItem><MenuItem value="G">Grande</MenuItem></TextField>}
    <Quantity value={quantity} onChange={available&&!product.displayOnly?setQuantity:undefined}/>
    {!product.displayOnly&&<Typography align="center" fontSize={13} color={available?'success.main':'error.main'} fontWeight={700}>{available?'Disponible':'Agotado'}</Typography>}
    <Button disabled={!available||!!product.displayOnly||busy} onClick={()=>void add()} fullWidth variant="contained" color="secondary" sx={{'&.Mui-disabled':{color:'#fff',bgcolor:available&&!product.displayOnly?'secondary.main':'#777'},fontSize:16}}>{product.displayOnly?'Solo referencia':available?'Añadir al carrito':'No disponible'}</Button>
    {message&&<Typography role="status" variant="caption">{message}</Typography>}
  </Card>;
}
+(product.price*3):'Precio: $'+product.price}</Typography>
    <Box component="ul" sx={{pl:2.5,my:1,fontSize:14,flex:1}}>{product.ingredients.map(item=><li key={item}>{item}</li>)}</Box>
    {product.sizes&&<TextField select size="small" value={size} onChange={event=>setSize(event.target.value)} disabled={!available}><MenuItem value="CH">Chica</MenuItem><MenuItem value="M">Mediana</MenuItem><MenuItem value="G">Grande</MenuItem></TextField>}
    <Quantity value={quantity} onChange={available&&!product.displayOnly?setQuantity:undefined}/>
    {!product.displayOnly&&<Typography align="center" fontSize={13} color={available?'success.main':'error.main'} fontWeight={700}>{available?'Disponible':'Agotado'}</Typography>}
    <Button disabled={!available||!!product.displayOnly||busy} onClick={()=>void add()} fullWidth variant="contained" color="secondary" sx={{'&.Mui-disabled':{color:'#fff',bgcolor:available&&!product.displayOnly?'secondary.main':'#777'},fontSize:16}}>{product.displayOnly?'Solo referencia':available?'Añadir al carrito':'No disponible'}</Button>
    {message&&<Typography role="status" variant="caption">{message}</Typography>}
  </Card>;
}
