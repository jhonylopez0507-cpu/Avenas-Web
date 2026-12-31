const NUMERO_WHATSAPP = "525643852908";
const CLAVE_CARRITO = "avenasTrasnochadasCarrito";
const CLAVE_ENTREGA = "laTrasnochadaEntrega";
const FUERA_DE_ZONA = "Fuera de Los Reyes La Paz";
const OTRO_PUNTO = "Otro punto en Los Reyes La Paz";

// Días de entrega: 1 es lunes y 6 es sábado
const DIAS_DE_ENTREGA = [1, 2, 3, 4, 5, 6];
const DIAS_DE_PLAN = [1, 4];
// Lo que se pide desde esta hora se entrega un día después (20 = 8:00 pm)
const HORA_LIMITE = 20;
// Fechas sin entrega, por festivo o descanso. Se escriben año-mes-día.
const SIN_ENTREGA = ["2027-01-01", "2027-01-02"];

// --- ESTADO DEL CARRITO ---
let carrito = cargarCarrito();

function cargarCarrito() {
  try {
    const guardado = localStorage.getItem(CLAVE_CARRITO);
    return guardado ? JSON.parse(guardado) : [];
  } catch (error) {
    return [];
  }
}

function guardarCarrito() {
  try {
    localStorage.setItem(CLAVE_CARRITO, JSON.stringify(carrito));
  } catch (error) {
    // Si falla el guardado (modo privado, etc.), el carrito sigue en memoria
  }
}

// Lee las casillas de proteína/creatina marcadas dentro de un contenedor
function leerExtrasSeleccionados(contenedor) {
  const casillas = contenedor.querySelectorAll(
    'input[type="checkbox"]:checked',
  );
  return Array.from(casillas).map((casilla) => ({
    nombre: casilla.dataset.extra,
    precio: Number(casilla.dataset.precio),
  }));
}

// 1. Agregar una avena individual al carrito (desde su tarjeta)
function agregarAvenaAlCarrito(boton, sabor, precioBase) {
  const tarjeta = boton.closest(".tarjeta");
  const extras = leerExtrasSeleccionados(tarjeta);

  carrito.push({
    tipo: "individual",
    nombre: sabor,
    precioBase,
    extras,
    cantidad: 1,
  });

  // Desmarcamos las casillas para el siguiente pedido
  tarjeta
    .querySelectorAll('input[type="checkbox"]')
    .forEach((c) => (c.checked = false));

  guardarCarrito();
  renderCarrito();
  abrirCarrito();
}

// 2. Agregar un plan (semanal, quincenal o mensual) al carrito
function agregarPlanAlCarrito(boton, nombrePlan, precioBase) {
  const contenedorExtras = boton
    .closest(".tarjeta-plan")
    .querySelector(".extras");
  const extras = leerExtrasSeleccionados(contenedorExtras);

  carrito.push({
    tipo: "plan",
    nombre: nombrePlan,
    precioBase,
    extras,
    cantidad: 1,
  });

  contenedorExtras
    .querySelectorAll('input[type="checkbox"]')
    .forEach((c) => (c.checked = false));

  guardarCarrito();
  renderCarrito();
  abrirCarrito();
}

// 3. Agregar el Pack Prueba (tres sabores a elegir, uno por persona)
function agregarPackAlCarrito(boton, nombrePack, precioBase) {
  const pack = boton.closest(".pack");
  const listas = Array.from(pack.querySelectorAll("select"));

  // Solo va un pack por pedido: si ya había uno, se cambia por este
  carrito = carrito.filter((item) => item.tipo !== "pack");
  carrito.push({
    tipo: "pack",
    nombre: nombrePack,
    precioBase,
    sabores: listas.map((lista) => lista.value),
    extras: leerExtrasSeleccionados(pack),
    cantidad: 1,
  });

  pack
    .querySelectorAll('input[type="checkbox"]')
    .forEach((c) => (c.checked = false));

  guardarCarrito();
  renderCarrito();
  abrirCarrito();
}

function precioLineaItem(item) {
  const extrasTotal = item.extras.reduce(
    (suma, extra) => suma + extra.precio,
    0,
  );
  return (item.precioBase + extrasTotal) * item.cantidad;
}

