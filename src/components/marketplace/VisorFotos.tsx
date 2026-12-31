import React, { useEffect, useRef } from "react";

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
  const inicioToque = useRef<{ x: number; y: number } | null>(null);
  const miniaturasRef = useRef<HTMLDivElement>(null);

  /* La miniatura de la foto abierta queda siempre a la vista. */
  useEffect(() => {
    const tira = miniaturasRef.current;
    const boton = tira?.children[indice] as HTMLElement | undefined;

    if (tira && boton) {
      tira.scrollTo({
        left: boton.offsetLeft - (tira.clientWidth - boton.offsetWidth) / 2,
        behavior: "smooth",
      });
    }
  }, [indice]);

  const alTocar = (e: React.TouchEvent) => {
    const conZoom = (window.visualViewport?.scale ?? 1) > 1.05;

    inicioToque.current =
      e.touches.length === 1 && !conZoom
        ? { x: e.touches[0].clientX, y: e.touches[0].clientY }
        : null;
  };

  const alSoltar = (e: React.TouchEvent) => {
    const inicio = inicioToque.current;
    inicioToque.current = null;

    if (!inicio || medios.length < 2) return;

    const dx = e.changedTouches[0].clientX - inicio.x;
    const dy = e.changedTouches[0].clientY - inicio.y;

    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.4) return;

    if (dx < 0) onSiguiente();
    else onAnterior();
  };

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

      <div
        className="tv-visor-foto"
        onTouchStart={alTocar}
        onTouchEnd={alSoltar}
      >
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
        <div ref={miniaturasRef} className="tv-visor-miniaturas">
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
