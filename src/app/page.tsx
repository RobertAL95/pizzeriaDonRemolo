'use client';
import { Box, Card, CardActionArea, Typography } from '@mui/material';
import Link from 'next/link';
import Shell from '@/components/Shell';
import ProductImage from '@/components/ProductImage';
import { useNanoState } from '@nanostate/react';
import { useMenuGovernor } from '@/providers/NanoStateProvider';
import MenuDemoControls from '@/components/MenuDemoControls';
export default function Home() {
  const categories = useNanoState(useMenuGovernor().categories);
  return <Shell active="">
    <Typography component="h1" color="primary" fontSize={32} fontWeight={700} mb={5}>MENÚ</Typography>
    <Box sx={{display:'grid',gridTemplateColumns:{xs:'repeat(2,minmax(0,1fr))',md:'repeat(4,minmax(0,1fr))'},gap:{xs:2,md:4},py:{xs:1,md:4}}}>
      {categories.map(c=><Card key={c.id} sx={{borderRadius:2,boxShadow:'0 3px 8px #0003'}}><CardActionArea component={Link} href={'/menu/'+c.id} sx={{p:{xs:1.5,md:3},height:'100%'}}>
        <Typography align="center" color="primary" fontWeight={700} fontSize={{xs:18,md:30}} mb={2}>{c.label.toUpperCase()}</Typography>
        <ProductImage file={c.image} alt={c.label} height={190}/>
      </CardActionArea></Card>)}
    </Box>
    <MenuDemoControls/>
  </Shell>;
}
