import {
  abrirCapa,
  cerrarCapa,
  crear,
  esPantallaTactil,
  tituloDe,
} from "./capa";

export interface OpcionLista {
  valor: string;
  texto: string;
  icono?: string;
  inactiva?: boolean;
}

interface OpcionesAbrir {
  ancla: HTMLElement;
  opciones: OpcionLista[];
  valor: string;
  alElegir: (valor: string) => void;
}

const normalizar = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** Con más opciones que estas aparece el buscador. */
const MINIMO_PARA_BUSCAR = 10;

let contador = 0;

export const abrirLista = ({
  ancla,
  opciones,
  valor,
  alElegir,
}: OpcionesAbrir) => {
  // Tocar de nuevo el mismo campo la cierra.
  if (ancla.getAttribute("aria-expanded") === "true") {
    cerrarCapa();
    return;
  }

  const id = `tvp-lista-${++contador}`;
  const titulo = tituloDe(ancla, "Elegí una opción");
  const capa = abrirCapa({
    ancla,
    titulo,
    clase: "tvp-panel-lista",
    anchoMinimo: opciones.length > MINIMO_PARA_BUSCAR ? 280 : 200,
    alCerrar: () => {
      ancla.setAttribute("aria-expanded", "false");
      ancla.removeAttribute("aria-controls");
    },
  });
  ancla.setAttribute("aria-expanded", "true");
  ancla.setAttribute("aria-controls", id);

  const lista = crear("div", "tvp-opciones");
  lista.id = id;
  lista.tabIndex = 0;
  lista.setAttribute("role", "listbox");
  lista.setAttribute("aria-label", titulo);

  const conIconos = opciones.some((opcion) => opcion.icono);
  let activa: HTMLDivElement | null = null;
  const vacio = crear("p", "tvp-vacio", "No encontramos esa opción.");
  vacio.hidden = true;

  const filas = opciones.map((opcion, indice) => {
    const fila = crear("div", "tvp-opcion");
    fila.id = `${id}-${indice}`;
    fila.setAttribute("role", "option");
    fila.setAttribute("aria-selected", String(opcion.valor === valor));
    if (opcion.inactiva) fila.setAttribute("aria-disabled", "true");
    if (conIconos) {
      const icono = crear("span", "tvp-icono", opcion.icono || "");
      icono.setAttribute("aria-hidden", "true");
      fila.append(icono);
    }
    fila.append(crear("span", "tvp-texto", opcion.texto));
    fila.addEventListener("click", () => elegir(indice));
    fila.addEventListener("pointermove", (evento) => {
      if (evento.pointerType === "mouse" && activa !== fila)
        marcar(fila, false);
    });
    lista.append(fila);
    return fila;
  });

  const elegir = (indice: number) => {
    const opcion = opciones[indice];
    if (!opcion || opcion.inactiva) return;
    capa.cerrar();
    if (opcion.valor !== valor) alElegir(opcion.valor);
  };

  const visibles = () =>
    filas.filter(
      (fila) => !fila.hidden && fila.getAttribute("aria-disabled") !== "true",
    );

  const marcar = (fila: HTMLDivElement | undefined, desplazar = true) => {
    activa?.classList.remove("activa");
    activa = fila || null;
    activa?.classList.add("activa");
    [lista, buscador].forEach((elemento) =>
      activa
        ? elemento?.setAttribute("aria-activedescendant", activa.id)
        : elemento?.removeAttribute("aria-activedescendant"),
    );
    if (desplazar) activa?.scrollIntoView({ block: "nearest" });
  };

  let buscador: HTMLInputElement | null = null;

  if (opciones.length > MINIMO_PARA_BUSCAR) {
    const caja = crear("label", "tvp-buscar");
    caja.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>';
    buscador = crear("input");
    buscador.type = "text";
    buscador.placeholder = "Buscar";
    buscador.autocomplete = "off";
    buscador.spellcheck = false;
    buscador.setAttribute("aria-label", `Buscar en ${titulo}`);
    buscador.setAttribute("aria-controls", id);
    buscador.setAttribute("enterkeyhint", "done");
    buscador.addEventListener("input", () => {
      const texto = normalizar(buscador!.value.trim());
      filas.forEach((fila, i) => {
        fila.hidden = !normalizar(opciones[i].texto).includes(texto);
      });
      vacio.hidden = filas.some((fila) => !fila.hidden);
      marcar(visibles()[0]);
    });
    caja.append(buscador);
    capa.cuerpo.append(caja);
  }

  capa.cuerpo.append(lista, vacio);

  let tecleado = "";
  let borrarTecleado = 0;

  capa.panel.addEventListener("keydown", (evento) => {
    const disponibles = visibles();
    const actual = activa ? disponibles.indexOf(activa) : -1;
    const ultimo = disponibles.length - 1;
    const enLista = evento.target === lista;
    const mover: Record<string, number> = {
      ArrowDown: Math.min(actual + 1, ultimo),
      ArrowUp: Math.max(actual - 1, 0),
      PageDown: Math.min(actual + 8, ultimo),
      PageUp: Math.max(actual - 8, 0),
      ...(enLista ? { Home: 0, End: ultimo } : {}),
    };

    if (evento.key in mover) {
      evento.preventDefault();
      marcar(disponibles[mover[evento.key]]);
    } else if (evento.key === "Enter" || (evento.key === " " && enLista)) {
      if (evento.target instanceof HTMLButtonElement) return;
      evento.preventDefault();
      if (activa) elegir(filas.indexOf(activa));
    } else if (
      enLista &&
      evento.key.length === 1 &&
      !evento.ctrlKey &&
      !evento.metaKey
    ) {
      window.clearTimeout(borrarTecleado);
      borrarTecleado = window.setTimeout(() => (tecleado = ""), 700);
      tecleado += normalizar(evento.key);
      const hallada = disponibles.find((fila) =>
        normalizar(opciones[filas.indexOf(fila)].texto).startsWith(tecleado),
      );
      if (hallada) marcar(hallada);
    }
  });

  capa.ubicar();
  const elegida = filas[opciones.findIndex((o) => o.valor === valor)];
  marcar(elegida || visibles()[0], false);
  if (elegida)
    lista.scrollTop =
      elegida.offsetTop - lista.offsetTop - lista.clientHeight / 2 + 22;

  // En el teléfono no se abre el teclado hasta que toquen el buscador.
  (buscador && !esPantallaTactil() ? buscador : lista).focus({
    preventScroll: true,
  });
};