function cambiarCantidad(indice, delta) {
  const item = carrito[indice];
  if (!item || (item.tipo === "pack" && delta > 0)) return;

  item.cantidad += delta;
  if (item.cantidad < 1) {
    carrito.splice(indice, 1);
  }

  guardarCarrito();
  renderCarrito();
}

function eliminarDelCarrito(indice) {
  carrito.splice(indice, 1);
  guardarCarrito();
  renderCarrito();
}

function vaciarCarrito() {
  carrito = [];
  guardarCarrito();
  renderCarrito();
}

function renderCarrito() {
  const contenedor = document.getElementById("carritoItems");
  const totalEl = document.getElementById("carritoTotal");
  const contadorEl = document.getElementById("carritoContador");

  // Si el carrito cambia, el aviso de error anterior ya no aplica
  document.getElementById("carritoError").hidden = true;

  const vacio = carrito.length === 0;
  entrega.hidden = vacio;
  document.getElementById("btnVaciar").hidden = vacio;
  mostrarEntrega();

  contadorEl.textContent = carrito.reduce(
    (suma, item) => suma + item.cantidad,
    0,
  );

  if (vacio) {
    contenedor.innerHTML =
      '<p class="carrito-vacio">Todavía no agregas nada.</p>';
    totalEl.textContent = "$0";
    return;
  }

  contenedor.innerHTML = "";
  let total = 0;

  carrito.forEach((item, indice) => {
    const subtotal = precioLineaItem(item);
    total += subtotal;

    const extrasTexto = item.extras.length
      ? item.extras.map((e) => e.nombre).join(" + ")
      : "Sin extras";
    const saboresTexto = item.sabores ? `${item.sabores.join(", ")}. ` : "";
    const botonMas =
      item.tipo === "pack"
        ? ""
        : `<button type="button" onclick="cambiarCantidad(${indice}, 1)">+</button>`;

    const fila = document.createElement("div");
    fila.className = "carrito-item";
    fila.innerHTML = `
      <div class="carrito-item-titulo">
        <span>${item.nombre}</span>
        <span>$${subtotal}</span>
      </div>
      <div class="carrito-item-extras">${saboresTexto}${extrasTexto}</div>
      <div class="carrito-item-controles">
        <div class="carrito-cantidad">
          <button type="button" onclick="cambiarCantidad(${indice}, -1)">-</button>
          <span>${item.cantidad}</span>
          ${botonMas}
        </div>
        <button type="button" class="carrito-quitar" onclick="eliminarDelCarrito(${indice})">Quitar</button>
      </div>
    `;
    contenedor.appendChild(fila);
  });

  totalEl.textContent = `$${total}`;
}

function totalCarrito() {
  return carrito.reduce((suma, item) => suma + precioLineaItem(item), 0);
}

// Lista de productos en texto, para los mensajes de WhatsApp
function detalleCarrito() {
  return carrito
    .map((item) => {
      const saboresTexto = item.sabores ? `: ${item.sabores.join(", ")}` : "";
      const extrasTexto = item.extras.length
        ? ` (${item.extras.map((e) => e.nombre).join(" + ")})`
        : "";
      return `• ${item.cantidad}x ${item.nombre}${saboresTexto}${extrasTexto} - $${precioLineaItem(item)}\n`;
    })
    .join("");
}

// Cierra los mensajes de WhatsApp con el día, la hora y el punto que eligió
function textoEntrega({ dia, punto, hora } = {}) {
  if (punto === FUERA_DE_ZONA) {
    return "Estoy fuera de Los Reyes La Paz. ¿Entregan en ";
  }
  if (!dia || !punto || !hora) {
    return "Me gustaría acordar la entrega.\nPunto y hora: ";
  }
  const fecha = escribirDia(new Date(`${dia}T12:00`));
  const cierre = punto === OTRO_PUNTO ? "¿Se puede en " : "¿Me confirmas?";
  return `Entrega: ${fecha}, de ${hora}\nPunto: ${punto}\n${cierre}`;
}

function construirMensajePedido() {
  return (
    "¡Hola, La Trasnochada! Quiero pedir lo siguiente:\n\n" +
    `${detalleCarrito()}\nTotal: $${totalCarrito()} MXN\n\n` +
    textoEntrega(leerEntrega())
  );
}

