import { govern } from '@nanostate/core';
import { getDemoMenu } from '@/services/menu.service';
import { validateMenu } from './menu.effects';
import type { MenuSnapshot } from './menu.types';

export const menuGovernor = govern('MenuGovernor',({state})=>{
  const initial = getDemoMenu();
  const categories = state('categories',initial.categories);
  const products = state('products',initial.products);
  const availability = state('availability',initial.availability);
  const update = state<MenuSnapshot>( 'update',initial);

  update.signal(0,'Validate catalog',({value})=>{
    validateMenu(value);
  });
  update.signal(1,'Publish catalog',async ({value,set})=>{
    await set(categories,value.categories,{silent:true});
    await set(products,value.products,{silent:true});
    await set(availability,value.availability,{silent:true});
  });

  return {categories,products,availability,update};
});
