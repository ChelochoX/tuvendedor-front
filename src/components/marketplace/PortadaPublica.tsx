import React from "react";
import { Link } from "react-router-dom";

import type { Producto } from "../../types/producto";
import { esVideo } from "../../utils/publicacionVista";

interface Props {
  producto?: Producto;
  onExplorar: () => void;
}

/** Portada que se muestra cuando no hay ninguna temporada activa. */
const PortadaPublica: React.FC<Props> = ({ producto, onExplorar }) => {
  const foto = producto?.imagenes?.find((img) => !esVideo(img.mainUrl));

  return (
    <section className="tv-ancho tv-sec">
      <div className="tv-portada">
        <div>
          <h1>Encontrá tu próxima moto, camioneta o terreno</h1>
          <p>Consultá por WhatsApp directo con el vendedor.</p>
          <button type="button" className="tv-btn" onClick={onExplorar}>
            Ver publicaciones
          </button>
        </div>

        {producto && foto && (
          <Link className="tv-imagen" to={`/producto/${producto.id}`}>
            <img src={foto.mainUrl} alt={producto.nombre} />
          </Link>
        )}
      </div>
    </section>
  );
};

export default PortadaPublica;
