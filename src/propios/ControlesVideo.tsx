import React, { useEffect, useRef, useState } from "react";

const tiempo = (segundos: number) => {
  const total = Number.isFinite(segundos) ? Math.floor(segundos) : 0;
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};

/**
 * Controles de video con nuestro diseño. Va al lado del <video>, dentro de
 * una caja con posición relativa.
 */
const ControlesVideo: React.FC = () => {
  const barraRef = useRef<HTMLDivElement>(null);
  const [estado, setEstado] = useState({
    pausado: true,
    mudo: true,
    actual: 0,
    total: 0,
  });

  const video = () =>
    barraRef.current?.parentElement?.querySelector("video") || null;

  useEffect(() => {
    const elemento = video();
    if (!elemento) return;

    const leer = () =>
      setEstado({
        pausado: elemento.paused,
        mudo: elemento.muted,
        actual: elemento.currentTime,
        total: elemento.duration || 0,
      });
    const alternarConClick = () => alternar();
    const eventos = [
      "play",
      "pause",
      "timeupdate",
      "volumechange",
      "loadedmetadata",
      "durationchange",
    ];
    eventos.forEach((e) => elemento.addEventListener(e, leer));
    elemento.addEventListener("click", alternarConClick);
    elemento.disablePictureInPicture = true;
    leer();

    return () => {
      eventos.forEach((e) => elemento.removeEventListener(e, leer));
      elemento.removeEventListener("click", alternarConClick);
    };
  }, []);

  const alternar = () => {
    const elemento = video();
    if (!elemento) return;
    if (elemento.paused) elemento.play().catch(() => undefined);
    else elemento.pause();
  };

  const irA = (segundo: number) => {
    const elemento = video();
    if (elemento && estado.total)
      elemento.currentTime = Math.max(0, Math.min(estado.total, segundo));
  };

  const arrastrar = (evento: React.PointerEvent<HTMLDivElement>) => {
    if (evento.type === "pointermove" && evento.buttons !== 1) return;
    if (evento.type === "pointerdown")
      evento.currentTarget.setPointerCapture(evento.pointerId);
    const caja = evento.currentTarget.getBoundingClientRect();
    irA(((evento.clientX - caja.left) / caja.width) * estado.total);
  };

  const pantalla = () => {
    const caja = barraRef.current?.parentElement;
    if (document.fullscreenElement) document.exitFullscreen();
    else caja?.requestFullscreen?.().catch(() => undefined);
  };

  const avance = estado.total ? (estado.actual / estado.total) * 100 : 0;
  const cortar = (evento: React.SyntheticEvent) => evento.stopPropagation();

  return (
    <div
      ref={barraRef}
      className="tvp-video"
      onClick={cortar}
      onTouchStart={cortar}
      onTouchEnd={cortar}
    >
      <button
        type="button"
        onClick={alternar}
        aria-label={estado.pausado ? "Reproducir" : "Pausar"}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="lleno">
          <path
            d={estado.pausado ? "M8 5v14l11-7z" : "M7 5h4v14H7zM14 5h4v14h-4z"}
          />
        </svg>
      </button>
      <span>{tiempo(estado.actual)}</span>
      <div
        className="tvp-video-linea"
        role="slider"
        tabIndex={0}
        aria-label="Avance del video"
        aria-valuemin={0}
        aria-valuemax={Math.round(estado.total)}
        aria-valuenow={Math.round(estado.actual)}
        aria-valuetext={tiempo(estado.actual)}
        onPointerDown={arrastrar}
        onPointerMove={arrastrar}
        onKeyDown={(evento) => {
          const paso =
            evento.key === "ArrowRight"
              ? 5
              : evento.key === "ArrowLeft"
                ? -5
                : 0;
          if (!paso) return;
          evento.preventDefault();
          evento.stopPropagation();
          irA(estado.actual + paso);
        }}
      >
        <i style={{ width: `${avance}%` }} />
      </div>
      <span>{tiempo(estado.total)}</span>
      <button
        type="button"
        onClick={() => {
          const elemento = video();
          if (elemento) elemento.muted = !elemento.muted;
        }}
        aria-label={estado.mudo ? "Activar sonido" : "Silenciar"}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 10v4h3l5 4V6L7 10z" />
          <path
            d={
              estado.mudo
                ? "M16 9.5l5 5M21 9.5l-5 5"
                : "M15.5 9a4 4 0 010 6M18 6.500a8 8 0 010 11"
            }
          />
        </svg>
      </button>
      {document.fullscreenEnabled && (
        <button type="button" onClick={pantalla} aria-label="Pantalla completa">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
          </svg>
        </button>
      )}
    </div>
  );
};

export default ControlesVideo;
