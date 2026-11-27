// Validaciones de los datos que llegan en el body.
// Cada función devuelve un objeto con UN mensaje por cada campo con error:
//   { nombre: "El nombre es obligatorio", precio: "El precio debe ser mayor a 0" }
// Si el objeto está vacío, los datos están bien.
// Así la página puede mostrar cada error debajo de su campo.

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// "12000" -> 12000 ; "" o null -> null ; "abc" -> NaN
function aNumero(valor) {
  if (valor === undefined || valor === null || valor === "") return null;
  return Number(valor);
}

function texto(valor) {
  return typeof valor === "string" ? valor.trim() : "";
}

// ---------------------------------------------------------
// Usuarios
// ---------------------------------------------------------
export function validarRegistro({ nombre, email, password }) {
  const errores = {};

  if (texto(nombre).length < 2) {
    errores.nombre = "Escribe tu nombre (mínimo 2 letras)";
  } else if (texto(nombre).length > 60) {
    errores.nombre = "El nombre puede tener máximo 60 caracteres";
  }

  if (!texto(email)) {
    errores.email = "El email es obligatorio";
  } else if (!EMAIL.test(texto(email))) {
    errores.email = "Escribe un email válido, por ejemplo ana@correo.com";
  }

  if (typeof password !== "string" || password.length === 0) {
    errores.password = "La contraseña es obligatoria";
  } else if (password.length < 6) {
    errores.password = "La contraseña debe tener al menos 6 caracteres";
  }

  return errores;
}

export function validarLogin({ email, password }) {
  const errores = {};
  if (!texto(email)) errores.email = "El email es obligatorio";
  if (typeof password !== "string" || password.length === 0) {
    errores.password = "La contraseña es obligatoria";
  }
  return errores;
}

// ---------------------------------------------------------
// Productos
// ---------------------------------------------------------

// Convierte el body en un producto limpio (números como números, textos sin espacios)
export function limpiarProducto(body) {
  return {
    nombre: texto(body.nombre),
    referencia: texto(body.referencia) || null,
    categoria_id: aNumero(body.categoria_id),
    precio: aNumero(body.precio),
    precio_mayorista: aNumero(body.precio_mayorista),
    precio_distribuidor: aNumero(body.precio_distribuidor),
    stock: aNumero(body.stock),
    imagen: texto(body.imagen) || null
  };
}

// Revisa un producto COMPLETO (POST, PUT y el resultado de un PATCH)
export function validarProducto(p) {
  const errores = {};

  if (!p.nombre) {
    errores.nombre = "El nombre es obligatorio";
  } else if (p.nombre.length < 3) {
    errores.nombre = "El nombre debe tener al menos 3 caracteres";
  } else if (p.nombre.length > 100) {
    errores.nombre = "El nombre puede tener máximo 100 caracteres";
  }

  if (p.referencia && p.referencia.length > 30) {
    errores.referencia = "La referencia puede tener máximo 30 caracteres";
  }

  if (p.categoria_id === null) {
    errores.categoria_id = "Elige una categoría";
  } else if (!Number.isInteger(p.categoria_id) || p.categoria_id <= 0) {
    errores.categoria_id = "La categoría no es válida";
  }

  if (p.precio === null) {
    errores.precio = "El precio es obligatorio";
  } else if (!Number.isInteger(p.precio) || p.precio <= 0) {
    errores.precio = "El precio debe ser un número entero mayor a 0";
  }

  if (p.precio_mayorista !== null) {
    if (!Number.isInteger(p.precio_mayorista) || p.precio_mayorista <= 0) {
      errores.precio_mayorista = "El precio mayorista debe ser un número entero mayor a 0";
    } else if (!errores.precio && p.precio_mayorista > p.precio) {
      errores.precio_mayorista = "El precio mayorista no puede ser mayor que el precio";
    }
  }

  if (p.precio_distribuidor !== null) {
    if (!Number.isInteger(p.precio_distribuidor) || p.precio_distribuidor <= 0) {
      errores.precio_distribuidor = "El precio distribuidor debe ser un número entero mayor a 0";
    } else if (!errores.precio && p.precio_distribuidor > p.precio) {
      errores.precio_distribuidor = "El precio distribuidor no puede ser mayor que el precio";
    } else if (!errores.precio_mayorista && p.precio_mayorista !== null
               && p.precio_distribuidor > p.precio_mayorista) {
      errores.precio_distribuidor = "El precio distribuidor no puede ser mayor que el mayorista";
    }
  }

  if (p.stock === null) {
    errores.stock = "El stock es obligatorio";
  } else if (!Number.isInteger(p.stock) || p.stock < 0) {
    errores.stock = "El stock debe ser un número entero, 0 o mayor";
  }

  if (p.imagen && p.imagen.length > 255) {
    errores.imagen = "La ruta de la imagen puede tener máximo 255 caracteres";
  }

  return errores;
}

// ---------------------------------------------------------
// Tonos de un producto: [ "01", "02 Rosado", ... ]  (opcional)
// ---------------------------------------------------------
export function limpiarTonos(tonos) {
  if (!Array.isArray(tonos)) return [];
  return tonos.map(t => (typeof t === "string" ? t.trim() : "")).filter(Boolean);
}

export function validarTonos(tonos) {
  const errores = {};
  if (tonos === undefined || tonos === null) return errores; // sin tonos: está bien
  if (!Array.isArray(tonos)) {
    errores.tonos = "Los tonos deben ser una lista";
    return errores;
  }
  const limpios = limpiarTonos(tonos);
  const repetidos = limpios.filter((t, i) =>
    limpios.findIndex(o => o.toLowerCase() === t.toLowerCase()) !== i);
  if (tonos.some(t => typeof t !== "string")) {
    errores.tonos = "Cada tono debe ser un texto";
  } else if (limpios.length > 30) {
    errores.tonos = "Máximo 30 tonos por producto";
  } else if (limpios.some(t => t.length > 40)) {
    errores.tonos = "Cada tono puede tener máximo 40 caracteres";
  } else if (repetidos.length > 0) {
    errores.tonos = `El tono "${repetidos[0]}" está repetido`;
  }
  return errores;
}

// ---------------------------------------------------------
// Pedidos (comprar)
// ---------------------------------------------------------
// { items: [ { producto_id: 5, cantidad: 2, tono: "02" } ] }
// (el tono se revisa en la ruta, porque hay que saber qué tonos tiene el producto)
export function validarPedido({ items }) {
  const errores = {};
  if (!Array.isArray(items) || items.length === 0) {
    errores.items = "El carrito está vacío";
    return errores;
  }
  if (items.length > 50) {
    errores.items = "Máximo 50 productos distintos por compra";
    return errores;
  }
  items.forEach((item, i) => {
    const id = Number(item?.producto_id);
    const cantidad = Number(item?.cantidad);
    const clave = Number.isInteger(id) && id > 0 ? `producto_${id}` : `item_${i}`;
    if (!Number.isInteger(id) || id <= 0) {
      errores[clave] = "Producto no válido";
    } else if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 99) {
      errores[clave] = "La cantidad debe ser un número entero entre 1 y 99";
    }
  });
  return errores;
}

export function idInvalido(id) {
  return !Number.isInteger(id) || id <= 0;
}

export function hayErrores(errores) {
  return Object.keys(errores).length > 0;
}
