/* Publicaciones guardadas con el marcador. Viven solo en este dispositivo:
   no pasan por la API ni cambian el contador de favoritos (el corazón). */
import { useSyncExternalStore } from "react";

const CLAVE = "tuvendedor-guardados";
const EVENTO = "tuvendedor:guardados";

const leer = (): number[] => {
  try {
    const datos = JSON.parse(localStorage.getItem(CLAVE) || "[]");

    return Array.isArray(datos)
      ? datos.filter((id) => Number.isInteger(id) && id > 0)
      : [];
  } catch {
    return [];
  }
};

let actuales = leer();

const fijar = (ids: number[]) => {
  actuales = ids;

  try {
    localStorage.setItem(CLAVE, JSON.stringify(ids));
  } catch {
    // Sin almacenamiento disponible: vale solo para esta visita.
  }

  window.dispatchEvent(new Event(EVENTO));
};

/** Guarda o quita. Devuelve true si quedó guardada. */
export const alternarGuardado = (id: number): boolean => {
  const estaba = actuales.includes(id);

  // La última guardada va primera.
  fijar(estaba ? actuales.filter((x) => x !== id) : [id, ...actuales]);

  return !estaba;
};

/** Olvida las que ya no están publicadas. */
export const conservarGuardados = (publicadas: Set<number>) => {
  const quedan = actuales.filter((id) => publicadas.has(id));

  if (quedan.length !== actuales.length) fijar(quedan);
};

const escuchar = (avisar: () => void) => {
  window.addEventListener(EVENTO, avisar);

  return () => window.removeEventListener(EVENTO, avisar);
};

export const useGuardados = () =>
  useSyncExternalStore(escuchar, () => actuales);

/* Otra pestaña guardó o quitó algo. */
window.addEventListener("storage", (evento) => {
  if (evento.key !== CLAVE) return;

  actuales = leer();
  window.dispatchEvent(new Event(EVENTO));
});

/** Dirección de la lista de guardados. */
export const RUTA_GUARDADOS = "/?ver=guardados";