function enlaceWhatsApp(mensaje) {
  return `https://wa.me/${NUMERO_WHATSAPP}?text=${encodeURIComponent(mensaje)}`;
}

function enviarPedidoPorWhatsApp() {
  if (carrito.length === 0) return;
  window.open(enlaceWhatsApp(construirMensajePedido()), "_blank");
}

// --- ABRIR / CERRAR CARRITO ---
function abrirCarrito() {
  document.getElementById("carritoPanel").classList.add("abierto");
  document.getElementById("carritoOverlay").classList.add("abierto");
  document.getElementById("carritoPanel").setAttribute("aria-hidden", "false");
}

function cerrarCarritoPanel() {
  document.getElementById("carritoPanel").classList.remove("abierto");
  document.getElementById("carritoOverlay").classList.remove("abierto");
  document.getElementById("carritoPanel").setAttribute("aria-hidden", "true");
}

document.getElementById("btnCarrito").addEventListener("click", abrirCarrito);
document
  .getElementById("cerrarCarrito")
  .addEventListener("click", cerrarCarritoPanel);
document
  .getElementById("carritoOverlay")
  .addEventListener("click", cerrarCarritoPanel);
document.getElementById("btnVaciar").addEventListener("click", vaciarCarrito);
document
  .getElementById("btnEnviarPedido")
  .addEventListener("click", enviarPedidoPorWhatsApp);

// --- DÍA, PUNTO Y HORA DE ENTREGA ---
// El día lo calcula la página. El punto y la hora se eligen en el carrito,
// antes de pagar, y functions/api/pago.js los vuelve a revisar.
const entrega = document.getElementById("carritoEntrega");
const entregaPunto = document.getElementById("entregaPunto");
const entregaHora = document.getElementById("entregaHora");
const entregaAviso = document.getElementById("entregaAviso");

function hayPlanEnCarrito() {
  return carrito.some((item) => item.tipo === "plan");
}

// "2027-01-04"
function fechaCorta(dia) {
  const dosCifras = (numero) => String(numero).padStart(2, "0");
  return `${dia.getFullYear()}-${dosCifras(dia.getMonth() + 1)}-${dosCifras(dia.getDate())}`;
}

// "lunes 4 de enero"
function escribirDia(dia) {
  const partes = { weekday: "long", day: "numeric", month: "long" };
  return dia.toLocaleDateString("es-MX", partes).replace(",", "");
}

// Primer día en que podemos entregar lo que se pide en este momento
function calcularDia() {
  const ahora = new Date();
  const dias = hayPlanEnCarrito() ? DIAS_DE_PLAN : DIAS_DE_ENTREGA;
  const dia = new Date(ahora);

  dia.setDate(dia.getDate() + (ahora.getHours() < HORA_LIMITE ? 1 : 2));
  while (
    !dias.includes(dia.getDay()) ||
    SIN_ENTREGA.includes(fechaCorta(dia))
  ) {
    dia.setDate(dia.getDate() + 1);
  }
  return dia;
}

function leerEntrega() {
  return {
    dia: fechaCorta(calcularDia()),
    punto: entregaPunto.value,
    hora: entregaHora.value,
  };
}

// Dice qué falta para poder entregar. Si todo está bien, devuelve ""
function revisarEntrega() {
  const { punto, hora } = leerEntrega();
  if (!punto) return "Elige dónde te entregamos.";
  if (punto === FUERA_DE_ZONA) {
    return "Antes de pagar, mándanos tu pedido por WhatsApp y te decimos si llegamos.";
  }
  return hora ? "" : "Elige a qué hora pasas por tu pedido.";
}

function mostrarEntrega() {
  const fuera = entregaPunto.value === FUERA_DE_ZONA;
  const dia = calcularDia();
  const esSabado = dia.getDay() === 6;

  // Los sábados hay menos horas: las demás no se pueden elegir
  [...entregaHora.options].forEach((opcion) => {
    opcion.disabled =
      esSabado && opcion.value !== "" && !("sabado" in opcion.dataset);
  });
  if (entregaHora.selectedOptions[0]?.disabled) entregaHora.selectedIndex = 0;

  let aviso = `Tu pedido se entrega el ${escribirDia(dia)}.`;
  if (esSabado) aviso += " Ese día entregamos de 8:00 a 11:00 am.";
  if (hayPlanEnCarrito()) {
    aviso = `Tu plan empieza el ${escribirDia(dia)}. Entregamos cada lunes y jueves.`;
  }
  entregaAviso.textContent = fuera ? revisarEntrega() : aviso;
  entregaAviso.classList.toggle("falta", fuera);
}

