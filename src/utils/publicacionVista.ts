import type { Producto } from "../types/producto";
import { normalizarCategoria } from "./categorias";
import type { NombreIcono } from "../components/marketplace/Icono";

/* Ayudas de presentación: no cambian los datos, solo cómo se muestran. */

export const formatearPrecio = (
  precio?: number | null,
  moneda?: string | null,
): string => {
  if (!precio || precio <= 0) return "Consultar precio";

  const simbolo =
    (moneda?.trim().toUpperCase() || "PYG") === "USD" ? "USD" : "Gs.";

  return `${simbolo} ${Number(precio).toLocaleString("es-PY", {
    maximumFractionDigits: 0,
  })}`;
};

/** Contador sobre la foto: exacto hasta 9.999 y abreviado desde ahí. */
export const formatearContador = (cantidad: number): string => {
  if (cantidad < 10000) return cantidad.toLocaleString("es-PY");
  if (cantidad < 1000000) return `${Math.floor(cantidad / 1000)} mil`;

  return `${(Math.floor(cantidad / 100000) / 10).toLocaleString("es-PY")} M`;
};

export const esVideo = (url?: string | null): boolean => {
  const limpia = (url || "").split("?")[0].toLowerCase();

  return (
    limpia.includes("/video/upload/") ||
    /\.(mp4|mov|webm|avi|mkv)$/.test(limpia)
  );
};

/** Primera cuota publicada, con la misma condición que usa la tarjeta. */
export const obtenerPrimeraCuota = (
  producto: Producto,
): { cuotas: number; valorCuota: number } | null => {
  if (producto.mostrarBotonesCompra !== true) return null;

  const plan = producto.planCredito as any;
  const opciones: any[] = Array.isArray(plan) ? plan : plan?.opciones || [];

  return (
    opciones
      .map((opcion) => ({
        cuotas: Number(opcion?.cuotas ?? opcion?.Cuotas ?? 0),
        valorCuota: Number(opcion?.valorCuota ?? opcion?.ValorCuota ?? 0),
      }))
      .find((opcion) => opcion.cuotas > 0 && opcion.valorCuota > 0) || null
  );
};

/** Texto oscuro o claro según el contraste con el color de la temporada. */
export const colorDeTexto = (hex: string): string => {
  const partes = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex.trim());

  if (!partes) return "#141414";

  const [r, g, b] = partes
    .slice(1)
    .map((x) => parseInt(x, 16) / 255)
    .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));

  const luz = 0.2126 * r + 0.7152 * g + 0.0722 * b;

  return (luz + 0.05) / 0.06 > 1.05 / (luz + 0.05) ? "#141414" : "#ffffff";
};

export const iconoDeCategoria = (nombre: string): NombreIcono => {
  const clave = normalizarCategoria(nombre);

  if (/moto/.test(clave)) return "moto";
  if (/vehiculo|auto|camion/.test(clave)) return "auto";
  if (/inmueble|terreno|casa|lote|propiedad/.test(clave)) return "terreno";
  if (/servicio/.test(clave)) return "servicio";

  return "categorias";
};

/**
 * Los afiches publicitarios suelen ser cuadrados o 4:5. Si se recortan, se
 * pierden textos y precios, así que se muestran enteros.
 */
export const esAfiche = (
  imagen: HTMLImageElement,
  incluirCuadrados = false,
): boolean => {
  const proporcion = imagen.naturalWidth / Math.max(1, imagen.naturalHeight);

  return (
    (proporcion > 0.78 && proporcion < 0.82) ||
    (incluirCuadrados && proporcion > 0.97 && proporcion < 1.03)
  );
};
