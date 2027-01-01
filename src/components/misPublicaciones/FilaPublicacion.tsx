import React, { useState } from "react";
import { Link } from "react-router-dom";
import Swal from "sweetalert2";

import { cambiarPrecio } from "../../api/publicacionesService";
import { abrirLista } from "../../propios/lista";
import type { Producto } from "../../types/producto";
import {
  esVideo,
  formatearPrecio,
  obtenerPrimeraCuota,
} from "../../utils/publicacionVista";
import Icono from "../marketplace/Icono";
import {
  formatearPrecioVisual,
  limpiarPrecio,
} from "../publicaciones/crear-publicacion/helpers";
import { estaVendida, faltaModelo, marcaDe, nombreMarca } from "./filtros";

export interface AccionMenu {
  clave: string;
  texto: string;
  inactiva?: boolean;
  hacer: () => void;
}

interface Props {
  producto: Producto;
  acciones: AccionMenu[];
  onEditar: () => void;
}

const plural = (cantidad: number, uno: string, varios: string) =>
  `${cantidad.toLocaleString("es-PY")} ${cantidad === 1 ? uno : varios}`;

/** Una publicación propia en un renglón, con sus acciones a la vista. */
const FilaPublicacion: React.FC<Props> = ({ producto, acciones, onEditar }) => {
  const [precioNuevo, setPrecioNuevo] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const vendida = estaVendida(producto);
  const sinModelo = faltaModelo(producto);
  const cuota = obtenerPrimeraCuota(producto);
  const foto = producto.imagenes[0];
  const marca = nombreMarca(marcaDe(producto));
  const detalle = [producto.categoria.replace("/", " y "), marca]
    .filter(Boolean)
    .join(" · ");

  const guardarPrecio = async (evento: React.FormEvent) => {
    evento.preventDefault();

    const precio = limpiarPrecio(precioNuevo || "");

    if (!precio) return;
    if (precio === Number(producto.precio)) {
      setPrecioNuevo(null);
      return;
    }

    setGuardando(true);

    try {
      await cambiarPrecio(producto, precio);
      setPrecioNuevo(null);
      window.dispatchEvent(new Event("actualizar-publicaciones"));
      void Swal.fire({
        icon: "success",
        title: "Precio actualizado",
        timer: 1400,
        showConfirmButton: false,
      });
    } catch (error: any) {
      void Swal.fire({
        icon: "error",
        title: "No se pudo cambiar el precio",
        text: error?.message || "Ocurrió un error",
        confirmButtonText: "Aceptar",
      });
    } finally {
      setGuardando(false);
    }
  };

  const puedeCambiarPrecio = !vendida && !sinModelo;
  const editarPrecio = () =>
    setPrecioNuevo(
      formatearPrecioVisual(String(Math.round(Number(producto.precio) || 0))),
    );

  const menu: AccionMenu[] = [
    ...(puedeCambiarPrecio
      ? [{ clave: "precio", texto: "Cambiar precio", hacer: editarPrecio }]
      : []),
    ...acciones,
  ];

  const abrirMenu = (evento: React.MouseEvent<HTMLButtonElement>) =>
    abrirLista({
      ancla: evento.currentTarget,
      valor: "",
      opciones: menu.map(({ clave, texto, inactiva }) => ({
        valor: clave,
        texto,
        inactiva,
      })),
      alElegir: (clave) =>
        menu.find((accion) => accion.clave === clave)?.hacer(),
    });

  return (
    <li className={`mp-fila${vendida ? " mp-vendida" : ""}`}>
      <Link
        className="mp-foto"
        to={`/producto/${producto.id}`}
        tabIndex={-1}
        aria-hidden="true"
      >
        {!foto ? (
          <Icono nombre="imagen" tamano={26} />
        ) : esVideo(foto.mainUrl) ? (
          <video src={foto.mainUrl} muted playsInline preload="metadata" />
        ) : (
          <img
            src={foto.thumbUrl || foto.mainUrl}
            alt=""
            loading="lazy"
            decoding="async"
          />
        )}
      </Link>

      <div className="mp-datos">
        <Link to={`/producto/${producto.id}`}>{producto.nombre}</Link>
        <p>{detalle}</p>
        {(vendida ||
          producto.esDestacada ||
          producto.esTemporada ||
          sinModelo) && (
          <p className="mp-marcas">
            {vendida && <span>Vendida</span>}
            {producto.esDestacada && <span className="oro">Destacada</span>}
            {producto.esTemporada && (
              <span className="oro">{producto.badgeTexto || "Especial"}</span>
            )}
            {sinModelo && !vendida && (
              <span className="falta">Falta elegir el modelo</span>
            )}
          </p>
        )}
      </div>

      {precioNuevo === null ? (
        <div className="mp-precio">
          <b>{formatearPrecio(producto.precio, producto.moneda)}</b>
          {cuota && (
            <small>
              {cuota.cuotas} cuotas de{" "}
              {formatearPrecio(cuota.valorCuota, producto.moneda)}
            </small>
          )}
          {puedeCambiarPrecio && (
            <button type="button" onClick={editarPrecio}>
              Cambiar precio
            </button>
          )}
        </div>
      ) : (
        <form
          className="mp-precio mp-precio-editar"
          onSubmit={guardarPrecio}
          onKeyDown={(e) => e.key === "Escape" && setPrecioNuevo(null)}
        >
          <label>
            <span>Precio de contado</span>
            <input
              autoFocus
              type="text"
              inputMode="numeric"
              value={precioNuevo}
              onFocus={(e) => e.target.select()}
              onChange={(e) =>
                setPrecioNuevo(formatearPrecioVisual(e.target.value))
              }
            />
          </label>
          {cuota && <small>Las cuotas quedan igual.</small>}
          <div>
            <button
              type="submit"
              className="mp-guardar"
              disabled={guardando || !limpiarPrecio(precioNuevo)}
            >
              {guardando ? "Guardando..." : "Guardar"}
            </button>
            <button
              type="button"
              disabled={guardando}
              onClick={() => setPrecioNuevo(null)}
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      <p className="mp-numeros">
        <span>{plural(producto.cantidadVistas ?? 0, "vista", "vistas")}</span>
        <span>
          {plural(
            producto.cantidadClicksWhatsapp ?? 0,
            "consulta",
            "consultas",
          )}
        </span>
      </p>

      <div className="mp-acciones">
        <button
          type="button"
          className="tv-btn tv-btn-borde"
          disabled={vendida}
          onClick={onEditar}
          aria-label={`Editar ${producto.nombre}`}
        >
          Editar
        </button>
        <button
          type="button"
          className="tv-btn tv-btn-borde mp-mas"
          aria-label="Más acciones"
          aria-haspopup="listbox"
          aria-expanded="false"
          onClick={abrirMenu}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <g fill="currentColor">
              <circle cx="5" cy="12" r="2" />
              <circle cx="12" cy="12" r="2" />
              <circle cx="19" cy="12" r="2" />
            </g>
          </svg>
        </button>
      </div>
    </li>
  );
};

export default FilaPublicacion;
