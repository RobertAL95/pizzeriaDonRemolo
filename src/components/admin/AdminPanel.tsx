'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Alert, Box, Button, Card, Chip, Container, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Menu, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { categories } from '@/data/menu';
import StockDialog from './StockDialog';

const statuses = ['En preparación', 'Enviando', 'Entregado'] as const;
type Status = typeof statuses[number];
type Section = 'category' | 'product' | 'information';
type Ticket = {
  id: string;
  time: string;
  date: string;
  phone: string;
  customer: string;
  items: { name: string; quantity: number; price: number }[];
  status: Status;
};

const demoTickets: Ticket[] = [
  { id: '001', date: '2026-12-07', phone: '+54 9 0000 0001', time: '12:30', customer: 'Cliente de ejemplo 1', items: [{name:'Pizza Mozzarella',quantity:2,price:2},{name:'Empanadas de carne',quantity:1,price:3}], status:'En preparación' },
  { id: '002', date: '2026-12-07', phone: '+54 9 0000 0002', time: '12:15', customer: 'Cliente de ejemplo 2', items: [{name:'Pizza Napolitana',quantity:1,price:3}], status:'Enviando' },
  { id: '003', date: '2026-12-07', phone: '+54 9 0000 0001', time: '11:50', customer: 'Cliente de ejemplo 1', items: [{name:'Bombones',quantity:2,price:3}], status:'Entregado' },
  { id: '004', date: '2026-12-03', phone: '+54 9 0000 0001', time: '19:20', customer: 'Cliente de ejemplo 1', items: [{name:'Empanadas de carne',quantity:2,price:3}], status:'Entregado' }
];

const titles: Record<Section,string> = {
  category:'Agregar categoría',
  product:'Agregar producto',
  information:'Información del negocio'
};
const colors: Record<Status,string> = {
  'En preparación':'#8b5100',
  'Enviando':'#24659a',
  'Entregado':'#007c4c'
};

function localDate(date:Date) {
  return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}

function phoneDigits(value:string) {
  return value.replace(/\D/g,'');
}

function ticketTotal(ticket:Ticket) {
  return ticket.items.reduce((sum,item)=>sum+item.quantity*item.price,0);
}

function displayDate(date:string) {
  return date.split('-').reverse().join('/');
}

function Receipt({ticket}:{ticket:Ticket}) {
  const total = ticketTotal(ticket);
  return <Box sx={{fontFamily:'"Roboto Mono", "Courier New", monospace',color:'#302b24',fontSize:13,lineHeight:1.6}}>
    <Box sx={{textAlign:'center',pb:1.5}}>
      <Box component="img" src="/assets/logo.jpg" alt="Don Remolo" sx={{width:64,height:64,objectFit:'contain',mx:'auto',mb:1}}/>
      <Typography sx={{fontFamily:'inherit',fontWeight:700,fontSize:17}}>PIZZERÍA DON REMOLO</Typography>
      <Box>COMPROBANTE DE PEDIDO</Box>
      <Box sx={{fontSize:11}}>DEMO · NO FISCAL</Box>
    </Box>
    <Box sx={{borderTop:'1px dashed #a8a093',borderBottom:'1px dashed #a8a093',py:1.5}}>
      <Box sx={{fontWeight:700,fontSize:18}}>PEDIDO #{ticket.id}</Box>
      <Box>Fecha: {displayDate(ticket.date)} {ticket.time}</Box>
      <Box>Cliente: {ticket.customer}</Box>
      <Box>Tel: {ticket.phone}</Box>
    </Box>
    <Box sx={{display:'grid',gridTemplateColumns:'32px minmax(0,1fr) auto',gap:1,py:1,fontWeight:700}}>
      <Box>CANT</Box><Box>PRODUCTO</Box><Box>IMPORTE</Box>
    </Box>
    {ticket.items.map(item=><Box key={item.name} sx={{display:'grid',gridTemplateColumns:'32px minmax(0,1fr) auto',gap:1,py:0.5}}>
      <Box>{item.quantity}</Box><Box>{item.name}<Box sx={{fontSize:11,color:'#675f53'}}>Unit. ${item.price.toFixed(2)}</Box></Box><Box>${(item.quantity*item.price).toFixed(2)}</Box>
    </Box>)}
    <Box sx={{borderTop:'1px dashed #a8a093',borderBottom:'1px dashed #a8a093',mt:1,py:1.5,display:'flex',justifyContent:'space-between',gap:1,fontWeight:700,fontSize:20}}>
      <Box>TOTAL</Box><Box>${total.toFixed(2)}</Box>
    </Box>
    <Box sx={{textAlign:'center',pt:1.5,fontSize:12}}>Pago: efectivo · Delivery<br/>¡Gracias por su preferencia!</Box>
  </Box>;
}

