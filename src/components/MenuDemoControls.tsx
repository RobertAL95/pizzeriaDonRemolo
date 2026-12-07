'use client';

import { useState } from 'react';
import { useNanoState } from '@nanostate/react';
import { Alert, Box, Button, Checkbox, FormControlLabel, Stack, Typography } from '@mui/material';
import { useMenuGovernor } from '@/providers/NanoStateProvider';
import { getDemoMenu, type DemoStock } from '@/services/menu.service';

export default function MenuDemoControls() {
  const {update} = useMenuGovernor();
  const stock = useNanoState(update).demoStock ?? {ham:false,cheese:true};
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  async function apply(next:DemoStock) {
    setBusy(true);setError('');
    try {
      const result = await update.set(getDemoMenu(next),{all:true,blocking:true});
      if(result.status!=='completed'&&result.status!=='unchanged') setError('No se pudo publicar el catálogo: '+result.status);
    } catch {
      setError('Error al actualizar el catálogo.');
    } finally {setBusy(false);}
  }
  return <Box sx={{p:2,mt:3,border:'1px dashed #a8a093',borderRadius:2}}>
    <Typography fontWeight={700}>Simulación de eventos del catálogo</Typography>
    <Typography variant="body2" color="text.secondary">Prueba local de MenuGovernor. No modifica el stock real.</Typography>
    <Stack direction={{xs:'column',sm:'row'}} alignItems={{sm:'center'}} gap={1}>
      <FormControlLabel control={<Checkbox checked={stock.ham} disabled={busy} onChange={event=>void apply({...stock,ham:event.target.checked})}/>} label="Jamón disponible"/>
      <FormControlLabel control={<Checkbox checked={stock.cheese} disabled={busy} onChange={event=>void apply({...stock,cheese:event.target.checked})}/>} label="Mozzarella disponible"/>
      <Button disabled={busy} onClick={()=>void apply({ham:true,cheese:true})}>Reponer ambos</Button>
    </Stack>
    {error&&<Alert severity="error">{error}</Alert>}
  </Box>;
}
