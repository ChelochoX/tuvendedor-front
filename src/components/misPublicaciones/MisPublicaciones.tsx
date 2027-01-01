import React, { useEffect, useMemo, useState } from "react";

import Lista from "../../propios/Lista";
import type { Producto } from "../../types/producto";
import { normalizarCategoria } from "../../utils/categorias";
import { formatearPrecio } from "../../utils/publicacionVista";
import Icono from "../marketplace/Icono";
import ProductoCard from "../ProductoCard";
import { formatearPrecioVisual } from "../publicaciones/crear-publicacion/helpers";
import {
  contar,
  Filtros,
  filtrar,
  marcaDe,
  monedaDe,
  nombreMarca,
  Orden,
  ORDENES,
  REVISIONES,
  SIN_FILTROS,
} from "./filtros";
import "./misPublicaciones.css";

interface Props {
  productos: Producto[];
  onEditar: (producto: Producto) => void;
  onEliminado: (id: number) => void;
  onPublicar: () => void;
}

const CLAVE_FILTROS = "tuvendedor-mis-filtros";
const CLAVE_VISTA = "tuvendedor-mis-vista";

/* Los filtros duran mientras la pestaña esté abierta: se puede entrar a una
   publicación y volver sin perder la búsqueda. */
const leerFiltros = (): Filtros => {
  try {
    return {
      ...SIN_FILTROS,
      ...JSON.parse(sessionStorage.getItem(CLAVE_FILTROS) || "{}"),
    };
  } catch {
    return SIN_FILTROS;
  }
};

const leerVista = () => {
  try {
    return localStorage.getItem(CLAVE_VISTA) === "tarjetas"
      ? "tarjetas"
      : "lista";
  } catch {
    return "lista";
  }
};

