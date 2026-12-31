# 🌙 La Trasnochada — Avenas de una noche

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![Status](https://img.shields.io/badge/status-en%20desarrollo-yellow)

🔗 **[Ver proyecto en vivo](https://la-trasnochada.jhony-lopez0507.workers.dev/)**

## 📖 Descripción del proyecto

La Trasnochada es el sitio web de un negocio de avenas preparadas la noche anterior, pensado para personas que entrenan. El cliente elige sus sabores, un Pack Prueba o un plan, agrega proteína o creatina, escoge dónde y a qué hora recogerla, y paga en línea con Mercado Pago o envía su pedido por WhatsApp. Las entregas son en Los Reyes La Paz, Estado de México, al salir de entrenar.

![Vista principal](./screenshots/hero.png)
![Menú](./screenshots/menu.png)
![Carrito de compras](./screenshots/carrito.png)

## 🔎 Qué encontrarás aquí

- **Inicio inmersivo:** un frasco en 3D hecho con la foto real, que flota frente a la luna y se gira con el dedo o con el mouse.
- **Menú de 10 sabores** en tres categorías: clásicas, postres y refrescantes.
- **Pack Prueba:** tres sabores a elegir para la primera compra, uno por persona.
- **Planes semanal, quincenal y mensual**, con 6 avenas por semana en dos entregas y el precio por avena a la vista.
- **Precio Eco-Swap** para quien renueva y devuelve sus frascos limpios.
- **Puntos y horarios de entrega** en Los Reyes La Paz. El carrito calcula solo el día en que se entrega cada pedido.
- **Carrito lateral** con extras, cantidades, punto y hora de entrega, y total.
- **Pago en línea con Mercado Pago**, con el total exacto del carrito.
- **Pedido por WhatsApp** con el detalle ya escrito.
- **Avisos claros antes de pagar:** alérgenos de cada sabor, cancelaciones y reembolsos, y aviso de privacidad.

## ⚙️ Características técnicas

- HTML semántico y diseño adaptable a celular, tableta y computadora.
- Frasco en 3D con WebGL2 y sin librerías: la foto se proyecta sobre la forma del frasco, y cada chocolate y cada grano es una pieza con su propia profundidad.
- Si el navegador no puede con 3D, o el cliente activó el ahorro de datos, se queda la imagen fija.
- Escena de profundidad con `requestAnimationFrame`: solo se dibuja mientras está en pantalla.
- Aparición de tarjetas al hacer scroll con `IntersectionObserver`.
- Carrito guardado en `localStorage`, para no perderlo al recargar.
- Mensaje de WhatsApp codificado con `encodeURIComponent`.
- Función en el servidor (`functions/api/pago.js`) que vuelve a calcular el total con sus propios precios. Alterarlos en el navegador no cambia lo que se cobra.
- El servidor también revisa el punto de entrega, la hora y el límite del Pack Prueba. Si no se puede entregar, no se cobra.
- La llave de Mercado Pago se guarda como secreto en Cloudflare, nunca en el código.
- Datos estructurados (JSON-LD) con la zona y los horarios de entrega, e imagen propia al compartir el enlace.
- Si el pago en línea no está activo, el botón se oculta y la tienda sigue vendiendo por WhatsApp.
- Respeta la preferencia del sistema de reducir el movimiento.

## 🧩 Cómo se hizo

1. Se partió de la estructura visual de una plantilla de Figma, adaptada a una marca propia.
2. Se maquetó con Flexbox y Grid, primero la estructura y después los estilos.
3. Se programó el carrito y el mensaje de WhatsApp con JavaScript puro.
4. Se diseñaron el logo, la etiqueta y la escena del inicio.
5. Se conectó el carrito con Mercado Pago por medio de una función en Cloudflare.
6. Se convirtió la foto del frasco en un modelo 3D que se puede girar.
7. Se redactaron los avisos de alérgenos, cancelaciones y privacidad.
8. Se probó en computadora y celular, y se preparó para publicarse en Cloudflare.
9. Se revisó el plan de negocio y se agregaron los puntos de entrega, el Pack Prueba y el precio por avena.

```
Avenas-Web/
├── index.html      # Estructura y contenido
├── avisos.html     # Alérgenos, cancelaciones y privacidad
├── style.css       # Estilos y animaciones
├── app.js          # Carrito, WhatsApp, pago y efecto inmersivo
├── frasco3d.js     # Dibuja el frasco en 3D
├── functions/      # Pago con Mercado Pago (corre en Cloudflare)
├── servidor.js     # Entrada del servidor en Cloudflare
├── wrangler.jsonc  # Configuración de Cloudflare
├── .assetsignore   # Lo que no se publica en la página
├── favicon.ico     # Ícono de la pestaña
├── favicon.svg     # Ícono en vector
├── img/            # Logo, fotografías, paisaje y piezas del frasco (img/3d)
└── screenshots/    # Capturas de este README
```

## 💻 Instalación y uso

```bash
git clone git@github.com:jhonylopez0507-cpu/Avenas-Web.git
cd Avenas-Web
```

Usa la extensión Live Server de VS Code. No hay dependencias que instalar. Si abres `index.html` directo desde la carpeta, verás la imagen fija en lugar del frasco en 3D. El botón de pago solo aparece en Cloudflare, con la llave configurada.

**Cambiar el número de WhatsApp:** edita `NUMERO_WHATSAPP` en `app.js`, `WHATSAPP` en `functions/api/pago.js` y el enlace del pie de página en `index.html`.

**Cambiar un precio o agregar un sabor:** hazlo en `index.html` (lo que ve el cliente) y en `functions/api/pago.js` (lo que se cobra). Si no coinciden, el pago se detiene y no se cobra nada.

**Cambiar puntos u horarios:** hazlo en `index.html` (sección _Entregas_, listas del carrito y pie de página) y en `functions/api/pago.js`.

**Cerrar un día (festivo o descanso):** agrega la fecha a `SIN_ENTREGA`, al inicio de `app.js`, con el formato año-mes-día. La página pasa los pedidos al siguiente día disponible.

**Cambiar una receta o una regla:** actualiza `avisos.html`, también la fecha del final. Si cambia un ingrediente, revisa la tabla de alérgenos.

**Publicar en Cloudflare**

1. En Cloudflare, entra a _Workers y Pages_ → _Crear aplicación_ → _Desde repositorio Git_ y conecta GitHub.
2. Selecciona este repositorio y ponle el nombre `la-trasnochada`, el mismo que está en `wrangler.jsonc`.
3. Publica. Desde ahí, cada `git push` actualiza la página.

**Activar el pago en línea**

1. En Mercado Pago Developers, crea una aplicación y copia su _Access Token_ de producción.
2. En Cloudflare, abre el proyecto y entra a _Settings_ → _Variables and Secrets_ → _Add_. Elige el tipo _Secret_, escribe el nombre `MP_ACCESS_TOKEN`, pega la llave y presiona _Deploy_.
3. El botón "Pagar con Mercado Pago" aparece solo en el carrito.

**Importante:** antes de preparar un pedido, confirma el pago en tu cuenta de Mercado Pago. El mensaje de WhatsApp lo escribe el cliente y no es un comprobante.

## 🛠 Tecnologías principales

| Tecnología   | Uso                                  |
| ------------ | ------------------------------------ |
| HTML5        | Estructura del sitio                 |
| CSS3         | Diseño adaptable y animaciones       |
| WebGL2       | Frasco en 3D                         |
| JavaScript   | Carrito, WhatsApp, pago y movimiento |
| Mercado Pago | Cobro en línea (Checkout Pro)        |
| Cloudflare   | Publicación y servidor de pago       |
| Figma        | Referencia de la estructura visual   |
| Git y GitHub | Control de versiones                 |

## ⭐ Por qué es diferente

- **Resuelve una venta real:** el cliente paga en línea y el pedido llega ordenado, listo para entregar.
- **3D sin librerías:** el frasco y toda la escena usan WebGL, CSS y JavaScript puro.
- **Marca propia:** el logo une la luna, un tazón y granos de avena.
- **Reutiliza envases:** el precio Eco-Swap premia devolver los frascos.

## 🙏 Créditos

Estructura visual inspirada en la plantilla **["Cafe Website"](https://www.figma.com/community/file/1506324037809688269)** de _Azizi Design_, disponible en Figma Community bajo licencia CC BY 4.0.

---

Desarrollado por **Jonathan Lopez** · Proyecto de uso comercial propio.
