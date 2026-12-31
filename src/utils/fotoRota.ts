/* Si una foto no carga, en su lugar se ve un dibujo neutro y no el ícono roto
   del navegador. Vale para todas las pantallas. */

const DIBUJO =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><g fill="none" stroke="#8b8d94" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><rect x="140" y="150" width="120" height="100" rx="14"/><circle cx="174" cy="184" r="10"/><path d="m144 234 34-32 24 22 26-30 32 34"/></g></svg>',
  );

window.addEventListener(
  "error",
  (evento) => {
    const foto = evento.target;

    if (!(foto instanceof HTMLImageElement) || foto.src === DIBUJO) return;

    const fallida = foto.src;

    // Primero responde la pantalla: algunas ya prueban con otra imagen.
    window.setTimeout(() => {
      if (foto.src !== fallida) return;

      foto.removeAttribute("srcset");
      foto.src = DIBUJO;
    });
  },
  true,
);