function guardarEntrega() {
  try {
    localStorage.setItem(CLAVE_ENTREGA, JSON.stringify(leerEntrega()));
  } catch (error) {
    // Sin almacenamiento, solo los vuelve a elegir si recarga la página
  }
  mostrarErrorPago("");
  mostrarEntrega();
}

// Si ya había elegido, se lo recordamos
try {
  const guardada = JSON.parse(localStorage.getItem(CLAVE_ENTREGA)) ?? {};
  entregaPunto.value = guardada.punto ?? "";
  entregaHora.value = guardada.hora ?? "";
} catch (error) {
  // Sin nada guardado, empieza en "Elige dónde"
}
if (!entregaPunto.value) entregaPunto.selectedIndex = 0;
if (!entregaHora.value) entregaHora.selectedIndex = 0;

entregaPunto.addEventListener("change", guardarEntrega);
entregaHora.addEventListener("change", guardarEntrega);

// --- PACK PRUEBA ---
// Las listas se llenan con los sabores del menú, y cada foto sigue a su lista
const saboresDelMenu = Array.from(
  document.querySelectorAll("#sabores .tarjeta"),
).map((tarjeta) => ({
  nombre: tarjeta.querySelector("h3").textContent.trim(),
  foto: tarjeta.querySelector("img").getAttribute("src"),
}));

document.querySelectorAll(".pack-sabor").forEach((espacio) => {
  const lista = espacio.querySelector("select");
  const foto = espacio.querySelector("img");
  const ponerFoto = () => {
    foto.src = saboresDelMenu[lista.selectedIndex].foto;
  };

  saboresDelMenu.forEach(({ nombre }) => lista.add(new Option(nombre)));
  lista.value = lista.dataset.inicial;
  if (!lista.value) lista.selectedIndex = 0; // ese sabor ya no está en el menú
  lista.addEventListener("change", ponerFoto);
  ponerFoto();
});

// Pinta el carrito guardado (si el cliente recarga la página)
renderCarrito();

// --- PAGO EN LÍNEA (Mercado Pago) ---
// El cobro lo prepara functions/api/pago.js, que corre en Cloudflare.
// Donde no existe (Live Server, GitHub Pages) el botón queda oculto
// y la tienda sigue vendiendo por WhatsApp.
const RUTA_PAGO = "api/pago";
const CLAVE_PAGO = "laTrasnochadaPago";
const btnPagar = document.getElementById("btnPagar");
const carritoNota = document.getElementById("carritoNota");
const carritoError = document.getElementById("carritoError");
const avisoPago = document.getElementById("avisoPago");
const TEXTO_BTN_PAGAR = btnPagar.textContent;

// Guarda el último pedido enviado a pagar, para reconocerlo al regresar
function leerPago() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_PAGO));
  } catch (error) {
    return null;
  }
}

function guardarPago(pago) {
  try {
    if (pago) localStorage.setItem(CLAVE_PAGO, JSON.stringify(pago));
    else localStorage.removeItem(CLAVE_PAGO);
  } catch (error) {
    // Sin almacenamiento, el aviso solo muestra el número de pedido
  }
}

function mostrarErrorPago(mensaje) {
  carritoError.textContent = mensaje;
  carritoError.hidden = !mensaje;
}

function restaurarBotonPagar() {
  btnPagar.disabled = false;
  btnPagar.textContent = TEXTO_BTN_PAGAR;
}

// Muestra el botón solo si el servidor de pago está listo
async function activarPago() {
  try {
    const respuesta = await fetch(RUTA_PAGO);
    const { activo } = await respuesta.json();
    btnPagar.hidden = !activo;
    carritoNota.hidden = !activo;
  } catch (error) {
    // Aquí no hay servidor de pago: queda el pedido por WhatsApp
  }
}

