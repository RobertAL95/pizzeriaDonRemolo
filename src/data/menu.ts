export type Category = 'pizzas' | 'empanadas' | 'bebidas' | 'postres';
export type Product = { id:string; category:Category; name:string; image:string; price:number; ingredients:string[]; sizes?:boolean; displayOnly?:boolean };
export const categories: {id:Category; label:string; image:string; icon:string}[] = [
  {id:'pizzas',label:'Pizzas',image:'muzzarella.jpg',icon:'🍕'},
  {id:'empanadas',label:'Empanadas',image:'empanada_jamonyqueso.jpg',icon:'◒'},
  {id:'bebidas',label:'Bebidas',image:'gaseosa.jpg',icon:'▤'},
  {id:'postres',label:'Postres',image:'almendrado.jpg',icon:'♧'}
];
export const products: Product[] = [
  {id:'mozzarella',category:'pizzas',name:'Mozzarella',image:'muzzarella.jpg',price:1,sizes:true,ingredients:['Salsa de tomate natural','Aceitunas verdes','Orégano','Pimienta','Queso mozzarella']},
  {id:'jamon',category:'pizzas',name:'Jamón y Morrón',image:'jamonymorron.jpg',price:1,sizes:true,ingredients:['Salsa de tomate natural','Aceitunas verdes','Pimiento rojo','Jamón','Queso mozzarella']},
  {id:'napolitana',category:'pizzas',name:'Napolitana',image:'napolitana.jpg',price:1,sizes:true,ingredients:['Salsa de tomate natural','Aceitunas verdes','Queso mozzarella','Tomate cherry','Salsa pesto italiana']},
  {id:'emp-jamon',category:'empanadas',name:'Jamón y Queso',image:'empanada_jamonyqueso.jpg',price:3,ingredients:['4 empanadas rellenas de jamón y queso']},
  {id:'emp-carne',category:'empanadas',name:'Carne',image:'empanada_carne.jpg',price:3,ingredients:['4 empanadas rellenas de carne']},
  {id:'emp-atun',category:'empanadas',name:'Atún',image:'empanada_atun.jpg',price:3,ingredients:['4 empanadas rellenas de atún']},
  {id:'gaseosa',category:'bebidas',name:'Gaseosa',image:'gaseosa.jpg',price:3,ingredients:['Botella de 250 ml']},
  {id:'agua',category:'bebidas',name:'Agua',image:'agua.jpg',price:3,ingredients:['Botella de 250 ml']},
  {id:'cerveza',category:'bebidas',name:'Cerveza',image:'cerveza.jpg',price:0.8,ingredients:['Referencia visual del prototipo'],displayOnly:true},
  {id:'bombones',category:'postres',name:'Bombones',image:'bombones.jpg',price:3,ingredients:['Bombones de chocolate con rellenos surtidos']},
  {id:'helado',category:'postres',name:'Helado',image:'helado.jpg',price:1.5,ingredients:['Helado de chocolate']},
  {id:'torta',category:'postres',name:'Torta',image:'almendrado.jpg',price:2,ingredients:['Torta de almendra']}
];