function TicketCard({ticket,onChange,onHistory}:{ticket:Ticket;onChange:(status:Status)=>void;onHistory:()=>void}) {
  return <Box sx={{minWidth:0,width:'100%',maxWidth:420,mx:'auto',filter:'drop-shadow(0 3px 4px #0002)',display:'flex',flexDirection:'column'}}>
    <Box aria-hidden="true" sx={{height:8,bgcolor:'#fffdf7',clipPath:'polygon(0 100%, 0 0, 100% 0, 100% 100%)',background:'linear-gradient(135deg, transparent 5px, #fffdf7 0) 0 0/14px 14px, linear-gradient(225deg, transparent 5px, #fffdf7 0) 0 0/14px 14px'}}/>
    <Box sx={{bgcolor:'#fffdf7',px:{xs:2,md:3},py:2.5,flex:1}}>
      <Receipt ticket={ticket}/>
      <Stack spacing={1.5} sx={{mt:2,pt:2,borderTop:'1px dashed #a8a093'}}>
        <Chip size="small" label={ticket.status} sx={{alignSelf:'center',color:colors[ticket.status],fontWeight:700,bgcolor:'#f1f0e4'}}/>
        <TextField select label="Estado del pedido" fullWidth size="small" value={ticket.status} onChange={event=>onChange(event.target.value as Status)}>
          {statuses.map(status=><MenuItem key={status} value={status}>{status}</MenuItem>)}
        </TextField>
        <Button size="small" onClick={onHistory} sx={{textTransform:'none'}}>Ver historial del cliente</Button>
      </Stack>
    </Box>
    <Box aria-hidden="true" sx={{height:8,background:'linear-gradient(135deg, #fffdf7 50%, transparent 0) 0 0/14px 8px repeat-x, linear-gradient(225deg, #fffdf7 50%, transparent 0) 0 0/14px 8px repeat-x'}}/>
  </Box>;
}

