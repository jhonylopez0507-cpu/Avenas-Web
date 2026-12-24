/* =========================================================
   Servidor de La Trasnochada en Cloudflare.

   Cloudflare entrega por su cuenta los archivos de la página
   (HTML, CSS, imágenes). Aquí solo llega lo que no es un
   archivo: por ahora, el pago con Mercado Pago.
   ========================================================= */
import { onRequestGet, onRequestPost } from "./functions/api/pago.js";

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);

    if (pathname === "/api/pago") {
      if (request.method === "GET") return onRequestGet({ env });
      if (request.method === "POST") return onRequestPost({ request, env });
      return new Response("Método no permitido", { status: 405 });
    }

    return new Response("Página no encontrada", { status: 404 });
  },
};
