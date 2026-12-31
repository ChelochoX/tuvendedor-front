import React, { useRef, useState } from "react";
import { Link } from "react-router-dom";

import type { Producto } from "../../types/producto";
import {
  esAfiche,
  esVideo,
  formatearPrecio,
  obtenerPrimeraCuota,
} from "../../utils/publicacionVista";
import EtiquetasPublicacion from "./EtiquetasPublicacion";
import Icono from "./Icono";
import MarcasPublicacion from "./MarcasPublicacion";
import TituloPublicacion from "./TituloPublicacion";

interface Props {
  producto: Producto;
  cantidadFotos: number;
  categoria: string;
  /** Forma de compra: compra directa, crédito bancario o cuotas. */
  gestion: string;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}

const MAXIMO_FOTOS = 5;

/** Tarjeta del diseño público: varias fotos deslizables, precio y vendedor. */
const TarjetaPublica: React.FC<Props> = ({
  producto,
  cantidadFotos,
  categoria,
  gestion,
  onClick,
}) => {
  const fotosRef = useRef<HTMLSpanElement>(null);
  const [indice, setIndice] = useState(0);

  const fotos = (
    Array.isArray(producto.imagenes) ? producto.imagenes : []
  ).slice(0, MAXIMO_FOTOS);

  const cuota = obtenerPrimeraCuota(producto);
  const precio = formatearPrecio(producto.precio, producto.moneda);
  const tienePrecio = Boolean(producto.precio && producto.precio > 0);

  const mover = (e: React.MouseEvent, direccion: number) => {
    e.preventDefault();
    e.stopPropagation();

    const pista = fotosRef.current;

    pista?.scrollTo({
      left: (indice + direccion) * pista.clientWidth,
      behavior: "smooth",
    });
  };

  return (
    <Link
      to={`/producto/${producto.id}`}
      onClick={onClick}
      className="tv-card"
      title={producto.nombre}
    >
      <span className="tv-card-foto" style={{ display: "block" }}>
        <span
          ref={fotosRef}
          className="tv-card-fotos"
          onScroll={(e) =>
            setIndice(
              Math.round(
                e.currentTarget.scrollLeft /
                  Math.max(1, e.currentTarget.clientWidth),
              ),
            )
          }
        >
          {fotos.length === 0 && (
            <span style={{ display: "grid", placeItems: "center" }}>
              <Icono nombre="imagen" tamano={48} />
            </span>
          )}

          {fotos.map((foto, i) => (
            <span key={`${foto.mainUrl}-${i}`}>
              {esVideo(foto.mainUrl) ? (
                <video
                  src={foto.mainUrl}
                  muted
                  autoPlay={i === 0}
                  loop
                  playsInline
                  preload={i === 0 ? "auto" : "none"}
                />
              ) : (
                <img
                  src={foto.thumbUrl || foto.mainUrl}
                  alt={i === 0 ? producto.nombre : ""}
                  loading="lazy"
                  decoding="async"
                  onLoad={(e) =>
                    e.currentTarget.classList.toggle(
                      "afiche",
                      esAfiche(e.currentTarget),
                    )
                  }
                />
              )}
            </span>
          ))}
        </span>

        {producto.estado === "Vendido" && (
          <span className="tv-card-vendido">Vendido</span>
        )}

        {fotos.length > 1 && (
          <>
            {indice > 0 && (
              <button
                type="button"
                className="tv-card-flecha anterior"
                aria-label="Foto anterior"
                onClick={(e) => mover(e, -1)}
              >
                <Icono nombre="izquierda" tamano={18} />
              </button>
            )}

            {indice < fotos.length - 1 && (
              <button
                type="button"
                className="tv-card-flecha siguiente"
                aria-label="Foto siguiente"
                onClick={(e) => mover(e, 1)}
              >
                <Icono nombre="derecha" tamano={18} />
              </button>
            )}

            <span className="tv-card-puntos" aria-hidden="true">
              {fotos.map((foto, i) => (
                <i
                  key={`${foto.mainUrl}-${i}`}
                  className={i === indice ? "activo" : ""}
                />
              ))}
            </span>
          </>
        )}

        {cantidadFotos > 1 && (
          <span className="tv-card-cantidad" title={`${cantidadFotos} fotos`}>
            <Icono nombre="imagen" tamano={14} />
            {cantidadFotos} <i>fotos</i>
          </span>
        )}

        <EtiquetasPublicacion producto={producto} />
        <MarcasPublicacion producto={producto} />
      </span>

      <span className="tv-card-datos">
        <b>
          <TituloPublicacion texto={producto.nombre} />
        </b>

        <span className="tv-card-categoria">
          <Icono nombre="etiqueta" tamano={14} />
          {categoria}
        </span>

        <span className="tv-card-linea">
          {producto.ubicacion?.trim() || "Ubicación no informada"}
        </span>

        <span className="tv-card-linea">
          {producto.vendedor?.nombre?.trim() || "Vendedor"}
        </span>

        <span className="tv-card-precio">
          {cuota ? (
            <>
              <small>Cuota desde</small>
              <strong>
                {formatearPrecio(cuota.valorCuota, producto.moneda)}
              </strong>{" "}
              <em>x {cuota.cuotas} cuotas</em>
            </>
          ) : (
            <>
              {tienePrecio && <small>Contado</small>}
              <strong>{precio}</strong>
            </>
          )}
        </span>

        {cuota ? (
          <span>{tienePrecio ? `Contado ${precio}` : precio}</span>
        ) : (
          <span>{gestion}</span>
        )}
      </span>
    </Link>
  );
};

export default TarjetaPublica;
