import React, { useEffect, useRef, useState } from "react";

import Icono from "../../components/marketplace/Icono";

interface Props {
  archivo: File;
  onListo: (foto: File) => void;
  onCancelar: () => void;
  onError: () => void;
}

const LADO_FINAL = 600;
const ZOOM_MAXIMO = 4;

/** Ventana para acomodar la foto dentro del círculo: arrastrar y acercar. */
const RecortarFoto: React.FC<Props> = ({
  archivo,
  onListo,
  onCancelar,
  onError,
}) => {
  const marco = useRef<HTMLDivElement>(null);
  const foto = useRef<HTMLImageElement>(null);
  const dedos = useRef(new Map<number, { x: number; y: number }>());

  const [direccion, setDireccion] = useState("");
  const [medida, setMedida] = useState<{ ancho: number; alto: number }>();
  // x e y: corrimiento del centro, en proporción al lado del marco.
  const [vista, setVista] = useState({ zoom: 1, x: 0, y: 0 });

  useEffect(() => {
    const url = URL.createObjectURL(archivo);
    setDireccion(url);
    return () => URL.revokeObjectURL(url);
  }, [archivo]);

  useEffect(() => {
    const previo = document.activeElement as HTMLElement | null;
    const scrollPrevio = document.body.style.overflow;
    const alPresionar = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") onCancelar();
    };

    marco.current?.focus();
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", alPresionar);

    return () => {
      document.body.style.overflow = scrollPrevio;
      window.removeEventListener("keydown", alPresionar);
      previo?.focus?.();
    };
  }, [onCancelar]);

  // Con zoom 1 el lado más corto llena el marco.
  const menor = medida ? Math.min(medida.ancho, medida.alto) : 1;
  const ancho = medida ? medida.ancho / menor : 1;
  const alto = medida ? medida.alto / menor : 1;

  const mover = (dx: number, dy: number, factor = 1) =>
    setVista((v) => {
      const zoom = Math.min(ZOOM_MAXIMO, Math.max(1, v.zoom * factor));
      const real = zoom / v.zoom;
      const topeX = (ancho * zoom - 1) / 2;
      const topeY = (alto * zoom - 1) / 2;
      const limitar = (n: number, tope: number) =>
        Math.min(tope, Math.max(-tope, n));

      return {
        zoom,
        x: limitar(v.x * real + dx, topeX),
        y: limitar(v.y * real + dy, topeY),
      };
    });

  const alMover = (evento: React.PointerEvent) => {
    const antes = dedos.current.get(evento.pointerId);
    if (!antes || !marco.current) return;

    const lado = marco.current.clientWidth;
    const ahora = { x: evento.clientX, y: evento.clientY };
    const otro = [...dedos.current].find(([id]) => id !== evento.pointerId)?.[1];
    const distancia = (p: { x: number; y: number }) =>
      otro ? Math.max(1, Math.hypot(p.x - otro.x, p.y - otro.y)) : 1;
    // Con dos dedos cada uno aporta la mitad del movimiento.
    const parte = otro ? 2 : 1;

    dedos.current.set(evento.pointerId, ahora);
    mover(
      (ahora.x - antes.x) / lado / parte,
      (ahora.y - antes.y) / lado / parte,
      distancia(ahora) / distancia(antes),
    );
  };

  const soltar = (evento: React.PointerEvent) =>
    dedos.current.delete(evento.pointerId);

  const alPresionarTecla = (evento: React.KeyboardEvent) => {
    const paso: Record<string, [number, number]> = {
      ArrowLeft: [-0.05, 0],
      ArrowRight: [0.05, 0],
      ArrowUp: [0, -0.05],
      ArrowDown: [0, 0.05],
    };
    if (!paso[evento.key]) return;
    evento.preventDefault();
    mover(...paso[evento.key]);
  };

  const guardar = () => {
    if (!foto.current || !medida) return;

    const lienzo = document.createElement("canvas");
    lienzo.width = LADO_FINAL;
    lienzo.height = LADO_FINAL;
    const pincel = lienzo.getContext("2d");
    if (!pincel) return onError();

    const w = ancho * vista.zoom * LADO_FINAL;
    const h = alto * vista.zoom * LADO_FINAL;

    // Un PNG transparente queda sobre blanco.
    pincel.fillStyle = "white";
    pincel.fillRect(0, 0, LADO_FINAL, LADO_FINAL);
    pincel.drawImage(
      foto.current,
      (LADO_FINAL - w) / 2 + vista.x * LADO_FINAL,
      (LADO_FINAL - h) / 2 + vista.y * LADO_FINAL,
      w,
      h,
    );
    lienzo.toBlob(
      (blob) =>
        blob
          ? onListo(new File([blob], "perfil.jpg", { type: "image/jpeg" }))
          : onError(),
      "image/jpeg",
      0.92,
    );
  };

  return (
    <div className="tv-recorte-fondo">
      <div
        className="tv-recorte"
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-recorte"
      >
        <h2 id="titulo-recorte">Acomodá tu foto</h2>
        <p>Arrastrá para moverla y acercala si hace falta.</p>

        <div
          ref={marco}
          className="tv-recorte-marco"
          role="group"
          tabIndex={0}
          aria-label="Foto: movela con las flechas del teclado"
          onKeyDown={alPresionarTecla}
          onPointerDown={(evento) => {
            evento.currentTarget.setPointerCapture(evento.pointerId);
            dedos.current.set(evento.pointerId, {
              x: evento.clientX,
              y: evento.clientY,
            });
          }}
          onPointerMove={alMover}
          onPointerUp={soltar}
          onPointerCancel={soltar}
        >
          {direccion && (
            <img
              ref={foto}
              src={direccion}
              alt=""
              draggable={false}
              onLoad={(evento) =>
                setMedida({
                  ancho: evento.currentTarget.naturalWidth,
                  alto: evento.currentTarget.naturalHeight,
                })
              }
              onError={onError}
              style={{
                width: `${ancho * vista.zoom * 100}%`,
                height: `${alto * vista.zoom * 100}%`,
                left: `${(0.5 + vista.x) * 100}%`,
                top: `${(0.5 + vista.y) * 100}%`,
              }}
            />
          )}
        </div>

        <div className="tv-recorte-zoom">
          <button
            type="button"
            aria-label="Alejar"
            disabled={vista.zoom <= 1}
            onClick={() => mover(0, 0, 1 / 1.25)}
          >
            <Icono nombre="menos" tamano={20} />
          </button>
          <button
            type="button"
            aria-label="Acercar"
            disabled={vista.zoom >= ZOOM_MAXIMO}
            onClick={() => mover(0, 0, 1.25)}
          >
            <Icono nombre="mas" tamano={20} />
          </button>
        </div>

        <div className="tv-recorte-acciones">
          <button
            type="button"
            className="tv-btn tv-btn-borde"
            onClick={onCancelar}
          >
            Cancelar
          </button>
          <button
            type="button"
            className="tv-btn tv-btn-amarillo"
            disabled={!medida}
            onClick={guardar}
          >
            Usar esta foto
          </button>
        </div>
      </div>
    </div>
  );
};

export default RecortarFoto;
