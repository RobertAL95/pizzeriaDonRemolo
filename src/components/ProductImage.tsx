'use client';
import { Box } from '@mui/material';
import { useState } from 'react';
export default function ProductImage({file,alt,height=160}:{file:string;alt:string;height?:number}) {
  const [failed,setFailed] = useState(false);
  return <Box sx={{height,width:'100%',display:'grid',placeItems:'center',overflow:'hidden',bgcolor:'#fff',borderRadius:1}}>
    {failed ? <Box sx={{color:'text.secondary',fontSize:13,textAlign:'center',p:2}}>{alt}</Box> :
      <Box component="img" src={'/assets/'+file} alt={alt} onError={()=>setFailed(true)} sx={{width:'100%',height:'100%',objectFit:'contain'}}/>}
  </Box>;
}
