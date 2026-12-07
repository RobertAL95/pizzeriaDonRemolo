import type { CartItem } from '@/governors/cart/cart.governor';
import { available,type Supply } from '@/governors/stock/stock.governor';

// Demo recipes, not production quantities.
export function requirements(productId:string,size:string,quantity:number) {
  const scale=size==='G'?1.5:size==='M'?1.25:1;
  const pizza=['mozzarella','jamon','napolitana'].includes(productId);
  const result:Record<string,number>={};
  if(pizza)Object.assign(result,{flour:.25*scale,cheese:.2*scale,sauce:.1*scale,boxes:1});
  if(productId==='jamon')Object.assign(result,{ham:.1*scale,pepper:.05*scale});
  if(productId==='emp-jamon')Object.assign(result,{ham:.12,cheese:.12});
  return Object.fromEntries(Object.entries(result).map(([id,amount])=>[id,amount*quantity]));
}
export function consume(items:CartItem[],supplies:Supply[]) {
  const needed:Record<string,number>={};
  for(const item of items)for(const [id,amount] of Object.entries(requirements(item.productId,item.size,item.quantity)))needed[id]=(needed[id]??0)+amount;
  for(const [id,amount] of Object.entries(needed)){
    const supply=supplies.find(s=>s.id===id);
    if(!supply||available(supply)+1e-9<amount)throw Error('Insumo insuficiente: '+(supply?.name??id));
  }
  return supplies.map(s=>({...s,consumed:Math.min(s.received,s.consumed+(needed[s.id]??0))}));
}
export function canPrepare(id:string,supplies:Supply[],size='CH'){
  return Object.entries(requirements(id,size,1)).every(([key,amount])=>supplies.some(s=>s.id===key&&available(s)+1e-9>=amount));
}
