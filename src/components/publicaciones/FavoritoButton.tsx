import React, { useEffect, useState } from "react";
import { HeartIcon as HeartOutlineIcon } from "@heroicons/react/24/outline";
import { HeartIcon as HeartSolidIcon } from "@heroicons/react/24/solid";
import Swal from "sweetalert2";
import { Producto } from "../../types/producto";
import { formatearContador } from "../../utils/publicacionVista";
import Icono from "../marketplace/Icono";
import { toggleFavoritoPublicacion } from "../../api/publicacionInteraccionesService";

type Props = {
  producto: Producto;
  className?: string;
  mostrarCantidad?: boolean;
  /** "publica": corazón del diseño nuevo del marketplace. */
  apariencia?: "clasica" | "publica";
};

const FavoritoButton: React.FC<Props> = ({
  producto,
  className = "",
  mostrarCantidad = true,
  apariencia = "clasica",
}) => {
  const [operando, setOperando] = useState(false);
  const [esFavorito, setEsFavorito] = useState(!!producto.esFavorito);

  const [cantidadFavoritos, setCantidadFavoritos] = useState(
    Number(producto.cantidadFavoritos ?? 0),
  );

  useEffect(() => {
    setEsFavorito(!!producto.esFavorito);
    setCantidadFavoritos(Number(producto.cantidadFavoritos ?? 0));
  }, [producto.id, producto.esFavorito, producto.cantidadFavoritos]);

  const handleClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (operando || producto.estado === "Vendido") return;

    try {
      setOperando(true);

      const data = await toggleFavoritoPublicacion(producto.id);

      setEsFavorito(data.esFavorito);
      setCantidadFavoritos(Number(data.cantidadFavoritos ?? 0));
    } catch (error: any) {
      Swal.fire({
        icon: "error",
        title: "No se pudo guardar favorito",
        text: error?.message || "Ocurrió un error",
        background: "#ffffff",
        color: "#1b1b1b",
      });
    } finally {
      setOperando(false);
    }
  };

  if (producto.estado === "Vendido") return null;

  if (apariencia === "publica") {
    return (
      <button
        type="button"
        onClick={handleClick}
        disabled={operando}
        aria-pressed={esFavorito}
        aria-label={esFavorito ? "Quitar de favoritos" : "Guardar en favoritos"}
        title={esFavorito ? "Quitar de favoritos" : "Guardar en favoritos"}
        className={`tv-fav ${className}`}
      >
        <Icono nombre="corazon" tamano={22} />
        <b>{formatearContador(cantidadFavoritos)}</b>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={operando}
      title={esFavorito ? "Quitar de favoritos" : "Guardar en favoritos"}
      className={[
        "z-30 flex flex-col items-center justify-center gap-1",
        "border-0 bg-transparent p-0 outline-none",
        "disabled:cursor-wait disabled:opacity-70",
        className,
      ].join(" ")}
    >
      <span
        className={[
          "flex h-8 w-8 items-center justify-center rounded-full",
          "bg-white",
          "shadow-sm",
          "backdrop-blur-[3px]",
          "transition-[background-color,box-shadow] duration-200",
          "hover:bg-white",
          "hover:shadow-sm",
        ].join(" ")}
      >
        {esFavorito ? (
          <HeartSolidIcon className="h-[18px] w-[18px] text-red-700 drop-shadow-sm" />
        ) : (
          <HeartOutlineIcon className="h-[18px] w-[18px] text-neutral-900 drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]" />
        )}
      </span>

      {mostrarCantidad && (
        <span
          className={[
            "min-w-[18px] rounded-full",
            "bg-white",
            "px-1 py-[1px] text-center",
            "text-[8px] font-extrabold leading-none text-neutral-900",
            "shadow-sm backdrop-blur-[3px]",
          ].join(" ")}
        >
          {cantidadFavoritos}
        </span>
      )}
    </button>
  );
};

export default FavoritoButton;
