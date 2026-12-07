'use client';
import {useState} from 'react';
import {useNanoState} from '@nanostate/react';
import {Alert,Box,Button,Card,Stack,TextField,Typography} from '@mui/material';
import Link from 'next/link';
import AdminPanel from '@/components/admin/AdminPanel';
import {useAuthGovernor,useShopActions} from '@/providers/NanoStateProvider';
export default function AdminPage(){
 const token=useNanoState(useAuthGovernor().token),actions=useShopActions();
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 if(token)return <AdminPanel/>;
 return <Box sx={{minHeight:'100vh',display:'grid',placeItems:'center',p:2}}><Card sx={{p:4,width:'100%',maxWidth:420}}>
 <Stack component="form" spacing={2} onSubmit={async event=>{event.preventDefault();setBusy(true);setError('');try{await actions.login(email,password);setPassword('');}catch(e){setError(e instanceof Error?e.message:'No se pudo iniciar sesión');}finally{setBusy(false);}}}>
 <Box component="img" src="/assets/logo.jpg" alt="Don Remolo" sx={{width:80,mx:'auto'}}/>
 <Typography variant="h5" color="primary" fontWeight={700}>Administración</Typography>
 {error&&<Alert severity="error">{error}</Alert>}
 <TextField required type="email" label="Correo" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)}/>
 <TextField required type="password" label="Contraseña" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}/>
 <Button type="submit" variant="contained" disabled={busy}>Iniciar sesión</Button>
 <Button component={Link} href="/">Volver al menú</Button>
 </Stack></Card></Box>;
}