const MisPublicaciones: React.FC<Props> = ({
  productos,
  onEditar,
  onEliminado,
  onPublicar,
}) => {
  const [guardados, setFiltros] = useState<Filtros>(leerFiltros);
  const [vista, setVista] = useState<"lista" | "tarjetas">(leerVista);
  const [abiertos, setAbiertos] = useState(false);

  const opciones = useMemo(() => {
    const categorias = contar(
      productos.map((p) => normalizarCategoria(p.categoria)),
    ).map(([clave, cantidad]) => ({
      clave,
      cantidad,
      nombre:
        productos
          .find((p) => normalizarCategoria(p.categoria) === clave)
          ?.categoria.trim()
          .replace("/", " y ") || clave,
    }));

    return {
      categorias,
      monedas: contar(productos.map(monedaDe)).map(([moneda]) => moneda),
      revisiones: REVISIONES.map(([clave, texto, cumple]) => ({
        clave,
        texto,
        cantidad: productos.filter(cumple).length,
      })).filter((revision) => revision.cantidad > 0),
    };
  }, [productos]);

  const marcas = useMemo(
    () =>
      contar(
        productos
          .filter(
            (p) =>
              !guardados.categoria ||
              normalizarCategoria(p.categoria) === guardados.categoria,
          )
          .map(marcaDe),
      ),
    [productos, guardados.categoria],
  );

  /* Un filtro que ya no tiene publicaciones (por ejemplo, se borró la última)
     se ignora, para no mostrar una lista vacía sin explicación. */
  const filtros = useMemo<Filtros>(
    () => ({
      ...guardados,
      categoria: opciones.categorias.some(
        (c) => c.clave === guardados.categoria,
      )
        ? guardados.categoria
        : "",
      marca: marcas.some(([marca]) => marca === guardados.marca)
        ? guardados.marca
        : "",
      mostrar: opciones.revisiones.some((r) => r.clave === guardados.mostrar)
        ? guardados.mostrar
        : "",
      moneda: opciones.monedas.includes(guardados.moneda)
        ? guardados.moneda
        : opciones.monedas[0] || "",
    }),
    [guardados, opciones, marcas],
  );

  const visibles = useMemo(
    () => filtrar(productos, filtros),
    [productos, filtros],
  );

  useEffect(() => {
    try {
      sessionStorage.setItem(CLAVE_FILTROS, JSON.stringify(guardados));
      localStorage.setItem(CLAVE_VISTA, vista);
    } catch {
      // Sin almacenamiento disponible: vale solo para esta visita.
    }
  }, [guardados, vista]);

  const cambiar = (cambios: Partial<Filtros>) =>
    setFiltros((previos) => ({ ...previos, ...cambios }));

  const limpiar = () => setFiltros({ ...SIN_FILTROS, orden: filtros.orden });

  const monto = (valor: string) =>
    formatearPrecio(Number(valor), filtros.moneda);

  const activos = [
    filtros.texto.trim() && {
      texto: `“${filtros.texto.trim()}”`,
      quitar: { texto: "" },
    },
    filtros.marca && {
      texto: nombreMarca(filtros.marca),
      quitar: { marca: "" },
    },
    filtros.desde && {
      texto: `Desde ${monto(filtros.desde)}`,
      quitar: { desde: "" },
    },
    filtros.hasta && {
      texto: `Hasta ${monto(filtros.hasta)}`,
      quitar: { hasta: "" },
    },
    filtros.mostrar && {
      texto: opciones.revisiones.find((r) => r.clave === filtros.mostrar)
        ?.texto,
      quitar: { mostrar: "" },
    },
  ].filter(Boolean) as { texto: string; quitar: Partial<Filtros> }[];

  const enPanel = activos.length - (filtros.texto.trim() ? 1 : 0);
  const rangoInvertido =
    filtros.desde &&
    filtros.hasta &&
    Number(filtros.desde) > Number(filtros.hasta);

  const campoMonto = (clave: "desde" | "hasta", etiqueta: string) => (
    <label className="mp-campo">
      <span>{etiqueta}</span>
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder={clave === "desde" ? "Mínimo" : "Máximo"}
        value={formatearPrecioVisual(filtros[clave])}
        onChange={(e) =>
          cambiar({ [clave]: e.target.value.replace(/\D/g, "").slice(0, 13) })
        }
      />
    </label>
  );

  if (productos.length === 0) {
    return (
      <section className="tv-ancho tv-sec mp">
        <div className="tv-cabecera-seccion">
          <h2>Mis publicaciones</h2>
        </div>
        <div className="tv-vacio">
          <p>Todavía no tenés publicaciones.</p>
          <button
            type="button"
            className="tv-btn tv-btn-amarillo"
            onClick={onPublicar}
          >
            Publicar
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="tv-ancho tv-sec mp">
      <div className="tv-cabecera-seccion">
        <h2>Mis publicaciones</h2>

        <div className="mp-vista" role="group" aria-label="Cómo verlas">
          {(
            [
              ["lista", "Lista", "lista"],
              ["tarjetas", "Tarjetas", "categorias"],
            ] as const
          ).map(([clave, texto, icono]) => (
            <button
              key={clave}
              type="button"
              aria-pressed={vista === clave}
              onClick={() => setVista(clave)}
            >
              <Icono nombre={icono} tamano={19} />
              <span>{texto}</span>
            </button>
          ))}
        </div>
      </div>

      {opciones.categorias.length > 1 && (
        <div className="mp-rubros" role="group" aria-label="Categoría">
          {[
            { clave: "", nombre: "Todas", cantidad: productos.length },
            ...opciones.categorias,
          ].map(({ clave, nombre, cantidad }) => (
            <button
              key={clave}
              type="button"
              aria-pressed={filtros.categoria === clave}
              onClick={() => cambiar({ categoria: clave, marca: "" })}
            >
              {nombre} <span>{cantidad}</span>
            </button>
          ))}
        </div>
      )}

      <div className="mp-barra">
        <div className="mp-campo mp-buscar">
          <Icono nombre="lupa" tamano={20} />
          <input
            type="text"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            aria-label="Buscar en mis publicaciones"
            placeholder="Buscar por nombre, modelo o precio"
            value={filtros.texto}
            onChange={(e) => cambiar({ texto: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
              if (e.key === "Escape") cambiar({ texto: "" });
            }}
          />
          {filtros.texto && (
            <button
              type="button"
              aria-label="Limpiar búsqueda"
              onClick={() => cambiar({ texto: "" })}
            >
              <Icono nombre="cerrar" tamano={17} />
            </button>
          )}
        </div>

        <button
          type="button"
          className="tv-btn tv-btn-borde mp-abrir"
          aria-expanded={abiertos}
          aria-controls="mp-filtros"
          onClick={() => setAbiertos((previo) => !previo)}
        >
          Filtros{enPanel > 0 && ` (${enPanel})`}
        </button>

        <div
          id="mp-filtros"
          className={`mp-filtros${abiertos ? " abiertos" : ""}`}
        >
          {marcas.length > 1 && (
            <label className="mp-campo">
              <span>Marca</span>
              <Lista
                value={filtros.marca}
                onChange={(e) => cambiar({ marca: e.target.value })}
              >
                <option value="">Todas</option>
                {marcas.map(([marca, cantidad]) => (
                  <option key={marca} value={marca}>
                    {`${nombreMarca(marca)} (${cantidad})`}
                  </option>
                ))}
              </Lista>
            </label>
          )}

          {opciones.monedas.length > 1 && (
            <label className="mp-campo">
              <span>Moneda</span>
              <Lista
                value={filtros.moneda}
                onChange={(e) => cambiar({ moneda: e.target.value })}
              >
                <option value="PYG">Guaraníes</option>
                <option value="USD">Dólares</option>
              </Lista>
            </label>
          )}

          <div className="mp-montos">
            {campoMonto("desde", "Precio desde")}
            {campoMonto("hasta", "Precio hasta")}
          </div>

          {opciones.revisiones.length > 0 && (
            <label className="mp-campo">
              <span>Mostrar</span>
              <Lista
                value={filtros.mostrar}
                onChange={(e) => cambiar({ mostrar: e.target.value })}
              >
                <option value="">Todas</option>
                {opciones.revisiones.map(({ clave, texto, cantidad }) => (
                  <option key={clave} value={clave}>
                    {`${texto} (${cantidad})`}
                  </option>
                ))}
              </Lista>
            </label>
          )}

          <label className="mp-campo">
            <span>Ordenar por</span>
            <Lista
              value={filtros.orden}
              onChange={(e) => cambiar({ orden: e.target.value as Orden })}
            >
              {ORDENES.map(([clave, texto]) => (
                <option key={clave} value={clave}>
                  {texto}
                </option>
              ))}
            </Lista>
          </label>
        </div>
      </div>

      <div className="mp-resultado">
        <p role="status">
          {visibles.length === productos.length
            ? `${productos.length} ${
                productos.length === 1 ? "publicación" : "publicaciones"
              }`
            : `${visibles.length} de ${productos.length} publicaciones`}
        </p>

        {activos.map(({ texto, quitar }) => (
          <button
            key={texto}
            type="button"
            className="mp-activo"
            aria-label={`Quitar filtro ${texto}`}
            onClick={() => cambiar(quitar)}
          >
            {texto}
            <Icono nombre="cerrar" tamano={14} />
          </button>
        ))}

        {activos.length > 1 && (
          <button type="button" className="mp-limpiar" onClick={limpiar}>
            Limpiar todo
          </button>
        )}
      </div>

      {visibles.length === 0 ? (
        <div className="tv-vacio">
          <p>
            {rangoInvertido
              ? "El precio desde es mayor que el precio hasta."
              : "Ninguna de tus publicaciones coincide con esa búsqueda."}
          </p>
          <button
            type="button"
            className="tv-btn tv-btn-borde"
            onClick={limpiar}
          >
            Limpiar filtros
          </button>
        </div>
      ) : React.createElement(
          vista === "lista" ? "ul" : "div",
          { className: vista === "lista" ? "mp-lista" : "tv-grilla" },
          visibles.map((p) => (
            <ProductoCard
              key={p.id}
              producto={p}
              onEditar={onEditar}
              onEliminado={onEliminado}
              mostrarAcciones
              variant={vista === "lista" ? "fila" : "compact"}
            />
          )),
        )}
    </section>
  );
};

export default MisPublicaciones;
