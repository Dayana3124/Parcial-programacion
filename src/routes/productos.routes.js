import { Router } from "express";
import conexion from "../db.js";
import { verificarToken, soloAdmin } from "../middlewares/auth.middleware.js";
import {
  limpiarProducto, validarProducto, idInvalido, hayErrores
} from "../validaciones.js";

const router = Router();

// server.js monta este router en "/productos",
// por eso aquí las rutas son "/" y "/:id".

const CAMPOS = [
  "nombre", "referencia", "categoria_id", "precio",
  "precio_mayorista", "precio_distribuidor", "stock", "imagen"
];

// Producto con el nombre de su categoría (JOIN)
const SELECT_PRODUCTO = `
  SELECT p.id, p.nombre, p.referencia, p.categoria_id, c.nombre AS categoria,
         p.precio, p.precio_mayorista, p.precio_distribuidor, p.stock, p.imagen
  FROM productos p
  JOIN categorias c ON c.id = p.categoria_id`;

async function buscarProducto(id) {
  const [filas] = await conexion.query(`${SELECT_PRODUCTO} WHERE p.id = ?`, [id]);
  return filas[0];
}

// Errores de MySQL que en realidad son datos mal enviados
function errorDeDatos(error, res) {
  if (error.code === "ER_NO_REFERENCED_ROW_2") {
    res.status(400).json({
      error: "Revisa los datos del formulario",
      errores: { categoria_id: "Esa categoría no existe" }
    });
    return true;
  }
  return false;
}

// ---------------------------------------------------------
// GET /productos  -> libre
// Filtros opcionales:  ?categoria=3   ?buscar=labial   ?max=20000
// ---------------------------------------------------------
router.get("/", async (req, res) => {
  try {
    const { categoria, buscar, max } = req.query;
    const condiciones = [];
    const valores = [];

    if (categoria !== undefined && categoria !== "") {
      const id = Number(categoria);
      if (idInvalido(id)) {
        return res.status(400).json({ error: "El parámetro categoria debe ser un id válido" });
      }
      condiciones.push("p.categoria_id = ?");
      valores.push(id);
    }

    if (buscar) {
      condiciones.push("(p.nombre LIKE ? OR p.referencia LIKE ?)");
      valores.push(`%${buscar}%`, `%${buscar}%`);
    }

    if (max !== undefined && max !== "") {
      const precioMaximo = Number(max);
      if (!Number.isFinite(precioMaximo) || precioMaximo < 0) {
        return res.status(400).json({ error: "El parámetro max debe ser un número mayor o igual a 0" });
      }
      condiciones.push("p.precio <= ?");
      valores.push(precioMaximo);
    }

    const where = condiciones.length ? " WHERE " + condiciones.join(" AND ") : "";
    const [productos] = await conexion.query(
      `${SELECT_PRODUCTO}${where} ORDER BY p.id DESC`,
      valores
    );
    res.status(200).json(productos);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ---------------------------------------------------------
// GET /productos/:id  -> libre
// ---------------------------------------------------------
router.get("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (idInvalido(id)) return res.status(400).json({ error: "ID no válido" });

    const producto = await buscarProducto(id);
    if (!producto) return res.status(404).json({ error: "Producto no encontrado" });

    res.status(200).json(producto);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ---------------------------------------------------------
// POST /productos  -> solo administrador (token + rol admin)
// ---------------------------------------------------------
router.post("/", verificarToken, soloAdmin, async (req, res) => {
  try {
    const producto = limpiarProducto(req.body ?? {});
    const errores = validarProducto(producto);
    if (hayErrores(errores)) {
      return res.status(400).json({ error: "Revisa los datos del formulario", errores });
    }

    const [resultado] = await conexion.query(
      `INSERT INTO productos (${CAMPOS.join(", ")}) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      CAMPOS.map(campo => producto[campo])
    );

    res.status(201).json(await buscarProducto(resultado.insertId));
  } catch (error) {
    if (errorDeDatos(error, res)) return;
    res.status(500).json({ error: error.message });
  }
});

// ---------------------------------------------------------
// PUT /productos/:id  -> solo administrador. Reemplaza el producto completo.
// ---------------------------------------------------------
router.put("/:id", verificarToken, soloAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (idInvalido(id)) return res.status(400).json({ error: "ID no válido" });

    const producto = limpiarProducto(req.body ?? {});
    const errores = validarProducto(producto);
    if (hayErrores(errores)) {
      return res.status(400).json({ error: "Revisa los datos del formulario", errores });
    }

    const [resultado] = await conexion.query(
      `UPDATE productos SET ${CAMPOS.map(c => `${c} = ?`).join(", ")} WHERE id = ?`,
      [...CAMPOS.map(campo => producto[campo]), id]
    );
    if (resultado.affectedRows === 0) {
      return res.status(404).json({ error: "Producto no encontrado" });
    }

    res.status(200).json(await buscarProducto(id));
  } catch (error) {
    if (errorDeDatos(error, res)) return;
    res.status(500).json({ error: error.message });
  }
});

// ---------------------------------------------------------
// PATCH /productos/:id  -> solo administrador. Cambia solo lo que se envíe.
// Ejemplo: { "stock": 15 }
// ---------------------------------------------------------
router.patch("/:id", verificarToken, soloAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (idInvalido(id)) return res.status(400).json({ error: "ID no válido" });

    const body = req.body ?? {};
    const enviados = Object.keys(body);
    const desconocidos = enviados.filter(campo => !CAMPOS.includes(campo));
    if (enviados.length === 0 || desconocidos.length > 0) {
      return res.status(400).json({
        error: "Envía al menos un campo válido: " + CAMPOS.join(", "),
        errores: Object.fromEntries(desconocidos.map(c => [c, "Este campo no existe"]))
      });
    }

    const actual = await buscarProducto(id);
    if (!actual) return res.status(404).json({ error: "Producto no encontrado" });

    // Se mezcla lo que había con lo nuevo y se valida el producto completo
    const producto = limpiarProducto({ ...actual, ...body });
    const errores = validarProducto(producto);
    if (hayErrores(errores)) {
      return res.status(400).json({ error: "Revisa los datos enviados", errores });
    }

    await conexion.query(
      `UPDATE productos SET ${CAMPOS.map(c => `${c} = ?`).join(", ")} WHERE id = ?`,
      [...CAMPOS.map(campo => producto[campo]), id]
    );

    res.status(200).json(await buscarProducto(id));
  } catch (error) {
    if (errorDeDatos(error, res)) return;
    res.status(500).json({ error: error.message });
  }
});

// ---------------------------------------------------------
// DELETE /productos/:id  -> solo administrador
// ---------------------------------------------------------
router.delete("/:id", verificarToken, soloAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (idInvalido(id)) return res.status(400).json({ error: "ID no válido" });

    const [resultado] = await conexion.query("DELETE FROM productos WHERE id = ?", [id]);
    if (resultado.affectedRows === 0) {
      return res.status(404).json({ error: "Producto no encontrado" });
    }

    res.status(204).end();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
