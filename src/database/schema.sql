CREATE TABLE IF NOT EXISTS admins(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,email text UNIQUE NOT NULL,password_hash text NOT NULL);
CREATE TABLE IF NOT EXISTS customers(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,phone text UNIQUE NOT NULL, CHECK(phone ~ '^\+[0-9]{8,15}$'));
CREATE TABLE IF NOT EXISTS categories(id text PRIMARY KEY,label text NOT NULL,image text NOT NULL DEFAULT '',icon text NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS products(id text PRIMARY KEY,category text NOT NULL REFERENCES categories(id),name text NOT NULL,image text NOT NULL DEFAULT '',price numeric(12,2) NOT NULL CHECK(price>=0),ingredients text[] NOT NULL DEFAULT '{}',sizes boolean NOT NULL DEFAULT false,display_only boolean NOT NULL DEFAULT false);
CREATE TABLE IF NOT EXISTS supplies(id text PRIMARY KEY,name text NOT NULL UNIQUE,unit text NOT NULL CHECK(unit IN ('kg','g','l','ml','unidades')),received numeric(14,3) NOT NULL CHECK(received>=0),consumed numeric(14,3) NOT NULL DEFAULT 0 CHECK(consumed>=0 AND consumed<=received));
CREATE TABLE IF NOT EXISTS recipes(product_id text REFERENCES products(id),size text NOT NULL CHECK(size IN ('','CH','M','G')),supply_id text REFERENCES supplies(id),quantity numeric(14,3) NOT NULL CHECK(quantity>0),PRIMARY KEY(product_id,size,supply_id));
CREATE TABLE IF NOT EXISTS orders(id uuid PRIMARY KEY,customer_id bigint NOT NULL REFERENCES customers(id),status text NOT NULL CHECK(status IN ('En preparación','Enviando','Entregado')),created_at timestamptz NOT NULL DEFAULT now(),total numeric(14,2) NOT NULL CHECK(total>=0));
CREATE TABLE IF NOT EXISTS order_items(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,order_id uuid NOT NULL REFERENCES orders(id),product_id text NOT NULL REFERENCES products(id),name text NOT NULL,size text NOT NULL,quantity integer NOT NULL CHECK(quantity BETWEEN 1 AND 99),price numeric(12,2) NOT NULL CHECK(price>=0));
CREATE TABLE IF NOT EXISTS business_info(id integer PRIMARY KEY CHECK(id=1),name text NOT NULL,phone text NOT NULL DEFAULT '',hours text NOT NULL DEFAULT '',payment_delivery text NOT NULL DEFAULT '',notice text NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS stock_movements(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,supply_id text NOT NULL REFERENCES supplies(id),order_id uuid REFERENCES orders(id),quantity numeric(14,3) NOT NULL CHECK(quantity<>0),created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS orders_customer_date ON orders(customer_id,created_at DESC);
CREATE INDEX IF NOT EXISTS order_items_order ON order_items(order_id);
INSERT INTO business_info(id,name,payment_delivery) VALUES(1,'Pizzería Don Remolo','Pago en efectivo. Delivery coordinado.') ON CONFLICT DO NOTHING;
INSERT INTO categories(id,label,image,icon) VALUES ('pizzas','Pizzas','muzzarella.jpg','🍕'),('empanadas','Empanadas','empanada_jamonyqueso.jpg','◒'),('bebidas','Bebidas','gaseosa.jpg','▤'),('postres','Postres','almendrado.jpg','♧') ON CONFLICT DO NOTHING;
INSERT INTO products(id,category,name,image,price,ingredients,sizes,display_only) VALUES
('mozzarella','pizzas','Mozzarella','muzzarella.jpg',1,ARRAY['Harina','Queso mozzarella','Salsa de tomate'],true,false),
('jamon','pizzas','Jamón y Morrón','jamonymorron.jpg',1,ARRAY['Jamón','Pimiento rojo','Queso mozzarella'],true,false),
('napolitana','pizzas','Napolitana','napolitana.jpg',1,ARRAY['Queso mozzarella','Salsa de tomate'],true,false),
('emp-jamon','empanadas','Jamón y Queso','empanada_jamonyqueso.jpg',3,ARRAY['Jamón','Queso'],false,false),
('emp-carne','empanadas','Carne','empanada_carne.jpg',3,ARRAY['Carne'],false,false),
('emp-atun','empanadas','Atún','empanada_atun.jpg',3,ARRAY['Atún'],false,false),
('gaseosa','bebidas','Gaseosa','gaseosa.jpg',3,ARRAY['250 ml'],false,false),
('agua','bebidas','Agua','agua.jpg',3,ARRAY['250 ml'],false,false),
('cerveza','bebidas','Cerveza','cerveza.jpg',0.8,ARRAY['Referencia visual'],false,true),
('bombones','postres','Bombones','bombones.jpg',3,ARRAY['Chocolate'],false,false),
('helado','postres','Helado','helado.jpg',1.5,ARRAY['Chocolate'],false,false),
('torta','postres','Torta','almendrado.jpg',2,ARRAY['Almendra'],false,false) ON CONFLICT DO NOTHING;
INSERT INTO supplies(id,name,unit,received,consumed) VALUES ('flour','Harina','kg',25,8),('cheese','Queso mozzarella','kg',10,7.5),('sauce','Salsa de tomate','l',8,3),('ham','Jamón','kg',5,5),('pepper','Pimiento rojo','kg',3,1),('boxes','Cajas de pizza','unidades',100,24),('emp-meat','Porción empanadas de carne','unidades',20,0),('emp-tuna','Porción empanadas de atún','unidades',20,0),('soda','Gaseosa','unidades',30,0),('water','Agua','unidades',30,0),('chocolate','Bombones','unidades',20,0),('icecream','Helado','unidades',20,0),('cake','Torta','unidades',20,0) ON CONFLICT DO NOTHING;
INSERT INTO recipes(product_id,size,supply_id,quantity)
SELECT p.id,s.size,r.supply_id,r.quantity*s.factor FROM (VALUES ('mozzarella'),('jamon'),('napolitana')) p(id) CROSS JOIN (VALUES ('CH',1.0),('M',1.25),('G',1.5)) s(size,factor) CROSS JOIN (VALUES ('flour',0.25),('cheese',0.2),('sauce',0.1)) r(supply_id,quantity) ON CONFLICT DO NOTHING;
INSERT INTO recipes SELECT p.id,s.size,'boxes',1 FROM (VALUES ('mozzarella'),('jamon'),('napolitana')) p(id) CROSS JOIN (VALUES ('CH'),('M'),('G')) s(size) ON CONFLICT DO NOTHING;
INSERT INTO recipes SELECT 'jamon',s.size,r.id,r.qty*s.factor FROM (VALUES ('CH',1.0),('M',1.25),('G',1.5)) s(size,factor) CROSS JOIN (VALUES ('ham',0.1),('pepper',0.05)) r(id,qty) ON CONFLICT DO NOTHING;
INSERT INTO recipes VALUES ('emp-jamon','','ham',0.12),('emp-jamon','','cheese',0.12),('emp-carne','','emp-meat',1),('emp-atun','','emp-tuna',1),('gaseosa','','soda',1),('agua','','water',1),('bombones','','chocolate',1),('helado','','icecream',1),('torta','','cake',1) ON CONFLICT DO NOTHING;

ALTER TABLE supplies ADD COLUMN IF NOT EXISTS reserved numeric(14,3) NOT NULL DEFAULT 0 CHECK(reserved>=0 AND consumed+reserved<=received);
CREATE TABLE IF NOT EXISTS payments(
 id uuid PRIMARY KEY, phone text NOT NULL, lines jsonb NOT NULL, needs jsonb NOT NULL,
 total_cents integer NOT NULL CHECK(total_cents>=50), currency text NOT NULL CHECK(currency='usd'),
 status text NOT NULL CHECK(status IN ('pending','approved','expired','cancelled')),
 stripe_session_id text UNIQUE NOT NULL, checkout_url text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS payments_status ON payments(status,created_at);

ALTER TABLE payments ADD COLUMN IF NOT EXISTS buyer_token_hash text;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS reconcile_after timestamptz NOT NULL DEFAULT now();
CREATE INDEX IF NOT EXISTS payments_reconcile ON payments(reconcile_after) WHERE status='pending';
