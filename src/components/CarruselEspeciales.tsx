import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link } from "react-router-dom";

import type { Producto } from "../types/producto";
import {
  colorDeTexto,
  formatearPrecio,
  obtenerPrimeraCuota,
} from "../utils/publicacionVista";
import FotoHeroe from "./marketplace/FotoHeroe";
import EtiquetasPublicacion from "./marketplace/EtiquetasPublicacion";
import Icono from "./marketplace/Icono";
import MarcasPublicacion from "./marketplace/MarcasPublicacion";
import TituloPublicacion from "./marketplace/TituloPublicacion";

interface Props {
  productos: Producto[];
}

/*
 * El carrusel avanza solo cuando hay al menos dos publicaciones.
 * Se pausa al pasar el mouse, al tocarlo o con el botón de pausa.
 */
const MINIMO_PRODUCTOS_AUTOPLAY = 2;
const INTERVALO_AUTOPLAY_MS = 3000;
const PAUSA_TRAS_INTERACCION_MS = 1500;
const COLOR_POR_DEFECTO = "#ffd02b";

const formatearFechaFin = (fecha?: string): string => {
  const partes = /^(\d{4})-(\d{2})-(\d{2})/.exec(fecha || "");

  if (!partes) return "Ofertas por tiempo limitado";

  const dia = new Date(+partes[1], +partes[2] - 1, +partes[3]);

  return `Ofertas hasta el ${dia.toLocaleDateString("es-PY", {
    day: "numeric",
    month: "long",
  })}`;
};

/** "AÑO NUEVO" pasa a "Año Nuevo"; si ya tiene minúsculas queda igual. */
const nombreLegible = (texto: string): string =>
  texto === texto.toUpperCase()
    ? texto
        .toLowerCase()
        .replace(
          /(^|\s)(\S+)/g,
          (_, espacio: string, palabra: string) =>
            espacio +
            (espacio && /^(de|del|la|el|los|las|a|y)$/.test(palabra)
              ? palabra
              : palabra.charAt(0).toUpperCase() + palabra.slice(1)),
        )
    : texto;

