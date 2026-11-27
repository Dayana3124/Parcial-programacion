import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import conexion from "../db.js";
import { verificarToken } from "../middlewares/auth.middleware.js";
import { validarRegistro, validarLogin, hayErrores } from "../validaciones.js";

const router = Router();

// server.js monta este router en "/auth".

// POST /auth/registro
// Crea un usuario. La clave se guarda como hash de bcrypt.
// El rol siempre es "usuario": nadie puede registrarse como admin.
router.post("/registro", async (req, res) => {
  try {
    const body = req.body ?? {};
    const errores = validarRegistro(body);
    if (hayErrores(errores)) {
      return res.status(400).json({ error: "Revisa los datos del formulario", errores });
    }

    const nombre = body.nombre.trim();
    const email = body.email.trim().toLowerCase();
    const hash = await bcrypt.hash(body.password, 10);

    const [resultado] = await conexion.query(
      "INSERT INTO usuarios (nombre, email, password) VALUES (?, ?, ?)",
      [nombre, email, hash]
    );

    res.status(201).json({ id: resultado.insertId, nombre, email, rol: "usuario" });
  } catch (error) {
    // email es UNIQUE en la tabla: MySQL avisa si ya existe
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        error: "Ese email ya está registrado",
        errores: { email: "Ese email ya está registrado. Inicia sesión." }
      });
    }
    res.status(500).json({ error: error.message });
  }
});

// POST /auth/login
// Compara la clave con el hash y, si coincide, entrega el token.
router.post("/login", async (req, res) => {
  try {
    const body = req.body ?? {};
    const errores = validarLogin(body);
    if (hayErrores(errores)) {
      return res.status(400).json({ error: "Revisa los datos del formulario", errores });
    }

    const [usuarios] = await conexion.query(
      "SELECT * FROM usuarios WHERE email = ?",
      [body.email.trim().toLowerCase()]
    );
    const usuario = usuarios[0];

    // Mismo mensaje si el email no existe o si la clave está mal:
    // así no se revela qué emails están registrados.
    const ok = usuario && await bcrypt.compare(body.password, usuario.password);
    if (!ok) {
      return res.status(401).json({ error: "Email o contraseña incorrectos" });
    }

    const token = jwt.sign(
      { id: usuario.id, rol: usuario.rol },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    res.status(200).json({
      token,
      usuario: { id: usuario.id, nombre: usuario.nombre, email: usuario.email, rol: usuario.rol }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /auth/perfil  -> necesita token
// Devuelve los datos del usuario que inició sesión (con el rol de la BD).
router.get("/perfil", verificarToken, (req, res) => {
  res.status(200).json(req.usuario);
});

export default router;
