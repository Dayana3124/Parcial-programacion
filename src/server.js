import "dotenv/config";
import express from "express";
import cors from "cors";
import conexion from "./db.js";
import authRouter from "./routes/auth.routes.js";
import productosRouter from "./routes/productos.routes.js";
import categoriasRouter from "./routes/categorias.routes.js";
import pedidosRouter from "./routes/pedidos.routes.js";

// server.js solo conecta las piezas: cada recurso vive en su archivo.

if (!process.env.JWT_SECRET) {
  console.log("Falta JWT_SECRET en el archivo .env (mira .env.example)");
  process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 3000;

// CORS: la página corre en otro puerto (por ejemplo 5500 con Live Server)
// y el navegador bloquea las peticiones si la API no lo autoriza.
app.use(cors());
app.set("json spaces", 2);
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ mensaje: "API de la tienda de maquillaje funcionando" });
});

app.use("/auth", authRouter);             // POST /auth/registro, POST /auth/login, GET /auth/perfil
app.use("/productos", productosRouter);   // el CRUD (crear/editar/borrar: solo admin)
app.use("/categorias", categoriasRouter); // para filtros y formularios
app.use("/pedidos", pedidosRouter);       // comprar y ver compras

// Ruta que no existe
app.use((req, res) => {
  res.status(404).json({ error: "Ruta no encontrada" });
});

// JSON mal escrito en el body u otro error inesperado
app.use((error, req, res, next) => {
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ error: "El JSON del body está mal escrito" });
  }
  res.status(500).json({ error: error.message });
});

// Revisa MySQL antes de encender
try {
  await conexion.query("SELECT 1");
  console.log("¡Conexión exitosa con MySQL!");
} catch (error) {
  console.log("Error al conectar con MySQL:", error.message);
  console.log("¿Ya ejecutaste database.sql (npm run db)? ¿Está bien el .env?");
}

app.listen(PORT, () => {
  console.log("API lista en http://localhost:" + PORT);
});
