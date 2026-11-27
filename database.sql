-- =========================================================
-- Proyecto final: tienda de maquillaje
-- Crea la base de datos, las tablas y los datos de ejemplo.
-- Se puede ejecutar varias veces: no duplica nada.
-- Productos tomados del catalogo mayorista (10 por categoria).
-- =========================================================

CREATE DATABASE IF NOT EXISTS maquillaje_parcial
  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE maquillaje_parcial;

-- ---------------------------------------------------------
-- Usuarios: la clave se guarda como HASH de bcrypt, nunca la clave real
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(60) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(100) NOT NULL,
  rol VARCHAR(20) NOT NULL DEFAULT 'usuario',
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------
-- Categorias
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS categorias (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(40) NOT NULL UNIQUE
);

-- ---------------------------------------------------------
-- Productos (el recurso del CRUD)
-- Precios en pesos colombianos, sin decimales.
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS productos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  referencia VARCHAR(30) DEFAULT NULL,
  categoria_id INT NOT NULL,
  precio INT NOT NULL,
  precio_mayorista INT DEFAULT NULL,
  precio_distribuidor INT DEFAULT NULL,
  stock INT NOT NULL DEFAULT 0,
  imagen VARCHAR(255) DEFAULT NULL,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (categoria_id) REFERENCES categorias(id)
);

-- Administrador de prueba (clave: admin123)
INSERT IGNORE INTO usuarios (id, nombre, email, password, rol) VALUES
  (1, 'Administradora', 'admin@maquillaje.com',
   '$2b$10$TFM6bZA0uS4b5/px67tI1uo6aqfWwM5ogQTQnNtkE5kL53XjLADj6', 'admin');

INSERT IGNORE INTO categorias (id, nombre) VALUES
  (1, 'Sombras'),
  (2, 'Brochas'),
  (3, 'Delineadores'),
  (4, 'Pestañinas'),
  (5, 'Cejas'),
  (6, 'Labios'),
  (7, 'Bases'),
  (8, 'Polvos'),
  (9, 'Correctores'),
  (10, 'Rubores'),
  (11, 'Iluminadores');

INSERT IGNORE INTO productos
  (id, nombre, referencia, categoria_id, precio, precio_mayorista, precio_distribuidor, stock, imagen)