async function pagarPedido() {
  mostrarErrorPago("");
  if (carrito.length === 0) {
    mostrarErrorPago("Agrega al menos una avena o un plan.");
    return;
  }

  // Si dieron las 8:00 pm con el carrito abierto, el día de entrega cambia
  const avisoAnterior = entregaAviso.textContent;
  mostrarEntrega();
  if (entregaAviso.textContent !== avisoAnterior) {
    mostrarErrorPago("Cambió el día de tu entrega. Revísalo antes de pagar.");
    entrega.scrollIntoView({ block: "nearest" });
    return;
  }

  const problema = revisarEntrega();
  if (problema) {
    mostrarErrorPago(problema);
    entrega.scrollIntoView({ block: "nearest" });
    const falta =
      entregaPunto.value && !entregaHora.value ? entregaHora : entregaPunto;
    falta.focus({ preventScroll: true });
    return;
  }

  btnPagar.disabled = true;
  btnPagar.textContent = "Abriendo Mercado Pago…";

  // El servidor vuelve a calcular el total con sus propios precios
  const total = totalCarrito();
  const datosEntrega = leerEntrega();
  const articulos = carrito.map((item) => ({
    nombre: item.nombre,
    sabores: item.sabores,
    extras: item.extras.map((extra) => extra.nombre),
    cantidad: item.cantidad,
  }));

  try {
    const respuesta = await fetch(RUTA_PAGO, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ articulos, total, entrega: datosEntrega }),
    });
    const datos = await respuesta.json();
    if (!respuesta.ok) {
      mostrarErrorPago(datos.error);
      restaurarBotonPagar();
      return;
    }

    guardarPago({
      pedido: datos.pedido,
      detalle: detalleCarrito(),
      total,
      entrega: datosEntrega,
    });
    window.location.assign(datos.url);
  } catch (error) {
    mostrarErrorPago(
      "No hay conexión. Intenta de nuevo o manda tu pedido por WhatsApp.",
    );
    restaurarBotonPagar();
  }
}

// --- AL VOLVER DE MERCADO PAGO ---
const ESTADOS_PAGO = {
  approved: "aprobado",
  pending: "pendiente",
  in_process: "pendiente",
  authorized: "pendiente",
  rejected: "rechazado",
  cancelled: "rechazado",
};

const AVISOS_PAGO = {
  aprobado: {
    titulo: "¡Pago recibido!",
    texto: "Falta un paso: avísanos por WhatsApp para confirmar tu entrega.",
    boton: "Confirmar por WhatsApp",
    saludo: "Ya pagué con Mercado Pago el pedido",
  },
  pendiente: {
    titulo: "Tu pago está en proceso",
    texto:
      "Preparamos tu pedido cuando Mercado Pago confirme el pago. Mientras, avísanos por WhatsApp para apartar tu entrega.",
    boton: "Confirmar por WhatsApp",
    saludo: "Mi pago en Mercado Pago está en proceso. Es el pedido",
  },
  rechazado: {
    titulo: "El pago no pasó",
    texto:
      "Tu carrito sigue aquí. Intenta con otra forma de pago o manda tu pedido por WhatsApp.",
    boton: "Enviar pedido por WhatsApp",
  },
};

function construirMensajePago(pago) {
  let mensaje = `¡Hola, La Trasnochada! ${AVISOS_PAGO[pago.estado].saludo} ${pago.pedido}.\n\n`;
  if (pago.detalle) {
    mensaje += `${pago.detalle}\nTotal: $${pago.total} MXN\n`;
  }
  if (pago.operacion) {
    mensaje += `Número de operación: ${pago.operacion}\n`;
  }
  return `${mensaje}\n${textoEntrega(pago.entrega)}`;
}

function mostrarAvisoPago(pago) {
  const aviso = AVISOS_PAGO[pago.estado];
  const rechazado = pago.estado === "rechazado";
  const pedido = document.getElementById("avisoPagoPedido");
  const enlace = document.getElementById("avisoPagoWhatsApp");

  document.getElementById("avisoPagoTitulo").textContent = aviso.titulo;
  document.getElementById("avisoPagoTexto").textContent = aviso.texto;
  document.getElementById("avisoPagoCerrar").textContent = rechazado
    ? "Volver al carrito"
    : "Cerrar";
  pedido.textContent = `Pedido ${pago.pedido}`;
  pedido.hidden = rechazado;
  enlace.textContent = aviso.boton;
  enlace.href = enlaceWhatsApp(
    rechazado && carrito.length
      ? construirMensajePedido()
      : rechazado
        ? "¡Hola, La Trasnochada! Quiero hacer un pedido."
        : construirMensajePago(pago),
  );

  avisoPago.dataset.estado = pago.estado;
  avisoPago.showModal();
}

