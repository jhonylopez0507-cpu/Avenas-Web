/* =========================================================
   Pago en línea con Mercado Pago.
   Este archivo corre en Cloudflare, no en el navegador.

   GET  /api/pago   dice si el pago está activo
   POST /api/pago   recibe el carrito, calcula el total y devuelve
                    la página de Mercado Pago donde paga el cliente

   La llave de Mercado Pago NUNCA va aquí ni en GitHub. Se guarda
   en Cloudflare como secreto, con el nombre MP_ACCESS_TOKEN.

   IMPORTANTE: si cambias un precio o agregas un sabor en index.html,
   hazlo también aquí. Si no coinciden, el pago se detiene y no se
   cobra nada.
   ========================================================= */

// --- PRECIOS ---
const PRECIO_AVENA = 75;
const EXTRAS_AVENA = { Proteína: 25, Creatina: 15 };

const SABORES = [
  "Manzana Canela",
  "Choco-Plátano Cacahuate",
  "Durazno con Almendras",
  "Pay de Limón",
  "Carrot Cake",
  "Despertador Moka",
  "Frutos Rojos",
  "Mango Tropical",
  "Piña Colada",
  "Matcha Fresa",
];

const EXTRAS_SEMANAL = { Proteína: 125, Creatina: 75 };
const EXTRAS_QUINCENAL = { Proteína: 250, Creatina: 150 };
const EXTRAS_MENSUAL = { Proteína: 500, Creatina: 300 };

const PLANES = {
  "Plan Semanal nuevo (6 frascos)": { precio: 420, extras: EXTRAS_SEMANAL },
  "Plan Semanal Eco-Swap (6 frascos)": { precio: 378, extras: EXTRAS_SEMANAL },
  "Plan Quincenal nuevo (12 frascos)": {
    precio: 800,
    extras: EXTRAS_QUINCENAL,
  },
  "Plan Quincenal Eco-Swap (12 frascos)": {
    precio: 720,
    extras: EXTRAS_QUINCENAL,
  },
  "Plan Mensual nuevo (24 frascos)": { precio: 1500, extras: EXTRAS_MENSUAL },
  "Plan Mensual Eco-Swap (24 frascos)": {
    precio: 1350,
    extras: EXTRAS_MENSUAL,
  },
};

// --- AJUSTES ---
const WHATSAPP = "56 4385 2908";
const NOMBRE_EN_ESTADO_DE_CUENTA = "LATRASNOCHADA"; // máximo 13 letras
const MAX_PRODUCTOS = 40;
const MAX_CANTIDAD = 50;
const AVISO_FALLA =
  "No pudimos abrir Mercado Pago. Intenta de nuevo o manda tu pedido por WhatsApp.";

// Error con un mensaje que sí puede leer el cliente
class ErrorDePedido extends Error {}

