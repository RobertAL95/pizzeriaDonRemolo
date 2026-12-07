import { Box, Typography } from '@mui/material';
import { notFound } from 'next/navigation';
import { categories,products } from '@/data/menu';
import Shell from '@/components/Shell';
import ProductCard from '@/components/ProductCard';
export function generateStaticParams(){return categories.map(c=>({category:c.id}));}
export default async function Menu({params}:{params:Promise<{category:string}>}) {
  const {category}=await params;
  const current=categories.find(c=>c.id===category);
  if(!current)notFound();
  return <Shell active={category}>
    <Typography component="h1" color="primary" fontSize={32} fontWeight={700} mb={4}>{current.label.toUpperCase()}</Typography>
    <Box sx={{display:'grid',gridTemplateColumns:{xs:'1fr',md:'repeat(3,minmax(0,1fr))'},gap:{xs:2,md:6},justifyItems:'center',maxWidth:1020,mx:'auto'}}>
      {products.filter(p=>p.category===category).map(p=><ProductCard key={p.id} product={p}/>)}
    </Box>
  </Shell>;
}