function revisarRegresoDePago() {
  const datos = new URLSearchParams(window.location.search);
  const pedido = datos.get("external_reference") ?? "";
  const guardado = leerPago();

  if (!/^LT-\d{4}-[A-Z0-9]{4}$/.test(pedido)) {
    // Ya pagó, pero todavía no nos escribe: se lo recordamos
    if (AVISOS_PAGO[guardado?.estado]) mostrarAvisoPago(guardado);
    return;
  }

  // Se limpia la dirección para no repetir el aviso al recargar
  window.history.replaceState(null, "", window.location.pathname);

  const estado = ESTADOS_PAGO[datos.get("status")];
  const esMismoPedido = guardado?.pedido === pedido;

  if (estado === "aprobado" || estado === "pendiente") {
    const operacion = datos.get("payment_id") ?? "";
    const pago = {
      ...(esMismoPedido ? guardado : { pedido }),
      estado,
      operacion: /^\d+$/.test(operacion) ? operacion : "",
    };
    guardarPago(pago);
    if (esMismoPedido) vaciarCarrito();
    mostrarAvisoPago(pago);
    return;
  }

  // Rechazado o cerrado sin pagar: el carrito se queda como estaba
  guardarPago(null);
  if (estado === "rechazado") mostrarAvisoPago({ estado, pedido });
  else abrirCarrito();
}

btnPagar.addEventListener("click", pagarPedido);

document.getElementById("avisoPagoWhatsApp").addEventListener("click", () => {
  guardarPago(null); // ya nos escribió, no hace falta recordárselo
  avisoPago.close();
});

document.getElementById("avisoPagoCerrar").addEventListener("click", () => {
  avisoPago.close();
  if (avisoPago.dataset.estado === "rechazado") abrirCarrito();
});

// Si regresa con la flecha "atrás", el botón vuelve a servir
window.addEventListener("pageshow", restaurarBotonPagar);

// --- MENÚ MÓVIL (hamburguesa) ---
const navToggle = document.getElementById("navToggle");
const navLinks = document.getElementById("navLinks");

if (navToggle && navLinks) {
  navToggle.addEventListener("click", () => {
    const abierto = navLinks.classList.toggle("abierto");
    navToggle.setAttribute("aria-expanded", abierto ? "true" : "false");
  });

  navLinks.querySelectorAll("a").forEach((enlace) => {
    enlace.addEventListener("click", () => {
      navLinks.classList.remove("abierto");
      navToggle.setAttribute("aria-expanded", "false");
    });
  });
}

// --- ANIMACIÓN DE APARICIÓN AL HACER SCROLL ---
const tarjetas = document.querySelectorAll(".tarjeta");

const observador = new IntersectionObserver(
  (entradas) => {
    entradas.forEach((entrada) => {
      if (entrada.isIntersecting) {
        entrada.target.classList.add("visible");
        observador.unobserve(entrada.target);
      }
    });
  },
  {
    threshold: 0.15,
  },
);

tarjetas.forEach((tarjeta) => {
  observador.observe(tarjeta);
});

// --- EFECTO INMERSIVO (profundidad con el mouse, flotación y scroll) ---
const sinAnimacion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;
const heroSeccion = document.getElementById("inicio");
const heroEscena = document.getElementById("heroEscena");
const frascoHero = document.getElementById("frascoHero");
const heroLuna = document.getElementById("heroLuna");
const heroEstrellas = document.getElementById("heroEstrellas");

// Cielo del inicio: 60 estrellas con posición, tamaño y ritmo al azar
if (heroEstrellas) {
  for (let i = 0; i < 60; i++) {
    const estrella = document.createElement("span");
    const tamano = 1 + Math.random() * 2;
    estrella.className = "estrella";
    estrella.style.left = `${Math.random() * 100}%`;
    estrella.style.top = `${Math.random() * 100}%`;
    estrella.style.width = `${tamano}px`;
    estrella.style.height = `${tamano}px`;
    estrella.style.animationDelay = `-${Math.random() * 6}s`;
    heroEstrellas.appendChild(estrella);
  }
}

