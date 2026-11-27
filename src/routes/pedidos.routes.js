import { Router } from "express";
import conexion from "../db.js";
import { verificarToken } from "../middlewares/auth.middleware.js";
import { validarPedido, hayErrores } from "../validaciones.js";

const router = Router();

// server.js monta este router en "/pedidos".
// Comprar es para cualquier usuario que haya iniciado sesión.

// ---------------------------------------------------------
// POST /pedidos  -> necesita token. Compra los productos del carrito.
// Body: { "items": [ { "producto_id": 5, "cantidad": 2, "tono": "02" }, ... ] }
// "tono" es obligatorio si el producto tiene tonos, y debe ser uno de ellos.
// Responde 201 con el pedido creado.
// Si un producto no existe, falta el tono o no hay stock suficiente: 400 con
// el error en "errores.producto_<id>", para mostrarlo debajo de ese producto.
// ---------------------------------------------------------
router.post("/", verificarToken, async (req, res) => {
  const body = req.body ?? {};
  const errores = validarPedido(body);
  if (hayErrores(errores)) {
    return res.status(400).json({ error: "Revisa el carrito", errores });
  }

  // Una línea por producto + tono (el mismo labial en dos tonos son dos líneas).
  // El stock es por producto, así que también se suman las cantidades por producto.
  const lineas = new Map();     // "id|tono" -> { id, tono, cantidad }
  const porProducto = new Map(); // id -> cantidad total
  for (const item of body.items) {
    const id = Number(item.producto_id);
    const tono = typeof item.tono === "string" && item.tono.trim() ? item.tono.trim() : null;
    const clave = `${id}|${tono ?? ""}`;
    const linea = lineas.get(clave) ?? { id, tono, cantidad: 0 };
    linea.cantidad += Number(item.cantidad);
    lineas.set(clave, linea);
    porProducto.set(id, (porProducto.get(id) ?? 0) + Number(item.cantidad));
  }
  const ids = [...porProducto.keys()];

  // Transacción: o se guarda todo el pedido, o no se guarda nada
  const con = await conexion.getConnection();
  try {
    await con.beginTransaction();

    // FOR UPDATE bloquea estos productos hasta terminar,
    // así dos compras al mismo tiempo no venden el mismo stock
    const [productos] = await con.query(
      "SELECT id, nombre, precio, stock FROM productos WHERE id IN (?) FOR UPDATE",
      [ids]
    );
    const [tonos] = await con.query(
      "SELECT producto_id, nombre FROM producto_tonos WHERE producto_id IN (?)",
      [ids]
    );

    const erroresCompra = {};
    for (const { id, tono } of lineas.values()) {
      const p = productos.find(prod => prod.id === id);
      const tonosDelProducto = tonos.filter(t => t.producto_id === id).map(t => t.nombre);
      if (!p) {
        erroresCompra[`producto_${id}`] = "Este producto ya no existe";
      } else if (tonosDelProducto.length > 0 && !tono) {
        erroresCompra[`producto_${id}`] = `Escoge un tono de ${p.nombre}`;
      } else if (tono && !tonosDelProducto.includes(tono)) {
        erroresCompra[`producto_${id}`] = tonosDelProducto.length
          ? `El tono "${tono}" no existe para ${p.nombre}`
          : `${p.nombre} no tiene tonos para escoger`;
      }
    }
    for (const id of ids) {
      const p = productos.find(prod => prod.id === id);
      if (p && !erroresCompra[`producto_${id}`] && p.stock < porProducto.get(id)) {
        erroresCompra[`producto_${id}`] = p.stock === 0
          ? `${p.nombre} está agotado`
          : `Solo quedan ${p.stock} unidades de ${p.nombre}`;
      }
    }
    if (hayErrores(erroresCompra)) {
      await con.rollback();
      return res.status(400).json({ error: "Revisa el carrito", errores: erroresCompra });
    }

    const precio = id => productos.find(p => p.id === id).precio;
    const total = [...lineas.values()].reduce((suma, l) => suma + precio(l.id) * l.cantidad, 0);
    const [resultado] = await con.query(
      "INSERT INTO pedidos (usuario_id, total) VALUES (?, ?)",
      [req.usuario.id, total]
    );
    const pedidoId = resultado.insertId;

    for (const l of lineas.values()) {
      const p = productos.find(prod => prod.id === l.id);
      await con.query(
        `INSERT INTO pedido_detalle (pedido_id, producto_id, nombre, tono, cantidad, precio_unitario)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [pedidoId, p.id, p.nombre, l.tono, l.cantidad, p.precio]
      );
    }
    for (const [id, cantidad] of porProducto) {
      await con.query("UPDATE productos SET stock = stock - ? WHERE id = ?", [cantidad, id]);
    }

    await con.commit();
    res.status(201).json(await buscarPedido(pedidoId));
  } catch (error) {
    await con.rollback();
    res.status(500).json({ error: error.message });
  } finally {
    con.release();
  }
});

// ---------------------------------------------------------
// GET /pedidos  -> necesita token
// Usuario: ve solo SUS compras. Administrador: ve TODAS las ventas.
// ---------------------------------------------------------
router.get("/", verificarToken, async (req, res) => {
  try {
    const esAdmin = req.usuario.rol === "admin";
    const [pedidos] = await conexion.query(
      `SELECT p.id, p.total, p.creado_en, u.nombre AS cliente, u.email
       FROM pedidos p JOIN usuarios u ON u.id = p.usuario_id
       ${esAdmin ? "" : "WHERE p.usuario_id = ?"}
       ORDER BY p.id DESC`,
      esAdmin ? [] : [req.usuario.id]
    );
    if (pedidos.length === 0) return res.status(200).json([]);

    const [detalles] = await conexion.query(
      `SELECT pedido_id, producto_id, nombre, tono, cantidad, precio_unitario
       FROM pedido_detalle WHERE pedido_id IN (?) ORDER BY id`,
      [pedidos.map(p => p.id)]
    );
    for (const pedido of pedidos) {
      pedido.items = detalles.filter(d => d.pedido_id === pedido.id);
    }
    res.status(200).json(pedidos);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

async function buscarPedido(id) {
  const [[pedido]] = await conexion.query(
    "SELECT id, total, creado_en FROM pedidos WHERE id = ?", [id]
  );
  const [items] = await conexion.query(
    `SELECT producto_id, nombre, tono, cantidad, precio_unitario
     FROM pedido_detalle WHERE pedido_id = ? ORDER BY id`,
    [id]
  );
  return { ...pedido, items };
}

export default router;
