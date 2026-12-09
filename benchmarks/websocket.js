import ws from 'k6/ws';
import {check} from 'k6';
import {Trend,Rate} from 'k6/metrics';
const handshake=new Trend('handshake_ms',true),held=new Rate('held_connection');
export const options={vus:100,iterations:100,summaryTrendStats:['avg','med','p(95)','p(99)','max'],thresholds:{checks:['rate>0.99'],held_connection:['rate>0.99']}};
export default function(){let opened=false,completed=false;const started=Date.now();const response=ws.connect('ws://api:4000/ws',{headers:{Origin:'http://localhost:3100'}},socket=>{socket.on('open',()=>{opened=true;handshake.add(Date.now()-started);socket.setTimeout(()=>{completed=true;socket.close();},15000);});socket.on('error',()=>{});});check(response,{'upgrade 101':r=>r&&r.status===101});held.add(opened&&completed);}
