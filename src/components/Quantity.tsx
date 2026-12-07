'use client';
import { Box, Button, Typography } from '@mui/material';
export default function Quantity({value=1,onChange}:{value?:number;onChange?:(value:number)=>void}) {
  return <Box sx={{display:'grid',gridTemplateColumns:'1fr 2fr 1fr',border:'1px solid #ddd',borderRadius:1,overflow:'hidden',height:40}}>
    <Button disabled={!onChange||value<=1} onClick={()=>onChange?.(value-1)} aria-label="Disminuir cantidad" sx={{minWidth:0,borderRadius:0,bgcolor:'primary.main','&.Mui-disabled':{color:'#fff',bgcolor:'primary.main'}}}>−</Button>
    <Typography sx={{display:'grid',placeItems:'center',color:'#928989'}}>{value}</Typography>
    <Button disabled={!onChange||value>=99} onClick={()=>onChange?.(value+1)} aria-label="Aumentar cantidad" sx={{minWidth:0,borderRadius:0,bgcolor:'primary.main','&.Mui-disabled':{color:'#fff',bgcolor:'primary.main'}}}>+</Button>
  </Box>;
}
