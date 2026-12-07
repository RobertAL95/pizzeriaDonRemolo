'use client';
import type { ReactNode } from 'react';
import NanoStateProvider from '@/providers/NanoStateProvider';
import { createTheme, ThemeProvider, CssBaseline } from '@mui/material';
const theme = createTheme({
  palette: { primary: {main:'#e74423'}, secondary:{main:'#00a364'}, background:{default:'#f1f0e4',paper:'#fff'}, text:{primary:'#263238'} },
  typography:{fontFamily:'Roboto, Arial, sans-serif',button:{fontWeight:700}},
  shape:{borderRadius:8},
  components:{MuiButton:{defaultProps:{disableElevation:true}}}
});
export default function Providers({children}:{children:ReactNode}) {
  return <ThemeProvider theme={theme}><CssBaseline/><NanoStateProvider>{children}</NanoStateProvider></ThemeProvider>;
}
