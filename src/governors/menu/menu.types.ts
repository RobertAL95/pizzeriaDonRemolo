import type { categories, Product } from '@/data/menu';

export type MenuCategory = (typeof categories)[number];
export type Availability = Record<string, boolean>;
export type MenuSnapshot = {
  categories: MenuCategory[];
  products: Product[];
  availability: Availability;
  demoStock?: { ham:boolean; cheese:boolean };
};
