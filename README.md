# API · Tienda de maquillaje (back-end)

API REST hecha con **Node.js + Express** y **MySQL** (paquete `mysql2`).
Responde en JSON, guarda las contraseñas con **bcrypt** y protege las rutas con **JWT**.

Los productos de ejemplo (139 en 14 categorías, 10 por categoría) se tomaron de un catálogo mayorista
de maquillaje, con sus **tonos** disponibles (bases, correctores, rubores, gloss, bálsamos, tintas y
delineadores de labios). "Delineadores de labios" tiene 9 porque el catálogo solo trae 9.

**La página que consume esta API está en otro repositorio:**
[Parcial-programacion-front](https://github.com/Dayana3124/Parcial-programacion-front)

## Requisitos

- Node.js 18 o más nuevo
- MySQL 8 encendido

## Cómo ejecutarla

1. Instala las dependencias:
   ```bash
   npm install
   ```
2. Copia `.env.example` como `.env` y pon tu clave de MySQL y un `JWT_SECRET` largo.
3. Crea la base de datos, las tablas y los productos (elige una opción):
   - Abre `database.sql` en MySQL Workbench y ejecútalo, **o**
   - En la terminal: `npm run db`
4. Enciende la API:
   ```bash
   npm start
   ```
   Debe aparecer `API lista en http://localhost:3000`.

> En PowerShell de Windows, si `npm` sale bloqueado ("la ejecución de scripts está deshabilitada"),
> usa `npm.cmd start` y `npm.cmd run db`.

## Roles

| Rol | Qué puede hacer |
|---|---|
| **usuario** (cliente) | Ver los productos, **comprar** (`POST /pedidos`) y ver **sus compras** |
| **admin** | **Crear, editar, cambiar stock y borrar** productos, y ver **todas las ventas** |

`database.sql` crea un administrador: **admin@maquillaje.com / admin123**.
Todo el que se registra queda con rol `usuario`. La API revisa el rol en cada petición:
si un usuario intenta crear, editar o borrar, recibe **403**.

## Estructura

```
Parcial-programacion/
├── package.json
├── .env                 # claves reales: NO va a GitHub
├── .env.example         # plantilla del .env
├── database.sql         # base de datos, tablas y productos
├── api-maquillaje.postman_collection.json
└── src/
    ├── server.js        # solo conecta las piezas (CORS, JSON, routers)
    ├── db.js            # conexión a MySQL
    ├── crear-base.js    # ejecuta database.sql (npm run db)
    ├── validaciones.js  # un mensaje de error por cada campo
    ├── routes/
    │   ├── auth.routes.js
    │   ├── productos.routes.js
    │   ├── categorias.routes.js
    │   └── pedidos.routes.js    # comprar y ver compras/ventas
    └── middlewares/
        └── auth.middleware.js   # verificarToken y soloAdmin
```

## Endpoints

| Método | Ruta | Protección | Respuestas |
|---|---|---|---|
| POST | `/auth/registro` | libre | 201 · 400 · 409 |
| POST | `/auth/login` | libre | 200 `{ token, usuario }` · 400 · 401 |
| GET | `/auth/perfil` | token | 200 · 401 |
| GET | `/productos` | libre | 200 · 400 |
| GET | `/productos/:id` | libre | 200 · 400 · 404 |
| POST | `/productos` | token + admin | 201 · 400 · 401 · 403 |
| PUT | `/productos/:id` | token + admin | 200 · 400 · 401 · 403 · 404 |
| PATCH | `/productos/:id` | token + admin | 200 · 400 · 401 · 403 · 404 |
| DELETE | `/productos/:id` | token + admin | 204 · 401 · 403 · 404 |
| GET | `/categorias` | libre | 200 |
| POST | `/pedidos` | token | 201 · 400 · 401 |
| GET | `/pedidos` | token | 200 · 401 (usuario: sus compras · admin: todas) |

### Comprar

`POST /pedidos` con el carrito:

```json
{ "items": [
  { "producto_id": 90, "cantidad": 1, "tono": "04" },
  { "producto_id": 90, "cantidad": 1, "tono": "06" },
  { "producto_id": 64, "cantidad": 2 }
] }
```

- Si el producto **tiene tonos**, `tono` es obligatorio y debe ser uno de sus tonos.
  Se puede comprar el mismo producto en varios tonos (una línea por tono).
- Si el producto **no tiene tonos**, no se envía `tono`.

Se guarda en una **transacción**: revisa tonos y stock de todo, guarda el pedido y descuenta el stock
(el stock es por producto, se suman todos sus tonos).
Si algo falla, responde 400 con el error debajo de cada producto:
`{ "errores": { "producto_90": "Escoge un tono de Base OG Aqua…" } }` o `"Solo quedan 1 unidades de …"`.
El pedido guarda el nombre, el tono y el precio del momento de la compra.

Filtros de `GET /productos`: `?categoria=6` (Gloss), `?buscar=labial`, `?max=20000` (se pueden combinar).

El token se envía en el encabezado `Authorization: Bearer <token>`.

### Errores por campo

Cuando los datos llegan mal, la API responde **400** con un mensaje por cada campo:

```json
{
  "error": "Revisa los datos del formulario",
  "errores": {
    "nombre": "El nombre debe tener al menos 3 caracteres",
    "precio": "El precio debe ser un número entero mayor a 0",
    "stock": "El stock debe ser un número entero, 0 o mayor"
  }
}
```

### Campos de un producto

| Campo | Obligatorio | Regla |
|---|---|---|
| `nombre` | sí | 3 a 100 caracteres |
| `referencia` | no | máximo 30 caracteres |
| `categoria_id` | sí | id de una categoría que exista |
| `precio` | sí | entero mayor a 0 |
| `precio_mayorista` | no | entero, no mayor que `precio` |
| `precio_distribuidor` | no | entero, no mayor que el mayorista |
| `stock` | sí | entero, 0 o mayor |
| `imagen` | no | ruta o URL, máximo 255 caracteres |
| `tonos` | no | lista de textos, ej. `["01", "02 Rosado"]`; máximo 30, sin repetir, hasta 40 caracteres cada uno |

Los tonos se guardan en la tabla `producto_tonos`. `GET /productos` trae `"tonos": []` en cada producto.
En `PUT` la lista reemplaza los tonos (si no se envía, queda sin tonos); en `PATCH` solo cambian si se envía `tonos`.

## Retos

- **Reto 1 · Rol desde la base de datos (hecho):** `verificarToken` no confía en el rol que trae el token.
  En cada petición busca al usuario en MySQL y usa el rol que tiene **ahora**.
  Si a un admin le quitan el rol, su token deja de servir para borrar (403) aunque no haya vencido.
- **Reto 2 · ORM:** no se hizo; las consultas están escritas en SQL con `mysql2`.

## Pruebas en Postman

Importa `api-maquillaje.postman_collection.json` y córrela en orden (o con *Run collection*).
Después de "Login usuario" y "Login admin", **copia el token de la respuesta y pégalo a mano** en
Authorization → Bearer Token de cada petición que dice "· token usuario" o "· token admin" (dura 1 hora).
El id del producto de prueba se guarda solo y el registro usa un email nuevo cada vez.
