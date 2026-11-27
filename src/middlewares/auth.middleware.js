import jwt from "jsonwebtoken";
import conexion from "../db.js";

// Revisa el token ANTES de que se ejecute la ruta.
// El token llega en el encabezado:  Authorization: Bearer <token>
//
// RETO 1 (rol desde la base de datos):
// el token trae { id, rol }, pero el rol pudo cambiar después del login
// (por ejemplo, le quitaron el permiso de administrador).
// Por eso, con el id del token se busca al usuario en MySQL en CADA petición
// y se usa el rol que hay AHORA en la base de datos, no el del token.
export async function verificarToken(req, res, next) {
  const header = req.headers.authorization ?? "";
  const [tipo, token] = header.split(" ");

  if (tipo !== "Bearer" || !token) {
    return res.status(401).json({ error: "Falta el token. Inicia sesión." });
  }

  let datos;
  try {
    // Revisa la firma y que no haya vencido
    datos = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: "Token inválido o vencido. Inicia sesión otra vez." });
  }

  try {
    const [usuarios] = await conexion.query(
      "SELECT id, nombre, email, rol FROM usuarios WHERE id = ?",
      [datos.id]
    );
    if (usuarios.length === 0) {
      return res.status(401).json({ error: "El usuario ya no existe. Inicia sesión otra vez." });
    }
    req.usuario = usuarios[0]; // { id, nombre, email, rol } tal como está en la BD
    next();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

// Va DESPUÉS de verificarToken: usa el rol que se leyó de la base de datos.
export function soloAdmin(req, res, next) {
  if (req.usuario?.rol !== "admin") {
    return res.status(403).json({ error: "Solo un administrador puede hacer esto" });
  }
  next();
}