// --- FRASCO EN 3D (se gira con el dedo o con el mouse) ---
// Lo dibuja frasco3d.js con la foto real. Se carga cuando la página ya abrió;
// mientras tanto, o si el navegador no puede con 3D, se ve la imagen fija.
const GIRO_MAXIMO = 38; // en grados: la foto solo muestra el frente
const INCLINACION_MAXIMA = 6;
const frasco = {
  modelo: null,
  cargando: true,
  inicio: 0,
  intentos: 0,
  giro: 0,
  inclinacion: 0,
};
const dedo = {
  id: null,
  x: 0,
  y: 0,
  giroInicial: 0,
  giro: 0,
  inclinacion: 0,
  fuerza: 0,
};

// Se acerca al tope poco a poco, sin frenar de golpe
function conTope(valor, tope) {
  return tope * Math.tanh(valor / tope);
}

async function cargarFrasco3D() {
  // Si el cliente activó el ahorro de datos, se queda la imagen
  if (!navigator.connection?.saveData) {
    try {
      frasco.modelo = await montarFrasco3D(
        frascoHero,
        "img/3d/",
        perderFrasco3D,
      );
      frasco.modelo.pintar(0, 0);
      heroEscena.classList.add("en-3d");
    } catch (error) {
      // Sin 3D la página funciona igual, con la imagen fija
    }
  }
  frasco.cargando = false;
  frasco.inicio = performance.now() / 1000;
}

// El navegador puede apagar el 3D para ahorrar memoria: regresa la imagen
// y se intenta cargar otra vez
function perderFrasco3D() {
  frasco.modelo = null;
  heroEscena.classList.remove("en-3d");
  frasco.intentos += 1;
  if (frasco.intentos < 3) setTimeout(cargarFrasco3D, 1500);
}

// El frasco gira solo y sigue al mouse. Cuando lo arrastras te obedece,
// y al soltarlo regresa poco a poco a su vaivén.
function girarFrasco(t, segundos, cursor) {
  const tocando = dedo.id !== null;
  const rapidez = tocando ? 18 : 1.6;
  dedo.fuerza +=
    ((tocando ? 1 : 0) - dedo.fuerza) * (1 - Math.exp(-segundos * rapidez));

  const arranque = Math.min(1, (t - frasco.inicio) / 1.5);
  const giroSolo = Math.sin(t * 0.62) * 21 * arranque + cursor.x * 40;
  const inclinacionSola = Math.sin(t * 0.41) * 1.8 * arranque - cursor.y * 7;

  frasco.giro = conTope(
    giroSolo * (1 - dedo.fuerza) + dedo.giro * dedo.fuerza,
    GIRO_MAXIMO,
  );
  frasco.inclinacion =
    inclinacionSola * (1 - dedo.fuerza) + dedo.inclinacion * dedo.fuerza;
}

if (heroEscena && frascoHero) {
  heroEscena.addEventListener("pointerdown", (evento) => {
    if (!frasco.modelo || dedo.id !== null) return;
    dedo.id = evento.pointerId;
    dedo.x = evento.clientX;
    dedo.y = evento.clientY;
    dedo.giroInicial = frasco.giro;
    dedo.giro = frasco.giro;
    dedo.inclinacion = frasco.inclinacion;
    heroEscena.setPointerCapture(evento.pointerId);
  });

  heroEscena.addEventListener("pointermove", (evento) => {
    if (evento.pointerId !== dedo.id) return;
    const recorrido = evento.clientX - dedo.x;
    dedo.giro = conTope(dedo.giroInicial + recorrido * 0.24, GIRO_MAXIMO);
    dedo.inclinacion = conTope(
      (evento.clientY - dedo.y) * -0.05,
      INCLINACION_MAXIMA,
    );
    // Ya descubrió que gira: la pista no hace falta
    if (Math.abs(recorrido) > 24) heroEscena.classList.add("ya-giro");

    // Con el movimiento reducido solo se mueve mientras lo arrastras
    if (sinAnimacion && frasco.modelo) {
      frasco.giro = dedo.giro;
      frasco.inclinacion = dedo.inclinacion;
      frasco.modelo.pintar(frasco.giro, frasco.inclinacion);
    }
  });

  ["pointerup", "pointercancel", "lostpointercapture"].forEach((nombre) => {
    heroEscena.addEventListener(nombre, (evento) => {
      if (evento.pointerId === dedo.id) dedo.id = null;
    });
  });

  window.addEventListener("load", cargarFrasco3D);
}

