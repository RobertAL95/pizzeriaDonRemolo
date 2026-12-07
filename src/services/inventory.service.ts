import {request} from '@/network/http';
import type {Supply} from '@/governors/stock/stock.governor';
export const fetchStock=(token:string)=>request<Supply[]>('/inventory/stock',{headers:{Authorization:'Bearer '+token}});
export const replenishStock=(token:string,supply:Supply,quantity:number)=>request<Supply>('/inventory/supplies',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({id:supply.id,name:supply.name,unit:supply.unit,quantity})});
