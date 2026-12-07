import type { ReactNode } from 'react';
import { Box, Container } from '@mui/material';
import Header from './Header';
import Footer from './Footer';
export default function Shell({active,children}:{active:string;children:ReactNode}) {
  return <Box sx={{minHeight:'100vh',display:'flex',flexDirection:'column'}}>
    <Header active={active}/><Container component="main" maxWidth="xl" sx={{flex:1,py:{xs:3,md:5},px:{xs:2,md:9}}}>{children}</Container><Footer/>
  </Box>;
}
