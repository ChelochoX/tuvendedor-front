/**
 * Base de los desplegables propios (listas y calendario).
 *
 * En computadora se abren pegados al campo; en celular, como una hoja que
 * sube desde abajo. Van en la capa superior del navegador, así que nunca
 * quedan tapados ni recortados por una ventana.
 */
export interface Capa {
  panel: HTMLDivElement;
  cuerpo: HTMLDivElement;
  cerrar: () => void;
  ubicar: () => void;
}

interface OpcionesCapa {
  ancla: HTMLElement;
  titulo: string;
  clase: string;
  anchoMinimo?: number;
  alCerrar?: () => void;
}

let abierta: Capa | null = null;

export const esPantallaTactil = () =>
  window.matchMedia("(max-width: 640px), (pointer: coarse)").matches;

export const crear = <K extends keyof HTMLElementTagNameMap>(
  etiqueta: K,
  clase = "",
  texto = "",
) => {
  const elemento = document.createElement(etiqueta);
  if (clase) elemento.className = clase;
  if (texto) elemento.textContent = texto;
  if (elemento instanceof HTMLButtonElement) elemento.type = "button";
  return elemento;
};

/** Nombre del campo, para el encabezado de la hoja y los lectores de pantalla. */
export const tituloDe = (ancla: HTMLElement, porDefecto: string) => {
  const propio = ancla.getAttribute("aria-label");
  if (propio) return propio;

  const etiqueta =
    ancla.closest("label") ||
    (ancla.id &&
      document.querySelector<HTMLElement>(
        `label[for="${CSS.escape(ancla.id)}"]`,
      )) ||
    (/^(LABEL|SPAN|DIV)$/.test(ancla.previousElementSibling?.tagName || "") &&
      (ancla.previousElementSibling as HTMLElement));

  if (!etiqueta) return porDefecto;

  const copia = etiqueta.cloneNode(true) as HTMLElement;
  copia
    .querySelectorAll("button, input, textarea, select, small, p, svg")
    .forEach((hijo) => hijo.remove());

  return copia.textContent?.replace(/\s+/g, " ").trim() || porDefecto;
};

export const cerrarCapa = () => abierta?.cerrar();

export const abrirCapa = ({
  ancla,
  titulo,
  clase,
  anchoMinimo = 0,
  alCerrar,
}: OpcionesCapa): Capa => {
  cerrarCapa();

  const hoja = esPantallaTactil();
  const fondo = crear("div", `tvp-capa ${hoja ? "tvp-hoja" : "tvp-flotante"}`);
  const panel = crear("div", `tvp-panel ${clase}`);
  const cuerpo = crear("div", "tvp-cuerpo");

  if (hoja) {
    const cabeza = crear("div", "tvp-cabeza");
    const cerrarBoton = crear("button", "tvp-cerrar");
    cerrarBoton.setAttribute("aria-label", "Cerrar");
    cerrarBoton.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    cerrarBoton.onclick = () => cerrar();
    cabeza.append(crear("strong", "", titulo), cerrarBoton);
    panel.append(cabeza);
  }

  panel.append(cuerpo);
  fondo.append(panel);

  const ubicar = () => {
    if (hoja) {
      // Con el teclado del teléfono abierto, la hoja sube y no queda tapada.
      const vista = window.visualViewport;
      if (vista) {
        fondo.style.top = `${vista.offsetTop}px`;
        fondo.style.height = `${vista.height}px`;
      }
      return;
    }

    const campo = ancla.getBoundingClientRect();
    const margen = 8;
    const ancho = Math.min(
      Math.max(campo.width, anchoMinimo),
      window.innerWidth - margen * 2,
    );
    panel.style.width = `${ancho}px`;
    panel.style.left = `${Math.max(
      margen,
      Math.min(campo.left, window.innerWidth - ancho - margen),
    )}px`;

    const abajo = window.innerHeight - campo.bottom - margen * 2;
    const arriba = campo.top - margen * 2;
    panel.style.maxHeight = "none";
    const alto = Math.min(panel.scrollHeight + 2, 420);
    const haciaArriba = abajo < alto && arriba > abajo;
    const disponible = haciaArriba ? arriba : abajo;

    if (disponible >= Math.min(alto, 200)) {
      const usado = Math.min(alto, disponible);
      panel.style.maxHeight = `${usado}px`;
      panel.style.top = `${
        haciaArriba ? campo.top - usado - 6 : campo.bottom + 6
      }px`;
    } else {
      const usado = Math.min(alto, window.innerHeight - margen * 2);
      panel.style.maxHeight = `${usado}px`;
      panel.style.top = `${Math.max(
        margen,
        Math.min(campo.top, window.innerHeight - usado - margen),
      )}px`;
    }
  };

  let cerrada = false;
  // Botón "atrás" del teléfono: cierra la hoja, no sale de la página.
  const Vigia = (window as any).CloseWatcher;
  const vigia = hoja && Vigia ? new Vigia() : null;

  const cerrar = () => {
    if (cerrada) return;
    cerrada = true;
    abierta = null;
    window.removeEventListener("resize", alRedimensionar);
    window.visualViewport?.removeEventListener("resize", ubicar);
    window.visualViewport?.removeEventListener("scroll", ubicar);
    vigia?.destroy();
    const teniaFoco = fondo.contains(document.activeElement);
    fondo.remove();
    if (teniaFoco && ancla.isConnected) ancla.focus({ preventScroll: true });
    alCerrar?.();
  };

  const alRedimensionar = () => (hoja ? ubicar() : cerrar());

  if (vigia) vigia.onclose = cerrar;

  fondo.addEventListener("click", (evento) => {
    if (evento.target === fondo) cerrar();
  });
  if (!hoja)
    fondo.addEventListener(
      "wheel",
      (evento) => {
        if (evento.target === fondo) cerrar();
      },
      { passive: true },
    );
  fondo.addEventListener("keydown", (evento) => {
    if (evento.key !== "Escape" && evento.key !== "Tab") return;
    evento.preventDefault();
    if (evento.key === "Escape") cerrar();
    else {
      const enfocables = [
        ...panel.querySelectorAll<HTMLElement>(
          'button:not(:disabled):not([tabindex="-1"]), input, [tabindex="0"]',
        ),
      ];
      const actual = enfocables.indexOf(document.activeElement as HTMLElement);
      const paso = evento.shiftKey ? -1 : 1;
      enfocables[
        (actual + paso + enfocables.length) % enfocables.length
      ]?.focus();
    }
  });

  // Lo que pasa acá adentro no lo ve la ventana de atrás.
  [
    "keydown",
    "mousedown",
    "mouseup",
    "touchstart",
    "touchend",
    "pointerdown",
    "click",
  ].forEach((tipo) =>
    fondo.addEventListener(tipo, (evento) => evento.stopPropagation(), {
      passive: true,
    }),
  );

  document.body.append(fondo);
  if (typeof fondo.showPopover === "function") {
    fondo.setAttribute("popover", "manual");
    fondo.showPopover();
  }

  window.addEventListener("resize", alRedimensionar);
  window.visualViewport?.addEventListener("resize", ubicar);
  window.visualViewport?.addEventListener("scroll", ubicar);

  abierta = { panel, cuerpo, cerrar, ubicar };
  return abierta;
};
