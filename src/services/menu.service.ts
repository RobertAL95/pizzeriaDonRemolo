import { request } from '@/network/http';
import { categories, products } from '@/data/menu';
import type { MenuSnapshot } from '@/governors/menu/menu.types';

export type DemoStock = { ham: boolean; cheese: boolean };

export function getDemoMenu(stock: DemoStock = {ham:false,cheese:true}): MenuSnapshot {
  const availability = Object.fromEntries(products.map(product=>{
    const needsCheese = product.category==='pizzas' || product.id==='emp-jamon';
    const needsHam = product.id==='jamon' || product.id==='emp-jamon';
    return [product.id, !product.displayOnly && (!needsCheese || stock.cheese) && (!needsHam || stock.ham)];
  }));
  return {categories:[...categories],products:[...products],availability,demoStock:{...stock}};
}

export async function fetchMenu(signal?:AbortSignal):Promise<MenuSnapshot>{
  const snapshot = await request<MenuSnapshot>('/inventory/catalog',{signal});
  if(!Array.isArray(snapshot.categories)||!Array.isArray(snapshot.products)||!snapshot.availability)throw Error('Catálogo inválido');
  return snapshot;
}
