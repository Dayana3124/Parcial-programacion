import { Router } from "express";
import conexion from "../db.js";

const router = Router();

// server.js monta este router en "/categorias".

// GET /categorias  -> libre. Cada categoría con cuántos productos tiene.
// La página la usa para llenar el filtro y el <select> del formulario.
router.get("/", async (req, res) => {
  try {
    const [categorias] = await conexion.query(
      `SELECT c.id, c.nombre, COUNT(p.id) AS total_productos
       FROM categorias c
       LEFT JOIN productos p ON p.categoria_id = c.id
       GROUP BY c.id, c.nombre
       ORDER BY c.nombre`
    );
    res.status(200).json(categorias);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
