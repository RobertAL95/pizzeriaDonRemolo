import { Box, Container, Typography } from '@mui/material';
import ProductImage from './ProductImage';
const roles = ['Product Owner / Diseño UX/UI','FullStack Developer','FrontEnd Developer','QA Manual Tester','QA Manual Tester','Scrum Master'];
export default function Footer() {
  return <Box component="footer" sx={{bgcolor:'#e7e0c0',py:3,color:'#2f0000'}}>
    <Container maxWidth="xl">
      <Box sx={{display:'grid',gridTemplateColumns:{xs:'repeat(2,1fr)',md:'110px repeat(6,1fr)'},gap:3,alignItems:'center'}}>
        <Box sx={{maxWidth:100}}><ProductImage file="logo.jpg" alt="Pizzas Don Remolo" height={85}/></Box>
        {roles.map((role,index)=><Typography key={index} fontSize={12} fontWeight={700}>{role}</Typography>)}
      </Box>
      <Typography align="center" fontSize={12} mt={2}>© 2023. Todos los derechos reservados · Demo</Typography>
    </Container>
  </Box>;
}