function responder(datos, status = 200) {
  return Response.json(datos, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function recortar(texto, maximo) {
  return texto.length <= maximo ? texto : `${texto.slice(0, maximo - 1)}…`;
}

function buscarProducto(nombre) {
  if (SABORES.includes(nombre)) {
    return { precio: PRECIO_AVENA, extras: EXTRAS_AVENA };
  }
  return Object.hasOwn(PLANES, nombre) ? PLANES[nombre] : null;
}

// Calcula el pedido con los precios de este archivo.
// Del navegador solo se usan los nombres, los extras y las cantidades.
function calcularPedido(articulos) {
  if (!Array.isArray(articulos) || articulos.length === 0) {
    throw new ErrorDePedido("Tu carrito está vacío.");
  }
  if (articulos.length > MAX_PRODUCTOS) {
    throw new ErrorDePedido(
      "Para un pedido tan grande, escríbenos por WhatsApp.",
    );
  }

  let total = 0;

  const lineas = articulos.map((articulo) => {
    const nombre = String(articulo?.nombre ?? "");
    const cantidad = articulo?.cantidad;
    const producto = buscarProducto(nombre);

    if (!producto) {
      throw new ErrorDePedido(
        "Un producto de tu carrito ya no está disponible. Vacía el carrito y agrégalo de nuevo.",
      );
    }
    if (!Number.isInteger(cantidad) || cantidad < 1) {
      throw new ErrorDePedido("Revisa las cantidades de tu carrito.");
    }
    if (cantidad > MAX_CANTIDAD) {
      throw new ErrorDePedido(
        "Para un pedido tan grande, escríbenos por WhatsApp.",
      );
    }

    // "Proteína (promo paga 5 de cada 6)" se busca como "Proteína"
    const lista = Array.isArray(articulo.extras) ? articulo.extras : [];
    const extras = [
      ...new Set(lista.map((extra) => String(extra).split(" (")[0])),
    ];

    let precio = producto.precio;
    extras.forEach((extra) => {
      if (!Object.hasOwn(producto.extras, extra)) {
        throw new ErrorDePedido("Revisa los extras de tu carrito.");
      }
      precio += producto.extras[extra];
    });

    total += precio * cantidad;
    return `${cantidad}x ${[nombre, ...extras].join(" + ")}`;
  });

  return { total, detalle: lineas.join(", ") };
}

// Ejemplo: LT-2412-K7Q9 (día, mes y cuatro caracteres al azar)
function crearNumeroDePedido() {
  const fecha = new Date()
    .toLocaleDateString("es-MX", {
      timeZone: "America/Mexico_City",
      day: "2-digit",
      month: "2-digit",
    })
    .replace(/\D/g, "");
  const letras = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // sin I, L, O, 0 ni 1
  const azar = crypto.getRandomValues(new Uint8Array(4));
  const clave = Array.from(azar, (n) => letras[n % letras.length]).join("");
  return `LT-${fecha}-${clave}`;
}

// --- GET: ¿está activo el pago? ---
export function onRequestGet({ env }) {
  return responder({ activo: Boolean(env.MP_ACCESS_TOKEN?.trim()) });
}

// --- POST: preparar el pago ---
export async function onRequestPost({ request, env }) {
  const llave = env.MP_ACCESS_TOKEN?.trim();
  if (!llave) return responder({ error: AVISO_FALLA }, 503);

  // Solo se aceptan pedidos hechos desde esta misma página
  const sitio = new URL(request.url).origin;
  if (request.headers.get("Origin") !== sitio) {
    return responder({ error: "Origen no permitido." }, 403);
  }

  let pedido;
  try {
    const datos = await request.json();
    pedido = calcularPedido(datos?.articulos);
    // Si el cliente vio otro total, no se cobra
    if (datos.total !== pedido.total) {
      throw new ErrorDePedido(
        "Un precio cambió. Vacía tu carrito y agrega tus productos de nuevo.",
      );
    }
  } catch (error) {
    const mensaje =
      error instanceof ErrorDePedido
        ? error.message
        : "No entendimos tu pedido.";
    return responder({ error: mensaje }, 400);
  }

  const numero = crearNumeroDePedido();
  // Mercado Pago solo regresa a direcciones con https
  const inicio = `${sitio.replace("http://", "https://")}/`;

  try {
    const respuesta = await fetch(
      "https://api.mercadopago.com/checkout/preferences",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${llave}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          items: [
            {
              id: numero,
              // Este título lo ven el cliente y tú en Mercado Pago
              title: `Pedido ${numero}: ${recortar(pedido.detalle, 170)} · Entrega por WhatsApp ${WHATSAPP}`,
              description: recortar(pedido.detalle, 250),
              quantity: 1,
              currency_id: "MXN",
              unit_price: pedido.total,
            },
          ],
          external_reference: numero,
          statement_descriptor: NOMBRE_EN_ESTADO_DE_CUENTA,
          metadata: { pedido: numero, detalle: pedido.detalle },
          back_urls: { success: inicio, pending: inicio, failure: inicio },
          auto_return: "approved",
        }),
      },
    );

    if (!respuesta.ok) {
      throw new Error(`${respuesta.status} ${await respuesta.text()}`);
    }

    const { init_point: url } = await respuesta.json();
    if (!url) throw new Error("Mercado Pago no devolvió la página de pago");
    return responder({ url, pedido: numero });
  } catch (error) {
    // El motivo real solo se ve en los registros de Cloudflare
    console.error("Mercado Pago:", error.message);
    return responder({ error: AVISO_FALLA }, 502);
  }
}
