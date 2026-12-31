/* Modo claro u oscuro. index.html aplica lo guardado antes de pintar la
   página; acá se lee, se cambia y se avisa a los botones. */

export type Tema = "claro" | "oscuro";

const CLAVE = "tuvendedor-tema";
const EVENTO = "tuvendedor:tema";

const aplicar = (tema: Tema) => {
  if (tema === "oscuro") {
    document.documentElement.dataset.tema = "oscuro";
  } else {
    delete document.documentElement.dataset.tema;
  }
};

let actual: Tema =
  document.documentElement.dataset.tema === "oscuro" ? "oscuro" : "claro";

export const leerTema = (): Tema => actual;

export const cambiarTema = (tema: Tema) => {
  actual = tema;
  aplicar(tema);

  try {
    localStorage.setItem(CLAVE, tema);
  } catch {
    // Sin almacenamiento disponible: vale solo para esta visita.
  }

  window.dispatchEvent(new Event(EVENTO));
};

export const escucharTema = (avisar: () => void) => {
  window.addEventListener(EVENTO, avisar);

  return () => window.removeEventListener(EVENTO, avisar);
};

/* Lo impreso sale siempre en claro. */
window.addEventListener("beforeprint", () => aplicar("claro"));
window.addEventListener("afterprint", () => aplicar(actual));

/* Otra pestaña cambió el modo. */
window.addEventListener("storage", (evento) => {
  if (evento.key !== CLAVE) return;

  actual = evento.newValue === "oscuro" ? "oscuro" : "claro";
  aplicar(actual);
  window.dispatchEvent(new Event(EVENTO));
});
