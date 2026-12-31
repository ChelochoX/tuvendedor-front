import React, { useCallback, useEffect, useRef, useState } from "react";

import type { Producto } from "../../types/producto";
import ProductoCard from "../ProductoCard";
import Icono from "./Icono";

interface Props {
  titulo: string;
  productos: Producto[];
  onVerTodos?: () => void;
}

/** Fila horizontal de publicaciones, con flechas en escritorio. */
const FilaProductos: React.FC<Props> = ({ titulo, productos, onVerTodos }) => {
  const filaRef = useRef<HTMLDivElement>(null);
  const [limites, setLimites] = useState({ inicio: true, fin: true });

  const medir = useCallback(() => {
    const fila = filaRef.current;

    if (!fila) return;

    setLimites({
      inicio: fila.scrollLeft < 8,
      fin: fila.scrollLeft + fila.clientWidth > fila.scrollWidth - 8,
    });
  }, []);

  useEffect(() => {
    medir();
    window.addEventListener("resize", medir);

    return () => window.removeEventListener("resize", medir);
  }, [medir, productos.length]);

  const mover = (direccion: number) =>
    filaRef.current?.scrollBy({
      left: direccion * filaRef.current.clientWidth * 0.8,
      behavior: "smooth",
    });

  if (productos.length === 0) return null;

  return (
    <section className="tv-ancho tv-sec">
      <div className="tv-cabecera-seccion">
        <h2>
          {onVerTodos ? (
            <button type="button" onClick={onVerTodos}>
              {titulo} <Icono nombre="derecha" tamano={20} />
            </button>
          ) : (
            titulo
          )}
        </h2>

        {!(limites.inicio && limites.fin) && (
          <div className="tv-flechas">
            <button
              type="button"
              aria-label="Ver anteriores"
              disabled={limites.inicio}
              onClick={() => mover(-1)}
            >
              <Icono nombre="izquierda" tamano={18} />
            </button>

            <button
              type="button"
              aria-label="Ver siguientes"
              disabled={limites.fin}
              onClick={() => mover(1)}
            >
              <Icono nombre="derecha" tamano={18} />
            </button>
          </div>
        )}
      </div>

      <div
        ref={filaRef}
        className={`tv-fila ${productos.length <= 3 ? `grande n${productos.length}` : ""}`}
        onScroll={medir}
      >
        {productos.map((producto) => (
          <ProductoCard key={producto.id} producto={producto} />
        ))}
      </div>
    </section>
  );
};

export default FilaProductos;
