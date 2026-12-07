import type { MenuSnapshot } from './menu.types';

export function validateMenu(snapshot:MenuSnapshot) {
  const categories = new Set(snapshot.categories.map(category=>category.id));
  const ids = new Set(snapshot.products.map(product=>product.id));
  if(categories.size!==snapshot.categories.length || ids.size!==snapshot.products.length) {
    throw new Error('El catálogo contiene identificadores duplicados.');
  }
  for(const product of snapshot.products) {
    if(!categories.has(product.category)) throw new Error('Categoría desconocida: '+product.category);
    if(typeof snapshot.availability[product.id]!=='boolean') throw new Error('Disponibilidad faltante: '+product.id);
  }
}
