import type { Producto } from "../../types/producto";
import { normalizarCategoria } from "../../utils/categorias";
import { obtenerPrimeraCuota } from "../../utils/publicacionVista";
import { esCategoriaMoto } from "../publicaciones/crear-publicacion/helpers";

/* Búsqueda y filtros de "Mis publicaciones". Trabajan sobre la lista que ya
   devolvió la API: no hacen consultas nuevas. */

export type Orden =
  | "recientes"
  | "vistas"
  | "consultas"
  | "precio-menor"
  | "precio-mayor"
  | "nombre";

export interface Filtros {
  texto: string;
  categoria: string;
  marca: string;
  moneda: string;
  /** Solo números, sin puntos. Vacío: sin límite. */
  desde: string;
  hasta: string;
  mostrar: string;
  orden: Orden;
}

export const SIN_FILTROS: Filtros = {
  texto: "",
  categoria: "",
  marca: "",
  moneda: "",
  desde: "",
  hasta: "",
  mostrar: "",
  orden: "recientes",
};

export const ORDENES: [Orden, string][] = [
  ["recientes", "Más recientes"],
  ["vistas", "Más vistas"],
  ["consultas", "Más consultas"],
  ["precio-menor", "Menor precio"],
  ["precio-mayor", "Mayor precio"],
  ["nombre", "Nombre, A a Z"],
];

export const monedaDe = (p: Producto) =>
  p.moneda?.trim().toUpperCase() === "USD" ? "USD" : "PYG";

export const marcaDe = (p: Producto) => p.marcaModelo?.trim() || "";

/** "KENTON" se lee mejor como "Kenton". Las siglas cortas quedan igual. */
export const nombreMarca = (marca: string) =>
  marca.length <= 3
    ? marca
    : marca.toLowerCase().replace(/(^|[\s-])\S/g, (x) => x.toUpperCase());

export const estaVendida = (p: Producto) => p.estado === "Vendido";

/** Sin modelo asociado, una moto no se puede guardar: la API lo exige. */
export const faltaModelo = (p: Producto) =>
  esCategoriaMoto(p.categoria) && !p.idModeloProducto;

/** Accesos para revisar. Solo se ofrecen los que tienen alguna publicación. */
export const REVISIONES: [string, string, (p: Producto) => boolean][] = [
  ["destacadas", "Destacadas", (p) => Boolean(p.esDestacada)],
  ["especiales", "En temporada", (p) => Boolean(p.esTemporada)],
  ["vendidas", "Vendidas", estaVendida],
  [
    "una-foto",
    "Con una sola foto",
    (p) => !estaVendida(p) && p.imagenes.length < 2,
  ],
  [
    "sin-consultas",
    "Sin consultas",
    (p) => !estaVendida(p) && !p.cantidadClicksWhatsapp,
  ],
  ["sin-modelo", "Falta el modelo", (p) => !estaVendida(p) && faltaModelo(p)],
];

const coincideTexto = (p: Producto, texto: string) => {
  const palabras = normalizarCategoria(texto).split(/\s+/).filter(Boolean);
  if (!palabras.length) return true;

  const contenido = normalizarCategoria(
    [p.nombre, p.categoria, marcaDe(p), p.nombreModelo, p.ubicacion].join(" "),
  );
  const montos = [p.precio, obtenerPrimeraCuota(p)?.valorCuota].map((monto) =>
    String(Math.round(Number(monto) || 0)),
  );

  return palabras.every((palabra) => {
    if (contenido.includes(palabra)) return true;

    // "469.000" o "10465" también encuentran por precio o por cuota.
    const numero = palabra.replace(/\./g, "");

    return (
      /^\d{4,}$/.test(numero) && montos.some((monto) => monto.startsWith(numero))
    );
  });
};

const coincidePrecio = (p: Producto, { desde, hasta, moneda }: Filtros) => {
  if (!desde && !hasta) return true;
  if (moneda && monedaDe(p) !== moneda) return false;

  const precio = Number(p.precio) || 0;

  return (
    precio > 0 &&
    precio >= Number(desde || 0) &&
    precio <= (hasta ? Number(hasta) : Infinity)
  );
};

const COMPARAR: Record<Orden, (a: Producto, b: Producto) => number> = {
  recientes: (a, b) => b.id - a.id,
  vistas: (a, b) => (b.cantidadVistas ?? 0) - (a.cantidadVistas ?? 0),
  consultas: (a, b) =>
    (b.cantidadClicksWhatsapp ?? 0) - (a.cantidadClicksWhatsapp ?? 0),
  "precio-menor": (a, b) => a.precio - b.precio,
  "precio-mayor": (a, b) => b.precio - a.precio,
  nombre: (a, b) => a.nombre.localeCompare(b.nombre, "es"),
};

export const filtrar = (productos: Producto[], f: Filtros): Producto[] => {
  const revision = REVISIONES.find(([clave]) => clave === f.mostrar)?.[2];

  return productos
    .filter(
      (p) =>
        (!f.categoria || normalizarCategoria(p.categoria) === f.categoria) &&
        (!f.marca || marcaDe(p) === f.marca) &&
        (!revision || revision(p)) &&
        coincidePrecio(p, f) &&
        coincideTexto(p, f.texto),
    )
    .sort(COMPARAR[f.orden] ?? COMPARAR.recientes);
};

/** Valores distintos con su cantidad, de mayor a menor. */
export const contar = (valores: string[]): [string, number][] => {
  const cantidades = new Map<string, number>();

  valores.forEach((valor) => {
    if (valor) cantidades.set(valor, (cantidades.get(valor) || 0) + 1);
  });

  return [...cantidades].sort((a, b) => b[1] - a[1]);
};
