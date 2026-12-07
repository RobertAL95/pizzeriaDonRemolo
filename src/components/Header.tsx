'use client';
import { Box, Button, Container, Typography } from '@mui/material';
import { useNanoState } from '@nanostate/react';
import { useCartGovernor,useMenuGovernor } from '@/providers/NanoStateProvider';
import Link from 'next/link';
export default function Header({active}:{active:string}) {
  const categories = useNanoState(useMenuGovernor().categories);
  const count=useNanoState(useCartGovernor().items).reduce((sum,item)=>sum+item.quantity,0);
  return <Box component="header" sx={{bgcolor:'primary.main',color:'white'}}>
    <Container maxWidth="xl" sx={{display:'flex',alignItems:'center',flexWrap:'wrap',gap:{xs:0,md:3},px:{xs:1,md:5}}}>
      <Typography component={Link} href="/" sx={{fontWeight:1000,fontSize:22,letterSpacing:-1,mr:{xs:'auto',md:4},py:1.5}}>DON REMOLO</Typography>
      <Box component="nav" sx={{order:{xs:3,md:0},display:'flex',width:{xs:'100%',md:'auto'},overflowX:'auto'}}>
        {[{id:'',label:'Inicio',icon:'⌂'},...categories].map(c=><Button key={c.id} component={Link} href={c.id?'/menu/'+c.id:'/'} aria-current={active===c.id?'page':undefined} sx={{whiteSpace:'nowrap',minWidth:'max-content',color:'white',fontSize:{xs:12,md:19},borderRadius:0,px:{xs:1,md:2.5},py:2,bgcolor:active===c.id?'secondary.main':'transparent'}}>{c.icon} {c.label}</Button>)}
      </Box>
      <Button component={Link} href="/carrito" aria-label="Carrito de compras" sx={{color:'white',ml:'auto',fontSize:22}}>🛒 <Box component="span" sx={{fontSize:12,bgcolor:'secondary.main',borderRadius:'50%',px:0.8}}>{count}</Box></Button>
    </Container>
  </Box>;
}