function CustomerHistory({phone,tickets,onClose}:{phone:string|null;tickets:Ticket[];onClose:()=>void}) {
  const history = phone===null ? [] : tickets.filter(ticket=>phoneDigits(ticket.phone)===phoneDigits(phone))
    .sort((a,b)=>(b.date+' '+b.time).localeCompare(a.date+' '+a.time));
  const total = history.reduce((sum,ticket)=>sum+ticketTotal(ticket),0);
  return <Dialog open={phone!==null} onClose={onClose} fullWidth maxWidth="sm" aria-labelledby="history-title">
    <DialogTitle id="history-title" sx={{color:'primary.main',fontWeight:700}}>Historial del cliente</DialogTitle>
    <DialogContent>
      <Typography color="text.secondary" mb={2}>Teléfono: {phone}</Typography>
      <Box sx={{display:'grid',gridTemplateColumns:'repeat(2,1fr)',gap:2,mb:3}}>
        <Card variant="outlined" sx={{p:2,bgcolor:'#f1f0e4'}}><Typography variant="body2">Pedidos registrados</Typography><Typography fontSize={26} fontWeight={700}>{history.length}</Typography></Card>
        <Card variant="outlined" sx={{p:2,bgcolor:'#f1f0e4'}}><Typography variant="body2">Importe acumulado</Typography><Typography fontSize={26} fontWeight={700}>${total.toFixed(2)}</Typography></Card>
      </Box>
      <Stack spacing={2}>
        {history.map(ticket=><Card key={ticket.id} variant="outlined" sx={{p:2,borderColor:'#e7e0c0'}}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" gap={1} flexWrap="wrap">
            <Typography color="primary" fontWeight={700}>Pedido #{ticket.id}</Typography>
            <Chip size="small" label={ticket.status} sx={{color:colors[ticket.status],fontWeight:700}}/>
          </Stack>
          <Typography variant="body2" color="text.secondary">{displayDate(ticket.date)} · {ticket.time}</Typography>
          <Divider sx={{my:1.5}}/>
          {ticket.items.map(item=><Stack key={item.name} direction="row" justifyContent="space-between" gap={2}>
            <Typography variant="body2">{item.quantity} × {item.name}</Typography>
            <Typography variant="body2">${(item.quantity*item.price).toFixed(2)}</Typography>
          </Stack>)}
          <Typography align="right" fontWeight={700} mt={1}>Total: ${ticketTotal(ticket).toFixed(2)}</Typography>
        </Card>)}
        {history.length===0&&<Typography color="text.secondary">No hay pedidos asociados a este número.</Typography>}
      </Stack>
    </DialogContent>
    <DialogActions sx={{p:2}}><Button onClick={onClose} variant="contained" color="secondary">Cerrar historial</Button></DialogActions>
  </Dialog>;
}

function CatalogForm({section,onClose}:{section:Section|null;onClose:()=>void}) {
  return <Dialog open={section!==null} onClose={onClose} fullWidth maxWidth="sm">
    <DialogTitle sx={{color:'primary.main',fontWeight:700}}>{section&&titles[section]}</DialogTitle>
    <DialogContent>
      <Alert severity="info" sx={{mb:2}}>Maqueta: los datos no se guardan ni se publican todavía.</Alert>
      {section==='category'&&<Stack spacing={2} sx={{pt:1}}>
        <TextField label="Nombre de la categoría" fullWidth/>
        <TextField label="Descripción" multiline rows={2} fullWidth/>
        <Button component="label" variant="outlined">Seleccionar imagen<input type="file" accept="image/*" hidden/></Button>
      </Stack>}
      {section==='product'&&<Stack spacing={2} sx={{pt:1}}>
        <TextField label="Nombre del producto" fullWidth/>
        <TextField select label="Categoría" defaultValue="" fullWidth>
          {categories.map(category=><MenuItem key={category.id} value={category.id}>{category.label}</MenuItem>)}
        </TextField>
        <TextField label="Precio ($)" type="number" slotProps={{htmlInput:{min:0,step:0.01}}} fullWidth/>
        <TextField label="Ingredientes o descripción" multiline rows={3} fullWidth/>
        <Button component="label" variant="outlined">Seleccionar fotografía<input type="file" accept="image/*" hidden/></Button>
      </Stack>}
      {section==='information'&&<Stack spacing={2} sx={{pt:1}}>
        <TextField label="Nombre del negocio" defaultValue="Pizzería Don Remolo" fullWidth/>
        <TextField label="Horario de atención" fullWidth/>
        <TextField label="Teléfono de WhatsApp" type="tel" fullWidth/>
        <TextField label="Información de pago y entrega" defaultValue="Pago en efectivo. Delivery coordinado vía WhatsApp." multiline rows={3} fullWidth/>
        <TextField label="Aviso para la página de pedidos" multiline rows={2} fullWidth/>
      </Stack>}
    </DialogContent>
    <DialogActions sx={{p:3}}>
      <Button onClick={onClose}>Cerrar</Button>
      <Button variant="contained" color="secondary" disabled>Guardar cambios</Button>
    </DialogActions>
  </Dialog>;
}