VALUES
  (1, 'Libro de Sombras Sweet Time Coco Urban', '2072', 1, 49000, 32500, 29900, 12, 'img/productos/libro-de-sombras-sweet-time-coco-urban.jpg'),
  (2, 'Paleta de Glitters Engol Never Give Up', 'M11-E', 1, 16000, 10900, 10200, 19, 'img/productos/paleta-de-glitters-engol-never-give-up.jpg'),
  (3, 'Paleta de Sombras Luna x Miis', 'ESTEFA01', 1, 84000, 68500, 65000, 26, 'img/productos/paleta-de-sombras-luna-x-miis.jpg'),
  (4, 'Paleta de Sombras Miis Grace', 'PRG02', 1, 79900, 63800, 59900, 33, 'img/productos/paleta-de-sombras-miis-grace.jpg'),
  (5, 'Paleta de Sombras Alma Beauty', 'ABM-009-01', 1, 19000, 14400, 13400, 5, 'img/productos/paleta-de-sombras-alma-beauty.jpg'),
  (6, 'Paleta Todo en Uno Lula', 'SMRI901', 1, 36000, 23000, 21500, 19, 'img/productos/paleta-todo-en-uno-lula.jpg'),
  (7, 'Paleta de Sombras Multiusos Mocca Lush', 'MOCCALUSH', 1, 139000, 92300, 86800, 26, 'img/productos/paleta-de-sombras-multiusos-mocca-lush.jpg'),
  (8, 'Sombra Cartera Miss Hello Kitty', 'F7001B', 1, 19000, 12000, 10500, 33, 'img/productos/sombra-cartera-miss-hello-kitty.jpg'),
  (9, 'Sombra Cartera Hello Stitch', 'F7001D', 1, 19000, 12000, 10500, 5, 'img/productos/sombra-cartera-hello-stitch.jpg'),
  (10, 'Sombra Chica Makeup Love With You', '9070', 1, 30000, 22500, 20900, 12, 'img/productos/sombra-chica-makeup-love-with-you.jpg'),
  (11, 'Set de Borlas X2 Café Anik', 'CA2664', 2, 8000, 5000, 4500, 33, 'img/productos/set-de-borlas-x2-cafe-anik.jpg'),
  (12, 'Borlas X2 Essentials OG', 'BX2', 2, 7200, 4500, 4200, 5, 'img/productos/borlas-x2-essentials-og.jpg'),
  (13, 'Borla Terciopelo Bloom Black', 'B107N', 2, 5000, 3200, 2700, 12, 'img/productos/borla-terciopelo-bloom-black.jpg'),
  (14, 'Borla Terciopelo Bloom Pink', 'B107P', 2, 5000, 3200, 2700, 19, 'img/productos/borla-terciopelo-bloom-pink.jpg'),
  (15, 'Borla Corazon Bloom', 'KM20', 2, 7000, 3400, 2900, 26, 'img/productos/borla-corazon-bloom.jpg'),
  (16, 'Borlas Coreanas Bloom Puff', 'PB65321', 2, 20000, 11400, 10500, 33, 'img/productos/borlas-coreanas-bloom-puff.jpg'),
  (17, 'Brocha de Maquillaje JQ1', '14926', 2, 28000, 17200, 16500, 12, 'img/productos/brocha-de-maquillaje-jq1.jpg'),
  (18, 'Mini Brocha Iconi-k Anik', 'CA2477', 2, 20000, 13900, 12900, 19, 'img/productos/mini-brocha-iconi-k-anik.jpg'),
  (19, 'Brocha Atenea Runway Lengua de Gato', 'JL6', 2, 10000, 6600, 6000, 26, 'img/productos/brocha-atenea-runway-lengua-de-gato.jpg'),
  (20, 'Brocha Atenea Runway para Contorno-rubor', 'JL7', 2, 19000, 12900, 11900, 33, 'img/productos/brocha-atenea-runway-para-contorno-rubor.jpg'),
  (21, 'Plumon Doble Cat Perfect Line', 'ELI-15', 3, 14000, 8500, 8000, 5, 'img/productos/plumon-doble-cat-perfect-line.jpg'),
  (22, 'Delineador Punta Pincel Engol', 'LPL-279', 3, 11000, 7700, 7300, 12, 'img/productos/delineador-punta-pincel-engol.jpg'),
  (23, 'Lapiz Blanco Bloom', 'P0365', 3, 8000, 4700, 4300, 19, 'img/productos/lapiz-blanco-bloom.jpg'),
  (24, 'Lapiz en Gel Vogue Resist', '842876', 3, 23000, 19800, 18600, 26, 'img/productos/lapiz-en-gel-vogue-resist.jpg'),
  (25, 'Lapiz Delineador para Ojos Girly', '14304 – CAFÉ', 3, 16000, 13400, 12700, 33, 'img/productos/lapiz-delineador-para-ojos-girly.jpg'),
  (26, 'Lapiz Delineador Safari para Ojos Trendy', 'DST2259', 3, 5000, 3400, 3200, 5, 'img/productos/lapiz-delineador-safari-para-ojos-trendy.jpg'),
  (27, 'Lapiz Negro Bloom', 'BL/4005', 3, 8000, 4600, 4100, 12, 'img/productos/lapiz-negro-bloom.jpg'),
  (28, 'Lapiz en Gel OG Daily', 'FP3014', 3, 18000, 11200, 10700, 19, 'img/productos/lapiz-en-gel-og-daily.jpg'),
  (29, 'Lapiz Ojos en Gel Keep Your Balance OG Negro', 'H751-N', 3, 14000, 8600, 8300, 26, 'img/productos/lapiz-ojos-en-gel-keep-your-balance-og-negro.jpg'),
  (30, 'Lapiz Ojos en Gel Keep Your Balance OG Café', 'H751-C', 3, 14000, 8600, 8300, 33, 'img/productos/lapiz-ojos-en-gel-keep-your-balance-og-cafe.jpg'),
  (31, 'Pestañina Byapple Super Lash Aguacate', '03508', 4, 22000, 15500, 14200, 33, 'img/productos/pestanina-byapple-super-lash-aguacate.jpg'),
  (32, 'Pestañina Byapple Super Lash Almendras', '05250', 4, 22000, 15500, 14200, 5, 'img/productos/pestanina-byapple-super-lash-almendras.jpg'),
  (33, 'Pestañina Byapple Super Lash Blue', '05243', 4, 22000, 15500, 14200, 12, 'img/productos/pestanina-byapple-super-lash-blue.jpg'),
  (34, 'Pestañina Byapple Super Lash Jojoba', '11640', 4, 22000, 15500, 14200, 19, 'img/productos/pestanina-byapple-super-lash-jojoba.jpg'),
  (35, 'Pestañina Byapple Super Lash Negro', '05335', 4, 22000, 15500, 14200, 26, 'img/productos/pestanina-byapple-super-lash-negro.jpg'),
  (36, 'Pestañina Byapple Super Lash Sabila', '05304', 4, 22000, 15500, 14200, 33, 'img/productos/pestanina-byapple-super-lash-sabila.jpg'),
  (37, 'Pestañina Byapple OMG Eleva y Define', '04505', 4, 22000, 15500, 14200, 5, 'img/productos/pestanina-byapple-omg-eleva-y-define.jpg'),
  (38, 'Pestañina Byapple OMG Engrosa y Alarga', '04482', 4, 22000, 15500, 14200, 12, 'img/productos/pestanina-byapple-omg-engrosa-y-alarga.jpg'),
  (39, 'Pestañina Café Exclusive Bloom', 'PTC3216', 4, 30000, 18500, 17500, 19, 'img/productos/pestanina-cafe-exclusive-bloom.jpg'),
  (40, 'Pestañina Peel Of Exclusive Bloom', 'BP0044', 4, 32000, 18200, 17500, 26, 'img/productos/pestanina-peel-of-exclusive-bloom.jpg'),
  (41, 'Betun para Cejas Samy', '046001', 5, 12000, 9700, 9400, 19, 'img/productos/betun-para-cejas-samy.jpg'),
  (42, 'Pomada para Cejas Cosmos', 'COS', 5, 16000, 11700, 11000, 26, 'img/productos/pomada-para-cejas-cosmos.jpg'),
  (43, 'Tinte Fijador de Cejas Brow Set Montoc', '17815', 5, 39500, 24700, 23200, 33, 'img/productos/tinte-fijador-de-cejas-brow-set-montoc.jpg'),
  (44, 'Tinta Liquida de Cejas Vogue Resist', NULL, 5, 21000, 17800, 16800, 5, 'img/productos/tinta-liquida-de-cejas-vogue-resist.jpg'),
  (45, 'Lapiz de Cejas Brow Fan', 'PEN22', 5, 19000, 15500, 14500, 12, 'img/productos/lapiz-de-cejas-brow-fan.jpg'),
  (46, 'Lapiz Iluminador de Cejas Miis', 'PEN03', 5, 9000, 4900, 4000, 19, 'img/productos/lapiz-iluminador-de-cejas-miis.jpg'),
  (47, 'Lapiz Definidor para Cejas Lula', 'LDC0', 5, 10500, 6500, 6200, 26, 'img/productos/lapiz-definidor-para-cejas-lula.jpg'),
  (48, 'Lapiz para Cejas Alissha', 'ALISS-22', 5, 11000, 6100, 5700, 33, 'img/productos/lapiz-para-cejas-alissha.jpg'),
  (49, 'Lapiz para Cejas Bloom', 'BDC0083', 5, 15000, 8600, 7900, 5, 'img/productos/lapiz-para-cejas-bloom.jpg'),
  (50, 'Lapiz con Cepillo para Cejas OG', 'ML2116', 5, 9000, 6400, 5900, 12, 'img/productos/lapiz-con-cepillo-para-cejas-og.jpg'),
  (51, 'Jelly Pop Majikal Cherry', '15643', 6, 20900, 15900, 15000, 5, 'img/productos/jelly-pop-majikal-cherry.jpg'),
  (52, 'Jelly Pop Majikal Teddy', '15647', 6, 20900, 15900, 15000, 12, 'img/productos/jelly-pop-majikal-teddy.jpg'),
  (53, 'Bloom OMG Charm Box', 'BKPC210', 6, 34000, 25000, 24000, 19, 'img/productos/bloom-omg-charm-box.jpg'),
  (54, 'Balsamo Brillante Vogue MUA', NULL, 6, 21000, 16500, 15500, 26, 'img/productos/balsamo-brillante-vogue-mua.jpg'),
  (55, 'Balsamo de Labios Vogue', NULL, 6, 13000, 9900, 9300, 33, 'img/productos/balsamo-de-labios-vogue.jpg'),
  (56, 'Balsamo de Labios Bioaqua Durazno', 'BQY22095', 6, 4000, 2100, 1700, 5, 'img/productos/balsamo-de-labios-bioaqua-durazno.jpg'),
  (57, 'Balsamo de Labios Bioaqua Fresa', 'BQY00621', 6, 4000, 2100, 1700, 12, 'img/productos/balsamo-de-labios-bioaqua-fresa.jpg'),
  (58, 'Balsamo de Labios Bioaqua Miel', 'BQY22071', 6, 4000, 2100, 1700, 19, 'img/productos/balsamo-de-labios-bioaqua-miel.jpg'),
  (59, 'Balsamo de Labios Blueberry Kuromy', 'G3134', 6, 3500, 2200, 1900, 26, 'img/productos/balsamo-de-labios-blueberry-kuromy.jpg'),
  (60, 'Balsamo de Labios Strawberry Hello Kitty', 'M7052', 6, 3500, 2200, 1900, 33, 'img/productos/balsamo-de-labios-strawberry-hello-kitty.jpg'),
  (61, 'Base OG Aqua Cobertura Alta', 'OG/FS5209', 7, 39000, 25900, 24400, 33, 'img/productos/base-og-aqua-cobertura-alta.jpg'),
  (62, 'Base Stay Matte OG', 'FS5549', 7, 45000, 29700, 28200, 5, 'img/productos/base-stay-matte-og.jpg'),
  (63, 'Base Purpure Cobertura Alta', 'ABM24-031', 7, 35000, 26400, 25100, 12, 'img/productos/base-purpure-cobertura-alta.jpg'),
  (64, 'Base Bloomshell Cobertura Alta', 'F1205', 7, 37500, 23900, 22900, 19, 'img/productos/base-bloomshell-cobertura-alta.jpg'),
  (65, 'Base Liquida Matte Lula Cobertura Media-alta', 'ATN/BASLULA', 7, 28000, 17300, 16200, 26, 'img/productos/base-liquida-matte-lula-cobertura-media-alta.jpg'),
  (66, 'Base Liquida Ruby Rose Natural Look Cobertura Media', 'RR/8051', 7, 29000, 23500, 22700, 33, 'img/productos/base-liquida-ruby-rose-natural-look-cobertura-medi.jpg'),
  (67, 'Base Liquida Soft Blend Ruby Rose Cobertura Media Mate', 'M301', 7, 28900, 21500, 20000, 5, 'img/productos/base-liquida-soft-blend-ruby-rose-cobertura-media-.jpg'),
  (68, 'Base BB Cream Engol Cobertura Media 35ml', 'F07', 7, 12000, 7900, 7300, 12, 'img/productos/base-bb-cream-engol-cobertura-media-35ml.jpg'),
  (69, 'Base Bonita Ani-k', 'CA1862', 7, 44000, 31800, 29800, 19, 'img/productos/base-bonita-ani-k.jpg'),
  (70, 'Repuesto Base Bloom Cushion', 'B2535', 7, 17000, 11000, 10200, 26, 'img/productos/repuesto-base-bloom-cushion.jpg'),
  (71, 'Polvo Base Girl Boss Purpure', 'ABM1010', 8, 25000, 21600, 20300, 33, 'img/productos/polvo-base-girl-boss-purpure.jpg'),
  (72, 'Polvo Compacto Engol', 'EN-165PC', 8, 10000, 5000, 4400, 5, 'img/productos/polvo-compacto-engol.jpg'),
  (73, 'Polvo Compacto Girly', '17447', 8, 40000, 34700, 32700, 12, 'img/productos/polvo-compacto-girly.jpg'),
  (74, 'Polvo Compacto Flawless Samy', '269999', 8, 28000, 24500, 23000, 19, 'img/productos/polvo-compacto-flawless-samy.jpg'),
  (75, 'Mini Polvo en Gel Matificante Atenea', '15386', 8, 19000, 16200, 15300, 19, 'img/productos/mini-polvo-en-gel-matificante-atenea.jpg'),
  (76, 'Polvo Compacto Maybelline Fit Me', NULL, 8, 32000, 27400, 25700, 26, 'img/productos/polvo-compacto-maybelline-fit-me.jpg'),
  (77, 'Polvo Compacto Vogue Arroz con Avena', NULL, 8, 19900, 13700, 12800, 33, 'img/productos/polvo-compacto-vogue-arroz-con-avena.jpg'),
  (78, 'Polvo Compacto Vogue Mate Natural', NULL, 8, 20000, 16600, 15500, 5, 'img/productos/polvo-compacto-vogue-mate-natural.jpg'),
  (79, 'Base Polvo Vogue Resist', NULL, 8, 26000, 19600, 18300, 12, 'img/productos/base-polvo-vogue-resist.jpg'),
  (80, 'Mini Polvo Suelto Atenea Traslucido 9G', 'MINIPOLSUE20', 8, 37000, 24000, 22600, 33, 'img/productos/mini-polvo-suelto-atenea-traslucido-9g.jpg'),
  (81, 'Corrector Liquido Alissha', 'ALISS-04', 9, 18000, 9300, 8800, 33, 'img/productos/corrector-liquido-alissha.jpg'),
  (82, 'Corrector Skincare Alissha', 'ALISS23', 9, 16000, 9500, 8900, 5, 'img/productos/corrector-skincare-alissha.jpg'),
  (83, 'Corrector Liquido Bloom 2ml', 'B1111', 9, 13900, 9100, 8600, 12, 'img/productos/corrector-liquido-bloom-2ml.jpg'),
  (84, 'Corrector Liquido Bloom 10ml', '1010', 9, 24000, 15100, 14300, 19, 'img/productos/corrector-liquido-bloom-10ml.jpg'),
  (85, 'Corrector Liquido Bloom 10ml / 13', '1010-13', 9, 24000, 15100, 14300, 26, 'img/productos/corrector-liquido-bloom-10ml-13.jpg'),
  (86, 'Corrector Liquido Bloom XL', '0808', 9, 38000, 23900, 22500, 33, 'img/productos/corrector-liquido-bloom-xl.jpg'),
  (87, 'Corrector Liquido Anik 9ml Acabado Matte- Cobertura Alta', 'CA2668', 9, 24000, 15800, 14700, 5, 'img/productos/corrector-liquido-anik-9ml-acabado-matte-cobertura.jpg'),
  (88, 'Corrector Liquido Humide Montoc Cobertura Alta', '11998', 9, 43000, 26600, 25100, 12, 'img/productos/corrector-liquido-humide-montoc-cobertura-alta.jpg'),
  (89, 'Corrector Flawles Touch Enchante Cobertura Alta', 'EC024', 9, 35000, 21900, 20500, 19, 'img/productos/corrector-flawles-touch-enchante-cobertura-alta.jpg'),
  (90, 'Corrector Liquido Lula', 'CRRD200', 9, 17000, 10400, 9800, 26, 'img/productos/corrector-liquido-lula.jpg'),
  (91, 'Bloom Jelly Glow', 'BS0069', 10, 20000, 13400, 12500, 12, 'img/productos/bloom-jelly-glow.jpg'),
  (92, 'Blush Beauty Charm Alma Beauty', 'ABM-025', 10, 12000, 8600, 8100, 19, 'img/productos/blush-beauty-charm-alma-beauty.jpg'),
  (93, 'Blush Luminous Halo Enchante', 'EC001', 10, 25000, 14600, 13700, 26, 'img/productos/blush-luminous-halo-enchante.jpg'),
  (94, 'Duo de Rubores Atenea', NULL, 10, 45000, 30700, 28800, 33, 'img/productos/duo-de-rubores-atenea.jpg'),
  (95, 'Rubor Baked Lucky Trendy', 'RHT2202', 10, 15000, 12000, 11600, 5, 'img/productos/rubor-baked-lucky-trendy.jpg'),
  (96, 'Contorno y Rubor Villains Trendy', 'TR/DY2100', 10, 25000, 20500, 19700, 12, 'img/productos/contorno-y-rubor-villains-trendy.jpg'),
  (97, 'Rubor Liquido Sheglam Pink Slip', '641439', 10, 44000, 34000, 30000, 19, 'img/productos/rubor-liquido-sheglam-pink-slip.jpg'),
  (98, 'Rubor Liquido Sheglam Cutie Pie', '314917', 10, 44000, 34000, 30000, 26, 'img/productos/rubor-liquido-sheglam-cutie-pie.jpg'),
  (99, 'Rubor Liquido Sheglam Coral Glow', '316287', 10, 44000, 34000, 30000, 33, 'img/productos/rubor-liquido-sheglam-coral-glow.jpg'),
  (100, 'Rubor Liquido Sheglam Hot Topic', '314900', 10, 44000, 34000, 30000, 5, 'img/productos/rubor-liquido-sheglam-hot-topic.jpg'),
  (101, 'Bronzer Drops Light Set Montoc', 'BRONZERDROPS', 11, 33000, 20700, 19500, 33, 'img/productos/bronzer-drops-light-set-montoc.jpg'),
  (102, 'Body Glow Aurum OG', 'SF9243', 11, 36000, 24800, 23500, 5, 'img/productos/body-glow-aurum-og.jpg'),
  (103, 'Iluminador en Barra Shine Stone Ruby Rose', 'M702', 11, 21500, 15900, 15500, 12, 'img/productos/iluminador-en-barra-shine-stone-ruby-rose.jpg'),
  (104, 'Iluminador en Crema Ani-k', 'AK/CA2105', 11, 34000, 22500, 20700, 19, 'img/productos/iluminador-en-crema-ani-k.jpg'),
  (105, 'Iluminador OG Daily', 'Y6317', 11, 42000, 25700, 24500, 26, 'img/productos/iluminador-og-daily.jpg'),
  (106, 'Iluminador Glaseado Lula', '234574', 11, 16000, 11900, 11200, 33, 'img/productos/iluminador-glaseado-lula.jpg'),
  (107, 'Iluminador Atenea Scene', 'ATN/', 11, 34000, 22900, 21500, 5, 'img/productos/iluminador-atenea-scene.jpg'),
  (108, 'Jelly Glow Gelatina Purpure', '15890', 11, 16900, 10800, 10200, 12, 'img/productos/jelly-glow-gelatina-purpure.jpg'),
  (109, 'Iluminador Shell Coral Llavero', '8338', 11, 12000, 6500, 5500, 19, 'img/productos/iluminador-shell-coral-llavero.jpg'),
  (110, 'Iluminador Bloom Glow', 'BL/IG1054', 11, 30000, 20500, 19500, 26, 'img/productos/iluminador-bloom-glow.jpg');

-- ---------------------------------------------------------
-- Pedidos (compras de los usuarios)
-- Un pedido tiene varios productos (pedido_detalle).
-- El detalle guarda el nombre y el precio del momento de la compra,
-- así el pedido no cambia si después editan o borran el producto.
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS pedidos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT NOT NULL,
  total INT NOT NULL,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

CREATE TABLE IF NOT EXISTS pedido_detalle (
  id INT AUTO_INCREMENT PRIMARY KEY,
  pedido_id INT NOT NULL,
  producto_id INT DEFAULT NULL,
  nombre VARCHAR(100) NOT NULL,
  cantidad INT NOT NULL,
  precio_unitario INT NOT NULL,
  FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE,
  FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE SET NULL
);
