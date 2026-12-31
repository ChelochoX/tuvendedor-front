import React from "react";

import type { Producto } from "../../types/producto";
import { colorDeTexto } from "../../utils/publicacionVista";
import Icono from "./Icono";

const COLOR_TEMPORADA = "#ef4444";

/** Etiquetas sobre la foto: publicación destacada y temporada. */
const EtiquetasPublicacion: React.FC<{ producto: Producto }> = ({
  producto,
}) => {
  const temporada = producto.esTemporada && producto.badgeTexto;
  const color = producto.badgeColor || COLOR_TEMPORADA;

  if (!producto.esDestacada && !temporada) return null;

  return (
    <span className="tv-etiquetas-foto">
      {producto.esDestacada && (
        <span className="tv-etiqueta-destacada" title="Publicación destacada">
          <Icono nombre="estrella" tamano={14} />
          <span>Destacada</span>
        </span>
      )}

      {temporada && (
        <span
          style={{ backgroundColor: color, color: colorDeTexto(color) }}
          title={`Temporada: ${producto.badgeTexto}`}
        >
          <span>{producto.badgeTexto}</span>
        </span>
      )}
    </span>
  );
};

export default EtiquetasPublicacion;
