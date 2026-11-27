import { Router } from "express";
import conexion from "../db.js";
import { verificarToken, soloAdmin } from "../middlewares/auth.middleware.js";
import {
  limpiarProducto, validarProducto, limpiarTonos, validarTonos, idInvalido, hayErrores
} from "../validaciones.js";

const router = Router();

// server.js monta este router en "/productos",
// por eso aquí las rutas son "/" y "/:id".

// Columnas de la tabla productos
const CAMPOS = [
  "nombre", "referencia", "categoria_id", "precio",
  "precio_mayorista", "precio_distribuidor", "stock", "imagen"
];
// Lo que se puede enviar en el body (las columnas + la lista de tonos)
const CAMPOS_BODY = [...CAMPOS, "tonos"];

// Producto con el nombre de su categoría (JOIN)
const SELECT_PRODUCTO = `
  SELECT p.id, p.nombre, p.referencia, p.categoria_id, c.nombre AS categoria,
         p.precio, p.precio_mayorista, p.precio_distribuidor, p.stock, p.imagen
  FROM productos p
  JOIN categorias c ON c.id = p.categoria_id`;

// Le agrega a cada producto su lista de tonos: [ "01", "02", ... ]
// (una sola consulta para todos los productos)
async function agregarTonos(productos) {
  if (productos.length === 0) return productos;
  const [filas] = await conexion.query(
    "SELECT producto_id, nombre FROM producto_tonos WHERE producto_id IN (?) ORDER BY id",
    [productos.map(p => p.id)]
  );
  for (const p of productos) {
    p.tonos = filas.filter(t => t.producto_id === p.id).map(t => t.nombre);
  }
  return productos;
}

async function buscarProducto(id) {
  const [filas] = await conexion.query(`${SELECT_PRODUCTO} WHERE p.id = ?`, [id]);
  if (filas.length === 0) return undefined;
  return (await agregarTonos(filas))[0];
}

// Reemplaza todos los tonos de un producto por la lista nueva
async function guardarTonos(con, productoId, tonos) {
  await con.query("DELETE FROM producto_tonos WHERE producto_id = ?", [productoId]);
  if (tonos.length > 0) {
    await con.query(
      "INSERT INTO producto_tonos (producto_id, nombre) VALUES ?",
      [tonos.map(t => [productoId, t])]
    );
  }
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

// Revisa producto + tonos y devuelve { producto, tonos, errores }
function revisar(body) {
  const producto = limpiarProducto(body);
  const tonos = limpiarTonos(body.tonos);
  const errores = { ...validarProducto(producto), ...validarTonos(body.tonos) };
  return { producto, tonos, errores };
}

// ---------------------------------------------------------
// GET /productos  -> libre
// Filtros opcionales:  ?categoria=3   ?buscar=labial   ?max=20000
// Cada producto trae "tonos": [] si no tiene, o la lista de tonos.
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
      `${SELECT_PRODUCTO}${where} ORDER BY p.categoria_id, p.id`,
      valores
    );
    res.status(200).json(await agregarTonos(productos));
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
// "tonos" es opcional: [ "01", "02 Rosado" ]
// ---------------------------------------------------------
router.post("/", verificarToken, soloAdmin, async (req, res) => {
  const { producto, tonos, errores } = revisar(req.body ?? {});
  if (hayErrores(errores)) {
    return res.status(400).json({ error: "Revisa los datos del formulario", errores });
  }

  // Transacción: el producto y sus tonos se guardan juntos
  const con = await conexion.getConnection();
  try {
    await con.beginTransaction();
    const [resultado] = await con.query(
      `INSERT INTO productos (${CAMPOS.join(", ")}) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      CAMPOS.map(campo => producto[campo])
    );
    await guardarTonos(con, resultado.insertId, tonos);
    await con.commit();
    res.status(201).json(await buscarProducto(resultado.insertId));
  } catch (error) {
    await con.rollback();
    if (errorDeDatos(error, res)) return;
    res.status(500).json({ error: error.message });
  } finally {
    con.release();
  }
});

// ---------------------------------------------------------
// PUT /productos/:id  -> solo administrador. Reemplaza el producto completo
// (si no se envían "tonos", el producto queda sin tonos).
// ---------------------------------------------------------
router.put("/:id", verificarToken, soloAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (idInvalido(id)) return res.status(400).json({ error: "ID no válido" });

  const { producto, tonos, errores } = revisar(req.body ?? {});
  if (hayErrores(errores)) {
    return res.status(400).json({ error: "Revisa los datos del formulario", errores });
  }

  const con = await conexion.getConnection();
  try {
    await con.beginTransaction();
    const [resultado] = await con.query(
      `UPDATE productos SET ${CAMPOS.map(c => `${c} = ?`).join(", ")} WHERE id = ?`,
      [...CAMPOS.map(campo => producto[campo]), id]
    );
    if (resultado.affectedRows === 0) {
      await con.rollback();
      return res.status(404).json({ error: "Producto no encontrado" });
    }
    await guardarTonos(con, id, tonos);
    await con.commit();
    res.status(200).json(await buscarProducto(id));
  } catch (error) {
    await con.rollback();
    if (errorDeDatos(error, res)) return;
    res.status(500).json({ error: error.message });
  } finally {
    con.release();
  }
});

// ---------------------------------------------------------
// PATCH /productos/:id  -> solo administrador. Cambia solo lo que se envíe.
// Ejemplos: { "stock": 15 }   { "tonos": ["01", "02"] }
// ---------------------------------------------------------
router.patch("/:id", verificarToken, soloAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (idInvalido(id)) return res.status(400).json({ error: "ID no válido" });

  const body = req.body ?? {};
  const enviados = Object.keys(body);
  const desconocidos = enviados.filter(campo => !CAMPOS_BODY.includes(campo));
  if (enviados.length === 0 || desconocidos.length > 0) {
    return res.status(400).json({
      error: "Envía al menos un campo válido: " + CAMPOS_BODY.join(", "),
      errores: Object.fromEntries(desconocidos.map(c => [c, "Este campo no existe"]))
    });
  }

  const con = await conexion.getConnection();
  try {
    const actual = await buscarProducto(id);
    if (!actual) return res.status(404).json({ error: "Producto no encontrado" });

    // Se mezcla lo que había con lo nuevo y se valida el producto completo
    const { producto, tonos, errores } = revisar({ ...actual, ...body });
    if (hayErrores(errores)) {
      return res.status(400).json({ error: "Revisa los datos enviados", errores });
    }

    await con.beginTransaction();
    await con.query(
      `UPDATE productos SET ${CAMPOS.map(c => `${c} = ?`).join(", ")} WHERE id = ?`,
      [...CAMPOS.map(campo => producto[campo]), id]
    );
    if ("tonos" in body) await guardarTonos(con, id, tonos);
    await con.commit();
    res.status(200).json(await buscarProducto(id));
  } catch (error) {
    await con.rollback().catch(() => {});
    if (errorDeDatos(error, res)) return;
    res.status(500).json({ error: error.message });
  } finally {
    con.release();
  }
});

// ---------------------------------------------------------
// DELETE /productos/:id  -> solo administrador
// (sus tonos se borran solos por el ON DELETE CASCADE)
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
