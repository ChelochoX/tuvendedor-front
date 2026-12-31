import React, { useEffect } from "react";

import Icono from "./Icono";
import MediaPublicacion from "./MediaPublicacion";

interface Props {
  titulo: string;
  indice: number;
  medios: { url: string; miniatura: string; poster: string }[];
  onAnterior: () => void;
  onSiguiente: () => void;
  onElegir: (indice: number) => void;
  onCerrar: () => void;
}

/** Fotos a pantalla completa, con flechas, miniaturas y teclado. */
const VisorFotos: React.FC<Props> = ({
  titulo,
  indice,
  medios,
  onAnterior,
  onSiguiente,
  onElegir,
  onCerrar,
}) => {
  const actual = medios[indice];

  useEffect(() => {
    const alPresionar = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCerrar();
      if (e.key === "ArrowLeft") onAnterior();
      if (e.key === "ArrowRight") onSiguiente();
    };

    const scrollPrevio = document.body.style.overflow;

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", alPresionar);

    return () => {
      document.body.style.overflow = scrollPrevio;
      window.removeEventListener("keydown", alPresionar);
    };
  });

  return (
    <div className="tv-visor" role="dialog" aria-label={`Fotos de ${titulo}`}>
      <div className="tv-visor-barra">
        <span>
          {indice + 1} de {medios.length}
        </span>

        <button
          type="button"
          className="tv-visor-boton"
          onClick={onCerrar}
          aria-label="Cerrar fotos"
        >
          <Icono nombre="cerrar" tamano={20} />
        </button>
      </div>

      <div className="tv-visor-foto">
        <MediaPublicacion
          key={actual.url}
          url={actual.url}
          poster={actual.poster}
          alt={`${titulo}, foto ${indice + 1}`}
          reproducir
          controles
        />

        {medios.length > 1 && (
          <>
            <button
              type="button"
              className="tv-visor-boton"
              onClick={onAnterior}
              aria-label="Foto anterior"
            >
              <Icono nombre="izquierda" tamano={22} />
            </button>

            <button
              type="button"
              className="tv-visor-boton siguiente"
              onClick={onSiguiente}
              aria-label="Foto siguiente"
            >
              <Icono nombre="derecha" tamano={22} />
            </button>
          </>
        )}
      </div>

      {medios.length > 1 && (
        <div className="tv-visor-miniaturas">
          {medios.map((medio, i) => (
            <button
              key={`${medio.url}-${i}`}
              type="button"
              aria-label={`Ver foto ${i + 1}`}
              aria-current={i === indice ? "true" : undefined}
              onClick={() => onElegir(i)}
            >
              <MediaPublicacion
                url={medio.url}
                miniatura={medio.miniatura}
                poster={medio.poster}
                alt=""
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default VisorFotos;
