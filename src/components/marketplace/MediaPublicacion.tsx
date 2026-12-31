import React from "react";

import ControlesVideo from "../../propios/ControlesVideo";
import { esAfiche, esVideo } from "../../utils/publicacionVista";

interface Props {
  url: string;
  miniatura?: string;
  poster?: string;
  alt: string;
  /** El primer video se reproduce solo, sin sonido. */
  reproducir?: boolean;
  controles?: boolean;
}

/** Foto o video de una publicación. Los afiches se muestran sin recortar. */
const MediaPublicacion: React.FC<Props> = ({
  url,
  miniatura,
  poster,
  alt,
  reproducir = false,
  controles = false,
}) =>
  esVideo(url) ? (
    <>
      <video
        src={url}
        poster={poster || undefined}
        muted
        loop
        playsInline
        autoPlay={reproducir}
        preload="metadata"
        aria-label={alt}
      />
      {controles && <ControlesVideo />}
    </>
  ) : (
    <img
      src={miniatura || url}
      alt={alt}
      decoding="async"
      onLoad={(e) =>
        e.currentTarget.classList.toggle(
          "afiche",
          esAfiche(e.currentTarget, true),
        )
      }
    />
  );

export default MediaPublicacion;
