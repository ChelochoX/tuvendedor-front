import React from "react";
import { Link } from "react-router-dom";

import type { Producto } from "../../types/producto";
import { esVideo } from "../../utils/publicacionVista";
import FotoHeroe from "./FotoHeroe";
import Icono from "./Icono";

interface Props {
  producto?: Producto;
  onExplorar: () => void;
}

/** Portada que se muestra cuando no hay ninguna temporada activa. */
const PortadaPublica: React.FC<Props> = ({ producto, onExplorar }) => {
  const foto = producto?.imagenes?.find((img) => !esVideo(img.mainUrl));

  return (
    <section className="tv-ancho tv-sec">
      <div className="tv-heroe">
        <div className="tv-heroe-slide">
          {producto && foto && (
            <Link
              className="tv-heroe-enlace"
              to={`/producto/${producto.id}`}
              aria-label={producto.nombre}
            >
              <FotoHeroe
                url={foto.mainUrl}
                miniatura={foto.thumbUrl}
                alt={producto.nombre}
              />
            </Link>
          )}

          <div className="tv-heroe-texto">
            <h1>Encontrá tu próxima moto, camioneta o terreno</h1>
            <p>Consultá por WhatsApp directo con el vendedor.</p>
            <button
              type="button"
              className="tv-btn tv-btn-amarillo"
              onClick={onExplorar}
            >
              Ver publicaciones
              <Icono nombre="derecha" tamano={18} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PortadaPublica;
