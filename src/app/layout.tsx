import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v15-appRouter';
import Providers from './providers';
import './globals.css';
export const metadata: Metadata = { title: 'Pizzería Don Remolo', description: 'Menú de demostración de Don Remolo', icons:{icon:'/assets/logo.jpg'} };
export default function Layout({children}: {children: ReactNode}) {
  return <html lang="es"><body><AppRouterCacheProvider><Providers>{children}</Providers></AppRouterCacheProvider></body></html>;
}
