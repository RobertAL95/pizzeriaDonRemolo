'use client';

import { useState } from 'react';
import { useNanoState } from '@nanostate/react';
import { useStockGovernor,useShopActions } from '@/providers/NanoStateProvider';
import { units,available,type Unit } from '@/governors/stock/stock.governor';
import { Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from '@mui/material';

function formatQuantity(value:number) {
  return value.toLocaleString('es',{maximumFractionDigits:3});
}
function normalizeName(value:string) {
  return value.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ');
}

export default function StockDialog({open,onClose}:{open:boolean;onClose:()=>void}) {
  const supplies=useNanoState(useStockGovernor().supplies);
  const actions=useShopActions();
  const [busy,setBusy]=useState(false);
  const [adding,setAdding] = useState(false);
  const [selected,setSelected] = useState('new');
  const [name,setName] = useState('');
  const [unit,setUnit] = useState<Unit>('kg');
  const [quantity,setQuantity] = useState('');
  const [error,setError] = useState('');
  const [notice,setNotice] = useState('');
  const existing = supplies.find(item=>item.id===selected);
  const duplicate = supplies.find(item=>normalizeName(item.name)===normalizeName(name));
  const target = existing || (selected==='new'?duplicate:undefined);
  const effectiveUnit = target?.unit ?? unit;
  function beginAdd() {
    setSelected('new');setName('');setUnit('kg');setQuantity('');setError('');setNotice('');setAdding(true);
  }
  async function saveSupply() {
    const amount = Number(quantity);
    if(!quantity.trim() || !Number.isFinite(amount) || amount<=0 || amount>1000000) {
      setError('Ingresa una cantidad positiva válida.');return;
    }
    if(effectiveUnit==='unidades' && !Number.isInteger(amount)) {
      setError('Las unidades deben ser números enteros.');return;
    }
    if(!target && !name.trim()) {setError('Ingresa el nombre del insumo.');return;}
    setBusy(true);
    try {
      await actions.replenish(target??{id:crypto.randomUUID(),name:name.trim(),unit,received:0,consumed:0},amount);
      setNotice((target?.name ?? name.trim())+': existencias actualizadas.');
      setAdding(false);
    } catch(e){setError(e instanceof Error?e.message:'No se pudo actualizar');}
    finally{setBusy(false);}
  }
  const depleted = supplies.filter(item=>available(item)===0).length;
  return <>
    <Dialog open={open} onClose={()=>{if(!adding)onClose();}} fullWidth maxWidth="lg" aria-labelledby="stock-title">
      <DialogTitle id="stock-title" sx={{color:'primary.main',fontWeight:700,fontSize:26}}>STOCK DE INSUMOS</DialogTitle>
      <DialogContent>
        <Alert severity="info" sx={{mb:2}}>Demostración local. Las recetas de ejemplo descuentan insumos al confirmar pedidos y las reposiciones actualizan el menú en esta sesión.</Alert>
        {notice&&<Alert severity="success" sx={{mb:2}}>{notice}</Alert>}
        <Stack direction={{xs:'column',sm:'row'}} spacing={2} mb={3}>
          <Box sx={{flex:1,p:2,bgcolor:'#f1f0e4',borderRadius:2}}><Typography color="text.secondary">Insumos registrados</Typography><Typography fontSize={30} fontWeight={700}>{supplies.length}</Typography></Box>
          <Box sx={{flex:1,p:2,bgcolor:'#f1f0e4',borderRadius:2}}><Typography color="text.secondary">Con existencias</Typography><Typography color="secondary.main" fontSize={30} fontWeight={700}>{supplies.length-depleted}</Typography></Box>
          <Box sx={{flex:1,p:2,bgcolor:'#f1f0e4',borderRadius:2}}><Typography color="text.secondary">Agotados</Typography><Typography color="primary.main" fontSize={30} fontWeight={700}>{depleted}</Typography></Box>
        </Stack>
        <TableContainer sx={{border:'1px solid #e7e0c0',borderRadius:2}}>
          <Table size="small" sx={{minWidth:650}} aria-label="Existencias de insumos">
            <TableHead><TableRow sx={{bgcolor:'#f1f0e4'}}>
              <TableCell>Insumo</TableCell><TableCell>Unidad</TableCell><TableCell align="right">Ingresado</TableCell><TableCell align="right">Consumido</TableCell><TableCell align="right">Disponible</TableCell><TableCell>Estado</TableCell>
            </TableRow></TableHead>
            <TableBody>{supplies.map(item=><TableRow key={item.id}>
              <TableCell sx={{fontWeight:700}}>{item.name}</TableCell><TableCell>{item.unit}</TableCell>
              <TableCell align="right">{formatQuantity(item.received)}</TableCell><TableCell align="right">{formatQuantity(item.consumed)}</TableCell>
              <TableCell align="right" sx={{fontWeight:700}}>{formatQuantity(available(item))}</TableCell>
              <TableCell><Chip size="small" label={available(item)===0?'Agotado':available(item)<=item.received*0.25?'Stock bajo':'Disponible'} color={available(item)===0?'error':available(item)<=item.received*0.25?'warning':'success'} variant="outlined"/></TableCell>
            </TableRow>)}</TableBody>
          </Table>
        </TableContainer>
        <Box sx={{mt:3}}><Button variant="contained" color="secondary" onClick={beginAdd}>+ Agregar insumos</Button></Box>
      </DialogContent>
      <DialogActions sx={{p:2}}><Button onClick={onClose}>Cerrar stock</Button></DialogActions>
    </Dialog>
    <Dialog open={open&&adding} onClose={()=>setAdding(false)} fullWidth maxWidth="sm" aria-labelledby="add-supply-title">
      <DialogTitle id="add-supply-title" sx={{color:'primary.main',fontWeight:700}}>Agregar insumos</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{pt:1}}>
          <TextField select label="Insumo" value={selected} onChange={event=>{setSelected(event.target.value);setError('');}} fullWidth>
            <MenuItem value="new">Crear nuevo insumo</MenuItem>
            {supplies.map(item=><MenuItem key={item.id} value={item.id}>{item.name} ({item.unit})</MenuItem>)}
          </TextField>
          {selected==='new'&&<TextField label="Nombre del nuevo insumo" value={name} onChange={event=>{setName(event.target.value);setError('');}} fullWidth/>}
          {target&&<Alert severity="info">Se sumará al stock existente: {formatQuantity(available(target))} {target.unit} disponibles.</Alert>}
          <TextField select label="Unidad de medida" value={effectiveUnit} disabled={Boolean(target)} onChange={event=>setUnit(event.target.value as Unit)} fullWidth>
            {units.map(value=><MenuItem key={value} value={value}>{value}</MenuItem>)}
          </TextField>
          <TextField label="Cantidad a ingresar" type="number" value={quantity} onChange={event=>{setQuantity(event.target.value);setError('');}} slotProps={{htmlInput:{min:0,step:effectiveUnit==='unidades'?1:0.001}}} fullWidth/>
          {error&&<Alert severity="error">{error}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions sx={{p:2}}><Button onClick={()=>setAdding(false)}>Cancelar</Button><Button variant="contained" color="secondary" disabled={busy} onClick={()=>void saveSupply()}>Agregar al stock</Button></DialogActions>
    </Dialog>
  </>;
}
