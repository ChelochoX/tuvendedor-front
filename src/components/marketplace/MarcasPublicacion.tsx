import React from "react";

import type { Producto } from "../../types/producto";
import { formatearContador } from "../../utils/publicacionVista";
import FavoritoButton from "../publicaciones/FavoritoButton";
import Icono from "./Icono";

interface Props {
  producto: Producto;
}

/** Corazón con sus favoritos y ojo con las vistas, sobre la foto. */
const MarcasPublicacion: React.FC<Props> = ({ producto }) => {
  const cantidad = Number(producto.cantidadVistas ?? 0);
  const vistas = cantidad.toLocaleString("es-PY");

  return (
    <span className="tv-marcas">
      <FavoritoButton producto={producto} apariencia="publica" />

      <span
        className="tv-marca"
        title={`${vistas} vistas`}
        role="img"
        aria-label={`${vistas} vistas`}
      >
        <Icono nombre="ojo" tamano={22} />
        <b>{formatearContador(cantidad)}</b>
      </span>
    </span>
  );
};

export default MarcasPublicacion;
