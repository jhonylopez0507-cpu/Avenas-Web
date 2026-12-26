/* Frasco en 3D con la foto real (WebGL2, sin librerías)

   1. El frasco es un perfil que da la vuelta sobre su eje, como en un torno.
      La foto se proyecta encima y la etiqueta se dibuja aparte, para que
      salga nítida.
   2. Arriba, cada chocolate y cada grano es una pieza con su profundidad.
   3. La foto solo muestra el frente. Los costados se completan con partes de
      la misma foto, y por eso el giro tiene un tope (está en app.js).

   Las medidas están en puntos de la foto original: 1093 de ancho y 1808 de
   alto. La forma del frasco y de cada pieza está en img/3d/forma.json. */
(function () {
  const FOTO = { ancho: 1093, alto: 1808 };
  const CENTRO = 548; // eje del frasco
  const ARO = 186; // altura del borde de vidrio
  const PIVOTE = 904; // altura sobre la que se inclina
  const RADIO_ARO = 489;
  const ALTO_TAPA = 350; // parte de arriba de la foto que usan las piezas

  // La cámara de la foto mira el frasco desde arriba, a unos 18 grados
  const SENO = 0.31;
  const COSENO = Math.sqrt(1 - SENO * SENO);

  // El lienzo sobresale un poco de la foto, para que nada se corte al girar
  const VISTA = { x: -40, y: -90, ancho: 1176, alto: 1940 };

  // Etiqueta: altura donde empieza y termina, y la mitad de su ancho en grados
  const ETIQUETA = { arriba: 768, abajo: 1404, media: 87 };

  const PUNTO = 5; // datos por punto: x, profundidad, altura y textura (u, v)
  const radianes = (grados) => (grados * Math.PI) / 180;
  const decimal = (numero) => numero.toFixed(3);

  // ===== PROGRAMAS DE LA TARJETA GRÁFICA (GLSL) =====

  // Coloca cada punto en la pantalla según el giro y la inclinación
  const VERTICES = `#version 300 es
  in vec3 a_punto;
  in vec2 a_textura;
  uniform vec2 u_giro;
  uniform vec2 u_inclinacion;
  uniform vec4 u_vista;
  out vec2 v_textura;
  out vec2 v_lado;
  out float v_altura;

  void main() {
    float x = a_punto.x * u_giro.x + a_punto.y * u_giro.y;
    float z = -a_punto.x * u_giro.y + a_punto.y * u_giro.x;
    float sobrePivote = ${decimal(PIVOTE)} - a_punto.z;
    float y = ${decimal(PIVOTE)} + z * u_inclinacion.x
      - sobrePivote * u_inclinacion.y;

    gl_Position = vec4(
      (x + ${decimal(CENTRO)} - u_vista.x) / u_vista.z * 2.0 - 1.0,
      1.0 - (y - u_vista.y) / u_vista.w * 2.0,
      -(z * 0.95 + sobrePivote * 0.326) / 2000.0,
      1.0
    );
    v_textura = a_textura;
    v_lado = vec2(x, length(a_punto.xy));
    v_altura = a_punto.z;
  }`;

  // Piezas, salsa del borde y aro: la foto tal cual, con transparencia
  const COLOR_FOTO = `#version 300 es
  precision highp float;
  in vec2 v_textura;
  uniform sampler2D u_foto;
  out vec4 color;

  void main() {
    color = texture(u_foto, v_textura);
    if (color.a < 0.01) discard;
  }`;

  // Interior del frasco: salsa de chocolate que se ve entre las piezas
  const COLOR_INTERIOR = `#version 300 es
  precision highp float;
  in vec2 v_textura;
  in vec2 v_lado;
  out vec4 color;

  void main() {
    float r = v_textura.x;
    float alfa = 1.0 - smoothstep(0.955, 0.995, r);
    vec3 salsa = mix(
      vec3(0.10, 0.050, 0.032),
      vec3(0.23, 0.105, 0.058),
      smoothstep(0.45, 1.0, r)
    );
    float reflejo = smoothstep(0.80, 0.93, r) * (1.0 - smoothstep(0.93, 0.99, r));
    salsa += vec3(0.10, 0.07, 0.05) * reflejo
      * smoothstep(-300.0, 420.0, v_lado.x);
    color = vec4(salsa * alfa, alfa);
  }`;

  // Pared del frasco y etiqueta. La luz se queda fija mientras el frasco gira
  const COLOR_PARED = `#version 300 es
  precision highp float;
  in vec2 v_textura;
  in vec2 v_lado;
  in float v_altura;
  uniform sampler2D u_pared;
  uniform sampler2D u_etiqueta;
  uniform float u_grados;
  uniform float u_pixel;
  uniform float u_luz[37];
  out vec4 color;

  // Brillo de la foto de lado a lado, medido cada 5 grados
  float luz(float grados) {
    float f = clamp((grados + 90.0) / 5.0, 0.0, 35.99);
    int i = int(f);
    return mix(u_luz[i], u_luz[i + 1], fract(f));
  }

  vec3 foto(float grados) {
    return texture(u_pared, vec2(grados / 180.0 + 0.5, v_textura.y)).rgb;
  }

  // Un trozo de la foto, con la luz del lugar donde se ve ahora
  vec3 fotoConLuz(float grados, float vista) {
    float cambio = luz(vista) / luz(grados);
    return foto(grados)
      * (cambio < 1.0 ? max(cambio, 0.42) : min(pow(cambio, 0.72), 1.42));
  }

  void main() {
    // Ángulo que se ve en este punto y ángulo que le toca en el frasco
    float vista = mod(v_textura.x + u_grados + 180.0, 360.0) - 180.0;
    float exacto = degrees(asin(clamp(v_lado.x / v_lado.y, -1.0, 1.0)));
    vista = mix(exacto, vista, smoothstep(66.0, 80.0, abs(vista)));
    float propio = vista - u_grados;
    float enFoto = clamp(vista, -85.0, 85.0);

    // Hasta dónde alcanza la foto de cada lado. Más allá se usa el lado
    // contrario, con un fundido para que no se note la unión
    float cuerpo = smoothstep(285.0, 335.0, v_altura);
    float izquierda = mix(-85.0, -54.0, cuerpo);
    float derecha = mix(80.0, 70.0, cuerpo);
    float ancho = derecha - izquierda;
    bool pasaDerecha = propio > derecha;
    float fundido = pasaDerecha
      ? smoothstep(derecha, derecha + 18.0, propio)
      : 1.0 - smoothstep(izquierda - 18.0, izquierda, propio);
    float otro = pasaDerecha ? propio - ancho : propio + ancho;

    vec3 pared = fotoConLuz(clamp(propio, -85.0, 85.0), enFoto);
    if (fundido > 0.0) {
      pared = mix(pared, fotoConLuz(clamp(otro, -85.0, 85.0), enFoto), fundido);
    }

    // El reflejo del vidrio en las orillas no gira con el frasco
    float orilla = cuerpo * max(
      1.0 - smoothstep(-70.0, -52.0, vista),
      smoothstep(68.0, 82.0, vista)
    );
    pared = mix(pared, foto(enFoto), orilla);

    // Etiqueta: dx y dy miden qué tan adentro está el punto
    float t = radians(vista);
    float dx = (${decimal(ETIQUETA.media)} - abs(propio)) * 9.25;
    float dy = min(
      v_altura - ${decimal(ETIQUETA.arriba)},
      ${decimal(ETIQUETA.abajo)} - v_altura
    );
    float papel = smoothstep(
      -u_pixel * 0.6,
      u_pixel * 0.6,
      min(dx * max(cos(t), 0.04), dy)
    );
    float fuera = length(vec2(max(-dx, 0.0), max(-dy, 0.0)));
    pared *= 1.0 - 0.42 * exp(-fuera / 12.0) * (1.0 - papel);

    vec3 etiqueta = texture(u_etiqueta, vec2(
      propio / ${decimal(ETIQUETA.media * 2)} + 0.5,
      (v_altura - ${decimal(ETIQUETA.arriba)})
        / ${decimal(ETIQUETA.abajo - ETIQUETA.arriba)}
    )).rgb;
    float sombra = (0.50 + 0.52 * max(cos(t - 0.419), 0.0))
      * (1.0 - 0.42 * clamp((abs(t) - 1.0) / 0.4, 0.0, 1.0));
    float brilloDerecho = (t - 0.72) / 0.10;
    float brilloIzquierdo = (t + 0.95) / 0.07;
    etiqueta = etiqueta * sombra * vec3(1.02, 0.98, 0.93)
      + exp(-brilloDerecho * brilloDerecho) * 0.118
      + exp(-brilloIzquierdo * brilloIzquierdo) * 0.055;

    color = vec4(mix(pared, etiqueta, papel), 1.0);
  }`;

  function crearPrograma(gl, codigoColor) {
    const programa = gl.createProgram();
    const partes = [
      [gl.VERTEX_SHADER, VERTICES],
      [gl.FRAGMENT_SHADER, codigoColor],
    ];
    partes.forEach(([tipo, codigo]) => {
      const parte = gl.createShader(tipo);
      gl.shaderSource(parte, codigo);
      gl.compileShader(parte);
      gl.attachShader(programa, parte);
    });
    gl.bindAttribLocation(programa, 0, "a_punto");
    gl.bindAttribLocation(programa, 1, "a_textura");
    gl.linkProgram(programa);
    if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) {
      throw new Error("La tarjeta gráfica no pudo preparar el frasco");
    }
    const lugares = {};
    const lugar = (nombre) =>
      (lugares[nombre] ??= gl.getUniformLocation(programa, nombre));
    return { programa, lugar };
  }

  // ===== FORMAS =====

  function crearMalla(gl, puntos, triangulos) {
    const arreglo = gl.createVertexArray();
    const bytes = PUNTO * 4;
    gl.bindVertexArray(arreglo);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(puntos), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, bytes, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, bytes, 12);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(
      gl.ELEMENT_ARRAY_BUFFER,
      new Uint32Array(triangulos),
      gl.STATIC_DRAW,
    );
    gl.bindVertexArray(null);
    return { arreglo, total: triangulos.length };
  }

  // Une una cuadrícula de puntos con dos triángulos por cuadro
  function unirCuadricula(columnas, filas) {
    const triangulos = [];
    for (let fila = 0; fila < filas - 1; fila++) {
      for (let columna = 0; columna < columnas - 1; columna++) {
        const a = fila * columnas + columna;
        const c = a + columnas;
        triangulos.push(a, c, a + 1, a + 1, c, c + 1);
      }
    }
    return triangulos;
  }

  function mallaPared(gl, forma) {
    const puntos = [];
    const vueltas = 180;
    forma.alturas.forEach((altura, fila) => {
      for (let i = 0; i <= vueltas; i++) {
        const grados = (i / vueltas) * 360 - 180;
        const t = radianes(grados);
        // La salsa que escurre del lado izquierdo hace un pequeño bulto
        const lejos = (t + Math.PI / 2) / 0.349;
        const radio =
          forma.radios[fila] + forma.bulto[fila] * Math.exp(-lejos * lejos);
        puntos.push(
          radio * Math.sin(t),
          radio * Math.cos(t),
          altura,
          grados,
          forma.avance[fila],
        );
      }
    });
    return crearMalla(
      gl,
      puntos,
      unirCuadricula(vueltas + 1, forma.alturas.length),
    );
  }

  // Punto de la parte de arriba de la foto, con su lugar en la textura
  const puntoDeTapa = (x, y, z, altura) => [
    x - CENTRO,
    z,
    altura,
    (x + 0.5) / FOTO.ancho,
    (y + 0.5) / ALTO_TAPA,
  ];

  // Salsa pegada al borde: es plana y está a la altura del aro
  function mallaSalsa(gl) {
    const columnas = 90;
    const filas = 40;
    const puntos = [];
    for (let j = 0; j < filas; j++) {
      for (let i = 0; i < columnas; i++) {
        const x = 24 + (i / (columnas - 1)) * 1040;
        const y = 4 + (j / (filas - 1)) * 336;
        puntos.push(...puntoDeTapa(x, y, (y - ARO) / SENO, ARO));
      }
    }
    const dentro = (i) =>
      Math.hypot(puntos[i * PUNTO], puntos[i * PUNTO + 1]) < RADIO_ARO + 3;
    const todos = unirCuadricula(columnas, filas);
    const triangulos = [];
    for (let k = 0; k < todos.length; k += 3) {
      const triangulo = todos.slice(k, k + 3);
      if (triangulo.some(dentro)) triangulos.push(...triangulo);
    }
    return crearMalla(gl, puntos, triangulos);
  }

  // Aro de vidrio de atrás: es redondo, así que se ve igual aunque gire
  function mallaAro(gl) {
    const columnas = 60;
    const filas = 4;
    const puntos = [];
    for (let j = 0; j < filas; j++) {
      for (let i = 0; i < columnas; i++) {
        const x = 60 + (i / (columnas - 1)) * 980;
        const y = 10 + (j / (filas - 1)) * 336;
        const lado = RADIO_ARO ** 2 - (x - CENTRO) ** 2;
        const z = -Math.sqrt(Math.max(0, lado));
        puntos.push(...puntoDeTapa(x, y, z, y - z * SENO));
      }
    }
    return crearMalla(gl, puntos, unirCuadricula(columnas, filas));
  }

  function mallaInterior(gl) {
    const lados = 72;
    const radio = 430;
    const altura = ARO + 70;
    const puntos = [0, 0, altura, 0, 0];
    const triangulos = [];
    for (let i = 0; i < lados; i++) {
      const t = (i / lados) * Math.PI * 2;
      puntos.push(radio * Math.sin(t), radio * Math.cos(t), altura, 1, 0);
      triangulos.push(0, 1 + i, 1 + ((i + 1) % lados));
    }
    return crearMalla(gl, puntos, triangulos);
  }

  function mallaPieza(gl, { columnas, filas, puntos }) {
    const malla = crearMalla(gl, puntos, unirCuadricula(columnas, filas));
    const total = columnas * filas;
    // El centro sirve para saber qué pieza está adelante de cuál
    malla.x = 0;
    malla.z = 0;
    for (let i = 0; i < total; i++) {
      malla.x += puntos[i * PUNTO] / total;
      malla.z += puntos[i * PUNTO + 1] / total;
    }
    return malla;
  }

  // ===== IMÁGENES =====

  function cargarImagen(ruta) {
    return new Promise((lista, fallo) => {
      const imagen = new Image();
      imagen.onload = () => lista(imagen);
      imagen.onerror = () => fallo(new Error(`No cargó ${ruta}`));
      imagen.src = ruta;
    });
  }

  function crearTextura(gl, imagen, conTransparencia) {
    const textura = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, textura);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, conTransparencia);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imagen);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      gl.LINEAR_MIPMAP_LINEAR,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    // Mantiene nítido lo que se ve de lado
    const nitidez = gl.getExtension("EXT_texture_filter_anisotropic");
    if (nitidez) {
      gl.texParameterf(
        gl.TEXTURE_2D,
        nitidez.TEXTURE_MAX_ANISOTROPY_EXT,
        Math.min(
          8,
          gl.getParameter(nitidez.MAX_TEXTURE_MAX_ANISOTROPY_EXT) || 1,
        ),
      );
    }
    return textura;
  }

  // ===== MONTAJE =====

  /* Pone el frasco 3D dentro de "caja", que mide lo mismo que la imagen fija.
     "carpeta" es donde están sus archivos y "alPerder" se llama si el
     navegador apaga el 3D (por ejemplo, para ahorrar memoria).
     Falla si el navegador no puede con WebGL2: queda la imagen de siempre. */
  window.montarFrasco3D = async function (caja, carpeta, alPerder) {
    const lienzo = document.createElement("canvas");
    const gl = lienzo.getContext("webgl2", { alpha: true, antialias: true });
    if (!gl) throw new Error("Este navegador no tiene WebGL2");

    const [forma, pared, etiqueta, salsa, aro, piezas] = await Promise.all([
      fetch(`${carpeta}forma.json`).then((respuesta) => respuesta.json()),
      cargarImagen(`${carpeta}pared.webp`),
      cargarImagen(`${carpeta}etiqueta.webp`),
      cargarImagen(`${carpeta}salsa.webp`),
      cargarImagen(`${carpeta}aro.webp`),
      cargarImagen(`${carpeta}piezas.webp`),
    ]);

    const programas = {
      foto: crearPrograma(gl, COLOR_FOTO),
      interior: crearPrograma(gl, COLOR_INTERIOR),
      pared: crearPrograma(gl, COLOR_PARED),
    };
    const mallas = {
      pared: mallaPared(gl, forma),
      salsa: mallaSalsa(gl),
      aro: mallaAro(gl),
      interior: mallaInterior(gl),
      piezas: forma.piezas.map((pieza) => mallaPieza(gl, pieza)),
    };
    const texturas = {
      pared: crearTextura(gl, pared, false),
      etiqueta: crearTextura(gl, etiqueta, false),
      salsa: crearTextura(gl, salsa, true),
      aro: crearTextura(gl, aro, true),
      piezas: crearTextura(gl, piezas, true),
    };

    lienzo.className = "frasco-3d";
    lienzo.setAttribute("aria-hidden", "true");
    lienzo.style.left = `${(VISTA.x / FOTO.ancho) * 100}%`;
    lienzo.style.top = `${(VISTA.y / FOTO.alto) * 100}%`;
    lienzo.style.width = `${(VISTA.ancho / FOTO.ancho) * 100}%`;
    lienzo.style.height = `${(VISTA.alto / FOTO.alto) * 100}%`;
    lienzo.addEventListener("webglcontextlost", (evento) => {
      evento.preventDefault();
      lienzo.remove();
      alPerder();
    });
    caja.appendChild(lienzo);

    // El lienzo usa los pixeles reales de la pantalla, hasta 3 por punto
    function ajustarTamano() {
      const nitidez = Math.min(window.devicePixelRatio || 1, 3);
      const ancho = Math.round(lienzo.clientWidth * nitidez);
      const alto = Math.round(lienzo.clientHeight * nitidez);
      if (lienzo.width !== ancho || lienzo.height !== alto) {
        lienzo.width = ancho;
        lienzo.height = alto;
      }
    }

    function usar({ programa, lugar }, giro, inclinacion) {
      const camara = Math.asin(SENO) + radianes(inclinacion);
      const t = radianes(giro);
      gl.useProgram(programa);
      gl.uniform2f(lugar("u_giro"), Math.cos(t), Math.sin(t));
      gl.uniform2f(
        lugar("u_inclinacion"),
        Math.sin(camara),
        Math.cos(camara) / COSENO,
      );
      gl.uniform4f(lugar("u_vista"), VISTA.x, VISTA.y, VISTA.ancho, VISTA.alto);
    }

    function ponerTextura(numero, textura, lugar) {
      gl.activeTexture(gl.TEXTURE0 + numero);
      gl.bindTexture(gl.TEXTURE_2D, textura);
      gl.uniform1i(lugar, numero);
    }

    function dibujar(malla) {
      gl.bindVertexArray(malla.arreglo);
      gl.drawElements(gl.TRIANGLES, malla.total, gl.UNSIGNED_INT, 0);
    }

    // Dibuja el frasco girado e inclinado los grados que se le pidan
    function pintar(giro, inclinacion) {
      ajustarTamano();
      if (!lienzo.width || gl.isContextLost()) return;

      gl.viewport(0, 0, lienzo.width, lienzo.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.CULL_FACE);

      // 1. El aro de atrás y el interior no giran, porque son redondos
      const { foto, interior } = programas;
      usar(foto, 0, inclinacion);
      ponerTextura(0, texturas.aro, foto.lugar("u_foto"));
      dibujar(mallas.aro);
      usar(interior, 0, inclinacion);
      dibujar(mallas.interior);

      // 2. Salsa del borde y piezas, de la más lejana a la más cercana
      usar(foto, giro, inclinacion);
      ponerTextura(0, texturas.salsa, foto.lugar("u_foto"));
      dibujar(mallas.salsa);
      ponerTextura(0, texturas.piezas, foto.lugar("u_foto"));
      const t = radianes(giro);
      const cercania = ({ x, z }) => z * Math.cos(t) - x * Math.sin(t);
      [...mallas.piezas]
        .sort((a, b) => cercania(a) - cercania(b))
        .forEach(dibujar);

      // 3. Pared de enfrente con la etiqueta
      const muro = programas.pared;
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);
      usar(muro, giro, inclinacion);
      ponerTextura(0, texturas.pared, muro.lugar("u_pared"));
      ponerTextura(1, texturas.etiqueta, muro.lugar("u_etiqueta"));
      gl.uniform1f(muro.lugar("u_grados"), giro);
      gl.uniform1f(muro.lugar("u_pixel"), VISTA.ancho / lienzo.width);
      gl.uniform1fv(muro.lugar("u_luz"), forma.luz);
      dibujar(mallas.pared);
    }

    return { pintar };
  };
})();