const CarruselEspeciales: React.FC<Props> = ({ productos }) => {
  const pistaRef = useRef<HTMLDivElement>(null);
  const reanudarRef = useRef<number | null>(null);

  const [indiceActivo, setIndiceActivo] = useState(0);
  const [pausado, setPausado] = useState(false);

  const [detenido, setDetenido] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  const total = productos.length;

  const productosKey = useMemo(
    () => productos.map((producto) => producto.id).join("|"),
    [productos],
  );

  /* La temporada que se muestra es la más frecuente entre las publicaciones. */
  const temporada = useMemo(() => {
    const conBadge = productos.filter(
      (producto) => producto.esTemporada && producto.badgeTexto?.trim(),
    );

    const frecuencias = new Map<string, number>();

    conBadge.forEach((producto) => {
      const nombre = producto.badgeTexto!.trim();

      frecuencias.set(nombre, (frecuencias.get(nombre) || 0) + 1);
    });

    let nombre = "";

    frecuencias.forEach((cantidad, clave) => {
      if (!nombre || cantidad > (frecuencias.get(nombre) || 0)) nombre = clave;
    });

    const referencia = conBadge.find((p) => p.badgeTexto!.trim() === nombre);

    return {
      nombre: nombre ? nombreLegible(nombre) : "Especiales",
      color: referencia?.badgeColor || COLOR_POR_DEFECTO,
      hasta: formatearFechaFin(referencia?.fechaFinTemporada),
    };
  }, [productos]);

  const irAIndice = useCallback(
    (indice: number, behavior: ScrollBehavior = "smooth") => {
      const pista = pistaRef.current;

      if (!pista || total === 0) return;

      pista.scrollTo({
        left: ((indice + total) % total) * pista.clientWidth,
        behavior,
      });
    },
    [total],
  );

  useEffect(() => {
    pistaRef.current?.scrollTo({ left: 0, behavior: "auto" });
    setIndiceActivo(0);
  }, [productosKey]);

  useEffect(() => {
    if (pausado || detenido || total < MINIMO_PRODUCTOS_AUTOPLAY) return;

    const intervalo = window.setInterval(
      () => irAIndice(indiceActivo + 1),
      INTERVALO_AUTOPLAY_MS,
    );

    return () => window.clearInterval(intervalo);
  }, [detenido, indiceActivo, irAIndice, pausado, total]);

  useEffect(
    () => () => {
      if (reanudarRef.current) window.clearTimeout(reanudarRef.current);
    },
    [],
  );

  const pausarTemporalmente = () => {
    setPausado(true);

    if (reanudarRef.current) window.clearTimeout(reanudarRef.current);

    reanudarRef.current = window.setTimeout(
      () => setPausado(false),
      PAUSA_TRAS_INTERACCION_MS,
    );
  };

  const mover = (direccion: number) => {
    pausarTemporalmente();
    irAIndice(indiceActivo + direccion);
  };

  if (total === 0) return null;

  return (
    <section
      className="tv-ancho tv-sec"
      aria-roledescription="carrusel"
      aria-label={`Temporada ${temporada.nombre}`}
    >
      <div
        className="tv-heroe"
        style={
          {
            "--tc": temporada.color,
            "--ti": colorDeTexto(temporada.color),
            "--tv-avance": `${INTERVALO_AUTOPLAY_MS}ms`,
          } as React.CSSProperties
        }
        onMouseEnter={() => setPausado(true)}
        onMouseLeave={() => setPausado(false)}
        onTouchStart={() => setPausado(true)}
        onTouchEnd={pausarTemporalmente}
        onTouchCancel={pausarTemporalmente}
      >
        <div
          ref={pistaRef}
          className="tv-heroe-pista"
          onScroll={(e) =>
            setIndiceActivo(
              Math.round(
                e.currentTarget.scrollLeft /
                  Math.max(1, e.currentTarget.clientWidth),
              ),
            )
          }
        >
          {productos.map((producto) => {
            const cuota = obtenerPrimeraCuota(producto);
            const foto = producto.imagenes?.[0];
            const destino = `/producto/${producto.id}`;

            return (
              <div key={producto.id} className="tv-heroe-slide">
                <Link
                  className="tv-heroe-enlace"
                  to={destino}
                  tabIndex={-1}
                  aria-label={producto.nombre}
                >
                  {foto && (
                    <FotoHeroe
                      url={foto.mainUrl || foto.thumbUrl}
                      miniatura={foto.thumbUrl}
                      alt={producto.nombre}
                    />
                  )}
                </Link>

                <div className="tv-heroe-arriba">
                  <span className="tv-heroe-temporada">{temporada.nombre}</span>
                  <EtiquetasPublicacion producto={producto} />
                </div>
                <MarcasPublicacion producto={producto} />

                <div className="tv-heroe-texto">
                  <span className="tv-heroe-hasta">{temporada.hasta}</span>

                  <div className="tv-heroe-titulo">
                    <TituloPublicacion texto={producto.nombre} />
                  </div>

                  <div className="tv-heroe-precio">
                    {cuota
                      ? `${cuota.cuotas} x ${formatearPrecio(cuota.valorCuota, producto.moneda)}`
                      : formatearPrecio(producto.precio, producto.moneda)}
                  </div>

                  <div className="tv-heroe-detalle">
                    {cuota && producto.precio > 0 && (
                      <span>
                        Contado{" "}
                        {formatearPrecio(producto.precio, producto.moneda)}
                      </span>
                    )}
                    <span>
                      {producto.categoria?.trim() || "Producto o servicio"} ·{" "}
                      {producto.vendedor?.nombre?.trim() || "Vendedor"}
                    </span>
                  </div>

                  <Link className="tv-btn tv-btn-amarillo" to={destino}>
                    {producto.estado === "Vendido" ? "Vendido" : "Ver oferta"}
                    <Icono nombre="derecha" tamano={18} />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        {total > 1 && (
          <>
            <button
              type="button"
              className="tv-heroe-flecha anterior"
              aria-label="Ver publicación anterior"
              onClick={() => mover(-1)}
            >
              <Icono nombre="izquierda" tamano={34} />
            </button>

            <button
              type="button"
              className="tv-heroe-flecha siguiente"
              aria-label="Ver publicación siguiente"
              onClick={() => mover(1)}
            >
              <Icono nombre="derecha" tamano={34} />
            </button>

            <div className="tv-heroe-avance">
              <div aria-hidden="true">
                {productos.map((producto, indice) => (
                  <i
                    key={producto.id}
                    className={
                      indice !== indiceActivo
                        ? ""
                        : pausado || detenido
                          ? "activo"
                          : "activo corre"
                    }
                  />
                ))}
              </div>

              <button
                type="button"
                aria-label={detenido ? "Reanudar carrusel" : "Pausar carrusel"}
                onClick={() => setDetenido((actual) => !actual)}
              >
                <Icono nombre={detenido ? "reproducir" : "pausa"} tamano={16} />
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
};

export default CarruselEspeciales;
