'use client';

import { Box, Typography } from '@mui/material';
import { useNanoState } from '@nanostate/react';
import { useMenuGovernor } from '@/providers/NanoStateProvider';
import Shell from '@/components/Shell';
import ProductCard from '@/components/ProductCard';

export default function CategoryMenu({category}:{category:string}) {
  const menu = useMenuGovernor();
  const categories = useNanoState(menu.categories);
  const products = useNanoState(menu.products);
  const availability = useNanoState(menu.availability);
  const current = categories.find(item=>item.id===category);
  if(!current) return <Shell active=""><Typography>La categoría no está disponible.</Typography></Shell>;
  return <Shell active={category}>
    <Typography component="h1" color="primary" fontSize={32} fontWeight={700} mb={4}>{current.label.toUpperCase()}</Typography>
    <Box sx={{display:'grid',gridTemplateColumns:{xs:'1fr',md:'repeat(3,minmax(0,1fr))'},gap:{xs:2,md:6},justifyItems:'center',maxWidth:1020,mx:'auto'}}>
      {products.filter(product=>product.category===category).map(product=><ProductCard key={product.id} product={product} available={availability[product.id]===true}/>)}
    </Box>
  </Shell>;
}
