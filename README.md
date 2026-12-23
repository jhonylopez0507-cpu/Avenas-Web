# 🌙 La Trasnochada — Avenas de una noche

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![Status](https://img.shields.io/badge/status-en%20desarrollo-yellow)

🔗 **[Ver proyecto en vivo](https://jhonylopez0507-cpu.github.io/Avenas-Web/)**

## 📖 Descripción del proyecto

La Trasnochada es el sitio web de un negocio de avenas preparadas la noche anterior, pensado para personas que entrenan. El cliente elige sus sabores o un plan, agrega proteína o creatina y envía su pedido completo por WhatsApp, donde se coordina la entrega en un punto medio entre gimnasios.

![Vista principal](./screenshots/hero.png)
![Menú](./screenshots/menu.png)
![Carrito de compras](./screenshots/carrito.png)

## 🔎 Qué encontrarás aquí

- **Inicio inmersivo:** un frasco que flota frente a la luna y se inclina con el mouse.
- **Menú de 10 sabores** en tres categorías: clásicas, postres y refrescantes.
- **Planes semanal, quincenal y mensual**, con 6 avenas por semana.
- **Precio Eco-Swap** para quien renueva y devuelve sus frascos limpios.
- **Carrito lateral** con extras, cantidades y total.
- **Pedido por WhatsApp** con el detalle ya escrito.

## ⚙️ Características técnicas

- HTML semántico y diseño adaptable a celular, tableta y computadora.
- Animación de profundidad con `requestAnimationFrame` y transformaciones 3D de CSS.
- Aparición de tarjetas al hacer scroll con `IntersectionObserver`.
- Carrito guardado en `localStorage`, para no perderlo al recargar.
- Mensaje de WhatsApp codificado con `encodeURIComponent`.
- Respeta la preferencia del sistema de reducir el movimiento.

## 🧩 Cómo se hizo

1. Se partió de la estructura visual de una plantilla de Figma, adaptada a una marca propia.
2. Se maquetó con Flexbox y Grid, primero la estructura y después los estilos.
3. Se programó el carrito y el mensaje de WhatsApp con JavaScript puro.
4. Se diseñaron el logo, la etiqueta y la escena del inicio.
5. Se probó en computadora y celular, y se publicó en GitHub Pages.

```
Avenas-Web/
├── index.html      # Estructura y contenido
├── style.css       # Estilos y animaciones
├── app.js          # Carrito, WhatsApp y efecto inmersivo
├── favicon.ico     # Ícono de la pestaña
├── favicon.svg     # Ícono en vector
├── img/            # Logo y fotografías
└── screenshots/    # Capturas de este README
```

## 💻 Instalación y uso

```bash
git clone git@github.com:jhonylopez0507-cpu/Avenas-Web.git
cd Avenas-Web
```

Abre `index.html` en el navegador o usa la extensión Live Server de VS Code. No hay dependencias que instalar.

Para recibir los pedidos en otro número, cambia `NUMERO_WHATSAPP` al inicio de `app.js`.

## 🛠 Tecnologías principales

| Tecnología   | Uso                                |
| ------------ | ---------------------------------- |
| HTML5        | Estructura del sitio               |
| CSS3         | Diseño adaptable, 3D y animaciones |
| JavaScript   | Carrito, WhatsApp y movimiento     |
| Figma        | Referencia de la estructura visual |
| Git y GitHub | Control de versiones y publicación |

## ⭐ Por qué es diferente

- **Resuelve una venta real:** el pedido llega ordenado y listo para confirmar.
- **Efecto inmersivo sin librerías:** toda la escena usa CSS y JavaScript puro.
- **Marca propia:** el logo une la luna, un tazón y granos de avena.
- **Reutiliza envases:** el precio Eco-Swap premia devolver los frascos.

## 🙏 Créditos

Estructura visual inspirada en la plantilla **["Cafe Website"](https://www.figma.com/community/file/1506324037809688269)** de _Azizi Design_, disponible en Figma Community bajo licencia CC BY 4.0.

---

Desarrollado por **Jonathan Lopez** · Proyecto de uso comercial propio.
