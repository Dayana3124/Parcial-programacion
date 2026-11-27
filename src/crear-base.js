// Ejecuta database.sql en MySQL: crea la base, las tablas y los productos.
// Uso:  npm run db
// (Es lo mismo que abrir database.sql en MySQL Workbench y darle al rayo.)
import mysql from "mysql2/promise";
import { readFile } from "node:fs/promises";
import "dotenv/config";

try {
  const sql = await readFile(new URL("../database.sql", import.meta.url), "utf8");

  // Sin "database" porque la base todavía puede no existir
  const conexion = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
    charset: "utf8mb4",
    multipleStatements: true
  });

  await conexion.query(sql);
  const [[{ total }]] = await conexion.query(
    "SELECT COUNT(*) AS total FROM maquillaje_parcial.productos"
  );
  console.log(`Base de datos lista: ${total} productos.`);
  await conexion.end();
} catch (error) {
  console.log("No se pudo crear la base de datos:", error.message);
  process.exit(1);
}
