import React, { useState } from "react";

import { esVideo } from "../../utils/publicacionVista";

interface Props {
  url: string;
  miniatura?: string;
  alt: string;
}

/**
 * Foto grande de la portada. Las fotos apaisadas llenan el espacio; los
 * afiches y las fotos verticales se ven enteros sobre su propia foto
 * desenfocada, para no cortarles el texto.
 */
const FotoHeroe: React.FC<Props> = ({ url, miniatura, alt }) => {
  const [entera, setEntera] = useState(false);

  if (esVideo(url))
    return (
      <span className="tv-heroe-foto">
        <video src={url} muted autoPlay loop playsInline />
      </span>
    );

  return (
    <span className={`tv-heroe-foto${entera ? " entera" : ""}`}>
      <img
        className="tv-heroe-fondo"
        src={miniatura || url}
        alt=""
        aria-hidden="true"
      />
      <img
        className="tv-heroe-imagen"
        src={url}
        alt={alt}
        onLoad={(e) =>
          setEntera(
            e.currentTarget.naturalWidth < e.currentTarget.naturalHeight * 1.1,
          )
        }
      />
    </span>
  );
};

export default FotoHeroe;