if (heroEscena && frascoHero && !sinAnimacion) {
  const piezas = heroEscena.querySelectorAll(".pieza");
  const decoraciones = document.querySelectorAll(".deco");
  let anterior = 0;

  // Posición del cursor de -0.5 a 0.5. "actual" persigue a "destino"
  // poco a poco, y por eso el movimiento se siente suave.
  const destino = { x: 0, y: 0 };
  const actual = { x: 0, y: 0 };

  heroSeccion.addEventListener("pointermove", (evento) => {
    if (evento.pointerType !== "mouse") return;
    const rect = heroSeccion.getBoundingClientRect();
    destino.x = (evento.clientX - rect.left) / rect.width - 0.5;
    destino.y = (evento.clientY - rect.top) / rect.height - 0.5;
  });

  heroSeccion.addEventListener("pointerleave", () => {
    destino.x = 0;
    destino.y = 0;
  });

  // Hacia dónde mira el frasco en este cuadro
  function posturaDelFrasco(t, segundos) {
    if (frasco.modelo) {
      girarFrasco(t, segundos, actual);
      frasco.modelo.pintar(frasco.giro, frasco.inclinacion);
      return `rotate(${6 - frasco.giro * 0.06}deg)`;
    }
    if (frasco.cargando) return "rotate(6deg)";

    // Sin 3D, la imagen se ladea un poco para dar profundidad
    const arranque = Math.min(1, (t - frasco.inicio) / 1.5);
    const girar = Math.sin(t * 0.7) * 7 * arranque;
    return (
      `rotateY(${actual.x * 34 + girar}deg) ` +
      `rotateX(${actual.y * -18}deg) rotate(6deg)`
    );
  }

  function animarEscena(tiempo) {
    const t = tiempo / 1000;
    const segundos = Math.min(0.05, t - anterior);
    anterior = t;
    actual.x += (destino.x - actual.x) * 0.07;
    actual.y += (destino.y - actual.y) * 0.07;

    // El hero solo se anima mientras está en pantalla
    if (window.scrollY < heroSeccion.offsetTop + heroSeccion.offsetHeight) {
      const flotar = Math.sin(t * 1.1) * 10;
      const postura = posturaDelFrasco(t, segundos);
      frascoHero.style.transform = `translate3d(${actual.x * 26}px, ${actual.y * 18 + flotar}px, 0) ${postura}`;

      // La luna está lejos: se mueve al revés que el frasco
      if (heroLuna) {
        const x = actual.x * -34 - frasco.giro * 0.25;
        heroLuna.style.transform = `translate3d(${x}px, ${actual.y * -26}px, 0)`;
      }

      piezas.forEach((pieza, i) => {
        const profundidad = Number(pieza.dataset.profundidad);
        const x =
          actual.x * -profundidad * 1.6 +
          frasco.giro * profundidad * 0.022 +
          Math.cos(t * 0.6 + i * 1.7) * 8;
        const y =
          actual.y * -profundidad * 1.6 +
          Math.sin(t * 0.9 + i * 2.1) * 14 -
          window.scrollY * profundidad * 0.004;
        const giro = i * 55 + Math.sin(t * 0.5 + i) * 25;
        pieza.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${giro}deg)`;
      });
    }

    // Granos y chocolates de fondo: se mueven a otra velocidad que la página
    decoraciones.forEach((deco, i) => {
      const seccion = deco.parentElement.getBoundingClientRect();
      const y = seccion.top * Number(deco.dataset.velocidad);
      deco.style.transform = `translate3d(0, ${y}px, 0) rotate(${i * 70 + y * 0.3}deg)`;
    });

    requestAnimationFrame(animarEscena);
  }

  requestAnimationFrame(animarEscena);
}

// --- INICIO DEL PAGO EN LÍNEA ---
activarPago();
revisarRegresoDePago();
