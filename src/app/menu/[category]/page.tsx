import CategoryMenu from '@/components/CategoryMenu';
import { categories } from '@/data/menu';
export function generateStaticParams(){return categories.map(category=>({category:category.id}));}
export default async function Menu({params}:{params:Promise<{category:string}>}) {
  const {category} = await params;
  return <CategoryMenu category={category}/>;
}
