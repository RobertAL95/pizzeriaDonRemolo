import { govern } from '@nanostate/core';

export const units=['kg','g','l','ml','unidades'] as const;
export type Unit=typeof units[number];
export type Supply={id:string;name:string;unit:Unit;received:number;consumed:number;reserved?:number};
export const initialSupplies:Supply[]=[
{id:'flour',name:'Harina',unit:'kg',received:25,consumed:8},
{id:'cheese',name:'Queso mozzarella',unit:'kg',received:10,consumed:7.5},
{id:'sauce',name:'Salsa de tomate',unit:'l',received:8,consumed:3},
{id:'ham',name:'Jamón',unit:'kg',received:5,consumed:5},
{id:'pepper',name:'Pimiento rojo',unit:'kg',received:3,consumed:1},
{id:'boxes',name:'Cajas de pizza',unit:'unidades',received:100,consumed:24}
];
export const available=(s:Supply)=>Math.max(0,s.received-s.consumed-(s.reserved??0));
export const stockGovernor=govern('StockGovernor',({state})=>{
  const supplies=state<Supply[]>('supplies',[]);
  supplies.signal(0,'Validate stock',({value})=>{
    if(value.some(s=>!Number.isFinite(s.received)||!Number.isFinite(s.consumed)||s.received<s.consumed+(s.reserved??0)||s.consumed<0||!Number.isFinite(s.reserved??0)||(s.reserved??0)<0))throw Error('Stock inválido');
  });
  return {supplies};
});