export default function AdminPanel() {
  const [tickets,setTickets] = useState(demoTickets);
  const [stockOpen,setStockOpen] = useState(false);
  const [today,setToday] = useState('2026-12-07');
  const [period,setPeriod] = useState<'today'|'previous'|'all'>('all');
  useEffect(()=>{
    function refreshDate(){setToday(localDate(new Date()));}
    refreshDate();
    const timer = window.setInterval(refreshDate,30000);
    return ()=>window.clearInterval(timer);
  },[]);
  const [filter,setFilter] = useState<Status|'Todos'>('Todos');
  const [anchor,setAnchor] = useState<HTMLElement|null>(null);
  const [section,setSection] = useState<Section|null>(null);
  const [search,setSearch] = useState('');
  const [historyPhone,setHistoryPhone] = useState<string|null>(null);
  const query = search.trim();
  const digits = phoneDigits(query);
  const visible = tickets.filter(ticket=>{
    const matchesStatus = filter==='Todos'||ticket.status===filter;
    const matchesSearch = !query || ticket.id.includes(query.replace(/^#/,'')) || (digits.length>0 && /^[+\d\s().-]+$/.test(query) && phoneDigits(ticket.phone).includes(digits));
    const matchesPeriod = period==='all' || (period==='today' ? ticket.date===today : ticket.date<today);
    return matchesStatus && matchesSearch && matchesPeriod;
  });
  const dates = [...new Set(visible.map(ticket=>ticket.date))].sort((a,b)=>b.localeCompare(a));
  const todayCount = tickets.filter(ticket=>ticket.date===today).length;
  const previousCount = tickets.filter(ticket=>ticket.date<today).length;
  function changeStatus(id:string,status:Status) {
    setTickets(current=>current.map(ticket=>ticket.id===id?{...ticket,status}:ticket));
  }
  function openSection(value:Section) {
    setAnchor(null);
    setSection(value);
  }
  return <Box sx={{minHeight:'100vh',display:'flex',flexDirection:'column'}}>
    <Box component="header" sx={{bgcolor:'primary.main',color:'white'}}>
      <Container maxWidth="xl" sx={{py:1.5,display:'flex',alignItems:'center',justifyContent:'space-between',gap:2,flexWrap:'wrap'}}>
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <Box component="img" src="/assets/logo.jpg" alt="Don Remolo" sx={{width:46,height:46,objectFit:'contain',borderRadius:1,bgcolor:'#fff'}}/>
          <Box><Typography fontSize={21} fontWeight={900}>DON REMOLO</Typography><Typography variant="caption">Administración</Typography></Box>
        </Stack>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <Button component={Link} href="/" sx={{color:'white'}}>Ver menú</Button>
          <Button variant="outlined" onClick={()=>setStockOpen(true)} sx={{color:'white',borderColor:'white','&:hover':{borderColor:'white',bgcolor:'#ffffff15'}}}>Stock de insumos</Button>
          <Button variant="contained" color="secondary" id="admin-menu-button" aria-controls={anchor?'admin-menu':undefined} aria-haspopup="true" aria-expanded={Boolean(anchor)} onClick={event=>setAnchor(event.currentTarget)}>Administrar ▾</Button>
        </Stack>
        <Menu id="admin-menu" anchorEl={anchor} open={Boolean(anchor)} onClose={()=>setAnchor(null)}>
          <MenuItem onClick={()=>openSection('category')}>Agregar categoría</MenuItem>
          <MenuItem onClick={()=>openSection('product')}>Agregar producto</MenuItem>
          <MenuItem onClick={()=>openSection('information')}>Información del negocio</MenuItem>
        </Menu>
      </Container>
    </Box>
    <Container component="main" maxWidth="xl" sx={{flex:1,py:{xs:3,md:5},px:{xs:2,md:6}}}>
      <Typography component="h1" color="primary" fontSize={{xs:27,md:32}} fontWeight={700}>GESTIÓN DE PEDIDOS</Typography>
      <Typography color="text.secondary" mt={1} mb={3}>Consulta los tickets y actualiza el estado de cada pedido.</Typography>
      <Alert severity="info" sx={{mb:3}}>Vista de demostración: los pedidos y cambios de estado son locales y se restablecen al recargar. No hay conexión con WhatsApp ni con el menú.</Alert>
      <Box sx={{display:'grid',gridTemplateColumns:{xs:'1fr',sm:'repeat(3,1fr)'},gap:2,mb:4}}>
        {statuses.map(status=><Card key={status} variant="outlined" sx={{p:2,borderColor:'#e7e0c0',borderRadius:2}}>
          <Typography color={colors[status]} fontWeight={700}>{status}</Typography>
          <Typography fontSize={34} fontWeight={700}>{tickets.filter(ticket=>ticket.status===status).length}</Typography>
        </Card>)}
      </Box>
      <Stack direction="row" alignItems="center" justifyContent="space-between" gap={2} flexWrap="wrap" mb={2}>
        <Typography component="h2" fontSize={23} fontWeight={700} color="primary">TICKETS DE PEDIDO</Typography>
        <TextField select size="small" label="Período" value={period} onChange={event=>setPeriod(event.target.value as 'today'|'previous'|'all')} sx={{minWidth:180,bgcolor:'white'}}>
          <MenuItem value="all">Todos los días</MenuItem>
          <MenuItem value="today">Hoy ({todayCount})</MenuItem>
          <MenuItem value="previous">Días anteriores ({previousCount})</MenuItem>
        </TextField>
        <TextField size="small" label="Buscar teléfono o pedido" placeholder="Ej. 001 o +54..." value={search} onChange={event=>setSearch(event.target.value)} sx={{minWidth:240,bgcolor:'white'}}/>
        <TextField select size="small" label="Filtrar por estado" value={filter} onChange={event=>setFilter(event.target.value as Status|'Todos')} sx={{minWidth:210,bgcolor:'white'}}>
          <MenuItem value="Todos">Todos</MenuItem>
          {statuses.map(status=><MenuItem key={status} value={status}>{status}</MenuItem>)}
        </TextField>
      </Stack>
      <Stack spacing={4}>
        {dates.map(date=>{
          const daily = visible.filter(ticket=>ticket.date===date).sort((a,b)=>b.time.localeCompare(a.time));
          return <Box component="section" key={date}>
            <Stack direction="row" alignItems="center" spacing={2} mb={2}>
              <Typography component="h3" fontWeight={700} fontSize={21} color="primary">{date===today?'Hoy · ':''}{displayDate(date)}</Typography>
              <Chip size="small" label={daily.length+' pedidos'} />
              <Divider sx={{flex:1}}/>
            </Stack>
            <Box sx={{display:'grid',gridTemplateColumns:{xs:'1fr',sm:'repeat(2,1fr)',lg:'repeat(3,1fr)'},gap:3}}>
              {daily.map(ticket=><TicketCard key={ticket.id} ticket={ticket} onChange={status=>changeStatus(ticket.id,status)} onHistory={()=>setHistoryPhone(ticket.phone)}/>)}
            </Box>
          </Box>;
        })}
      </Stack>
      {visible.length===0&&<Typography color="text.secondary" sx={{py:4,textAlign:'center'}}>No hay pedidos que coincidan con los filtros seleccionados.</Typography>}
    </Container>
    <Box component="footer" sx={{bgcolor:'#e7e0c0',py:3,textAlign:'center',color:'#2f0000'}}><Typography fontSize={13}>Pizzería Don Remolo · Panel de administración</Typography></Box>
    <CustomerHistory phone={historyPhone} tickets={tickets} onClose={()=>setHistoryPhone(null)}/>
    <StockDialog open={stockOpen} onClose={()=>setStockOpen(false)}/>
    <CatalogForm section={section} onClose={()=>setSection(null)}/>
  </Box>;
}
