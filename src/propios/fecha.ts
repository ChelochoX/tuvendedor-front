import { abrirCapa, cerrarCapa, crear, tituloDe } from "./capa";

export type TipoFecha = "date" | "time" | "datetime-local";

interface OpcionesFecha {
  ancla: HTMLElement;
  tipo: TipoFecha;
  valor: string;
  minimo?: string;
  maximo?: string;
  alElegir: (valor: string) => void;
}

const MESES =
  "Enero Febrero Marzo Abril Mayo Junio Julio Agosto Septiembre Octubre Noviembre Diciembre".split(
    " ",
  );

const dos = (n: number) => String(n).padStart(2, "0");
const aTexto = (d: Date) =>
  `${String(d.getFullYear()).padStart(4, "0")}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
const aFecha = (texto: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(texto);
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
};
const horaDe = (texto: string) => /(?:^|T)(\d{2}:\d{2})/.exec(texto)?.[1] || "";

/** Cómo se lee el valor en el campo: 31/12/2026, 08:30 o los dos. */
export const mostrarFecha = (tipo: TipoFecha, valor: string) => {
  if (tipo === "time") return horaDe(valor);
  const fecha = aFecha(valor);
  if (!fecha) return "";
  const dia = `${dos(fecha.getDate())}/${dos(fecha.getMonth() + 1)}/${fecha.getFullYear()}`;
  return tipo === "date" ? dia : `${dia} ${horaDe(valor)}`.trim();
};

export const PISTA_FECHA: Record<TipoFecha, string> = {
  date: "dd/mm/aaaa",
  time: "hh:mm",
  "datetime-local": "dd/mm/aaaa hh:mm",
};

const FLECHA = (d: string) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;

export const abrirFecha = ({
  ancla,
  tipo,
  valor,
  minimo = "",
  maximo = "",
  alElegir,
}: OpcionesFecha) => {
  if (ancla.getAttribute("aria-expanded") === "true") {
    cerrarCapa();
    return;
  }

  const conDia = tipo !== "time";
  const conHora = tipo !== "date";
  const titulo = tituloDe(ancla, conDia ? "Elegí la fecha" : "Elegí la hora");
  const capa = abrirCapa({
    ancla,
    titulo,
    clase: `tvp-panel-fecha${conDia && conHora ? " tvp-doble" : ""}`,
    anchoMinimo: conDia ? (conHora ? 440 : 304) : 270,
    alCerrar: () => ancla.setAttribute("aria-expanded", "false"),
  });
  ancla.setAttribute("aria-expanded", "true");
  capa.panel.setAttribute("role", "dialog");
  capa.panel.setAttribute("aria-label", titulo);

  const ahora = new Date();
  const diaMinimo = minimo.slice(0, 10);
  const diaMaximo = maximo.slice(0, 10);
  let elegido = conDia ? valor.slice(0, 10) : "";
  let hora = horaDe(valor) || `${dos(ahora.getHours())}:00`;
  let foco =
    aFecha(elegido) ||
    new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
  if (diaMinimo && aTexto(foco) < diaMinimo) foco = aFecha(diaMinimo)!;
  if (diaMaximo && aTexto(foco) > diaMaximo) foco = aFecha(diaMaximo)!;
  let eligiendoMes = false;

  const permitido = (texto: string) =>
    (!diaMinimo || texto >= diaMinimo) && (!diaMaximo || texto <= diaMaximo);

  const terminar = (nuevo: string) => {
    capa.cerrar();
    if (nuevo !== valor) alElegir(nuevo);
  };

  const listo = crear("button", "tvp-boton tvp-principal", "Listo");
  const actualizarListo = () => {
    const completo = conDia ? `${elegido}T${hora}` : hora;
    listo.disabled =
      (conDia && !elegido) ||
      (conHora && conDia
        ? (minimo.length > 10 && completo < minimo) ||
          (maximo.length > 10 && completo > maximo)
        : false);
  };
  listo.onclick = () => terminar(conDia ? `${elegido}T${hora}` : hora);

  const contenido = crear("div", "tvp-fecha-contenido");
  const calendario = crear("div", "tvp-calendario");

  const moverMes = (meses: number) => {
    const dia = foco.getDate();
    foco = new Date(foco.getFullYear(), foco.getMonth() + meses, 1);
    foco.setDate(
      Math.min(
        dia,
        new Date(foco.getFullYear(), foco.getMonth() + 1, 0).getDate(),
      ),
    );
  };

  const dibujar = (enfocar = false) => {
    const anio = foco.getFullYear();
    const mes = foco.getMonth();
    calendario.replaceChildren();

    const barra = crear("div", "tvp-mes");
    const nombre = crear(
      "button",
      "tvp-mes-nombre",
      eligiendoMes ? String(anio) : `${MESES[mes]} ${anio}`,
    );
    nombre.setAttribute(
      "aria-label",
      eligiendoMes
        ? "Volver a los días"
        : `${MESES[mes]} ${anio}, cambiar mes y año`,
    );
    nombre.onclick = () => {
      eligiendoMes = !eligiendoMes;
      dibujar();
      calendario.querySelector<HTMLElement>(".tvp-mes-nombre")?.focus();
    };
    const pasar = (paso: number) => {
      const boton = crear("button", "tvp-flecha");
      const anterior = paso < 0;
      boton.innerHTML = FLECHA(anterior ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7");
      boton.setAttribute(
        "aria-label",
        `${eligiendoMes ? "Año" : "Mes"} ${anterior ? "anterior" : "siguiente"}`,
      );
      boton.onclick = () => {
        moverMes(eligiendoMes ? paso * 12 : paso);
        dibujar();
        calendario
          .querySelectorAll<HTMLElement>(".tvp-flecha")
          [anterior ? 0 : 1]?.focus();
      };
      return boton;
    };
    barra.append(pasar(-1), nombre, pasar(1));
    calendario.append(barra);

    if (eligiendoMes) {
      const grilla = crear("div", "tvp-meses");
      MESES.forEach((texto, indice) => {
        const boton = crear("button", "tvp-dia", texto.slice(0, 3));
        boton.setAttribute("aria-label", `${texto} ${anio}`);
        if (indice === mes) boton.classList.add("elegido");
        boton.onclick = () => {
          moverMes(indice - mes);
          eligiendoMes = false;
          dibujar(true);
        };
        grilla.append(boton);
      });
      calendario.append(grilla);
      return;
    }

    const grilla = crear("div", "tvp-dias");
    ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"].forEach((dia) =>
      grilla.append(crear("span", "tvp-semana", dia)),
    );
    const primero = new Date(anio, mes, 1);
    const inicio = 1 - ((primero.getDay() + 6) % 7);
    const hoy = aTexto(ahora);

    for (let i = 0; i < 42; i++) {
      const fecha = new Date(anio, mes, inicio + i);
      const texto = aTexto(fecha);
      const boton = crear("button", "tvp-dia", String(fecha.getDate()));
      boton.dataset.fecha = texto;
      boton.setAttribute(
        "aria-label",
        `${fecha.getDate()} de ${MESES[fecha.getMonth()].toLowerCase()} de ${fecha.getFullYear()}`,
      );
      boton.tabIndex = texto === aTexto(foco) ? 0 : -1;
      boton.classList.toggle("otro", fecha.getMonth() !== mes);
      boton.classList.toggle("hoy", texto === hoy);
      boton.classList.toggle("elegido", texto === elegido);
      if (texto === elegido) boton.setAttribute("aria-pressed", "true");
      boton.disabled = !permitido(texto);
      boton.onclick = () => {
        if (!conHora) return terminar(texto);
        elegido = texto;
        foco = fecha;
        actualizarListo();
        dibujar(true);
      };
      grilla.append(boton);
    }
    calendario.append(grilla);
    if (enfocar)
      grilla
        .querySelector<HTMLElement>(`[data-fecha="${aTexto(foco)}"]`)
        ?.focus({ preventScroll: true });
  };

  calendario.addEventListener("keydown", (evento) => {
    if (!(evento.target as HTMLElement).dataset.fecha) return;
    const dias: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
      Home: -((foco.getDay() + 6) % 7),
      End: 6 - ((foco.getDay() + 6) % 7),
    };
    const anterior = foco;
    if (evento.key in dias)
      foco = new Date(
        foco.getFullYear(),
        foco.getMonth(),
        foco.getDate() + dias[evento.key],
      );
    else if (evento.key === "PageUp") moverMes(-1);
    else if (evento.key === "PageDown") moverMes(1);
    else return;
    evento.preventDefault();
    if (!permitido(aTexto(foco))) foco = anterior;
    dibujar(true);
  });

  const columna = (nombre: string, total: number, parte: 0 | 1) => {
    const caja = crear("div", "tvp-hora-columna");
    caja.tabIndex = 0;
    caja.setAttribute("role", "listbox");
    caja.setAttribute("aria-label", nombre);
    const opciones = Array.from({ length: total }, (_, n) => {
      const opcion = crear("div", "tvp-hora", dos(n));
      opcion.setAttribute("role", "option");
      opcion.onclick = () => poner(n);
      caja.append(opcion);
      return opcion;
    });
    const actual = () => Number(hora.split(":")[parte]);
    const pintar = (centrar: boolean) => {
      opciones.forEach((opcion, n) =>
        opcion.setAttribute("aria-selected", String(n === actual())),
      );
      const opcion = opciones[actual()];
      if (centrar)
        caja.scrollTop =
          opcion.offsetTop - caja.clientHeight / 2 + opcion.offsetHeight / 2;
    };
    const poner = (n: number, centrar = false) => {
      const partes = hora.split(":");
      partes[parte] = dos((n + total) % total);
      hora = partes.join(":");
      pintar(centrar);
      actualizarListo();
    };
    let digitos = "";
    let ultimaTecla = 0;
    caja.addEventListener("keydown", (evento) => {
      if (evento.key === "ArrowDown") poner(actual() + 1, true);
      else if (evento.key === "ArrowUp") poner(actual() - 1, true);
      else if (evento.key === "Enter" && !listo.disabled) listo.click();
      else if (/^\d$/.test(evento.key)) {
        digitos =
          evento.timeStamp - ultimaTecla < 900
            ? digitos + evento.key
            : evento.key;
        if (Number(digitos) >= total) digitos = evento.key;
        ultimaTecla = evento.timeStamp;
        poner(Number(digitos), true);
      } else return;
      evento.preventDefault();
    });
    return { caja, pintar };
  };

  const columnas = conHora
    ? [columna("Hora", 24, 0), columna("Minutos", 60, 1)]
    : [];

  if (conDia) {
    dibujar();
    contenido.append(calendario);
  }
  if (conHora) {
    const horas = crear("div", "tvp-horas");
    columnas.forEach(({ caja }, i) => {
      if (i) horas.append(crear("span", "tvp-dos-puntos", ":"));
      horas.append(caja);
    });
    contenido.append(horas);
  }

  const pie = crear("div", "tvp-pie");
  if (valor) {
    const borrar = crear("button", "tvp-boton", "Borrar");
    borrar.onclick = () => terminar("");
    pie.append(borrar);
  }
  const hoy = aTexto(ahora);
  if (!conDia || permitido(hoy)) {
    const boton = crear("button", "tvp-boton", conDia ? "Hoy" : "Ahora");
    boton.onclick = () => {
      if (tipo === "date") return terminar(hoy);
      if (conDia) {
        elegido = hoy;
        foco = aFecha(hoy)!;
        eligiendoMes = false;
        dibujar();
      }
      hora = `${dos(ahora.getHours())}:${dos(ahora.getMinutes())}`;
      columnas.forEach(({ pintar }) => pintar(true));
      actualizarListo();
    };
    pie.append(boton);
  }
  if (conHora) {
    actualizarListo();
    pie.append(listo);
  }

  capa.cuerpo.append(contenido, pie);
  capa.ubicar();
  columnas.forEach(({ pintar }) => pintar(true));
  (conDia
    ? calendario.querySelector<HTMLElement>('[tabindex="0"]')
    : columnas[0].caja
  )?.focus({ preventScroll: true });
};
