import React from "react";

import { useUsuario } from "../context/UsuarioContext";
import type { Categoria } from "../types/categoria";
import { iconoDeCategoria } from "../utils/publicacionVista";
import EnlaceGuardados from "./marketplace/EnlaceGuardados";
import Icono from "./marketplace/Icono";
import BotonTema from "../components/tema/BotonTema";
import Lista from "../propios/Lista";

interface CabeceraProps {
  busqueda: string;
  setBusqueda: (value: string) => void;
  categorias: Categoria[];
  /** Categorías que hoy tienen publicaciones: se muestran como accesos. */
  categoriasConPublicaciones: Categoria[];
  categoriaSeleccionada: Categoria | null;
  mostrandoMias: boolean;
  onSelectCategoria: (categoria: Categoria) => void;
  onCrearPublicacion: () => void;
  onAbrirMenu: () => void;
  onAnunciar: () => void;
}

const LOGO_TUVENDEDOR = "/logoTuVendedorDark.png";
export const AVATAR_POR_DEFECTO =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' fill='%23ffd02b'/%3E%3Ccircle cx='20' cy='15' r='7' fill='%231b1b1b'/%3E%3Cpath d='M6 40c0-10 6-15 14-15s14 5 14 15z' fill='%231b1b1b'/%3E%3C/svg%3E";

const Cabecera: React.FC<CabeceraProps> = ({
  busqueda,
  setBusqueda,
  categorias,
  categoriasConPublicaciones,
  categoriaSeleccionada,
  mostrandoMias,
  onSelectCategoria,
  onCrearPublicacion,
  onAbrirMenu,
  onAnunciar,
}) => {
  const { usuario, puedePublicar } = useUsuario();

  const abrirLogin = () => window.dispatchEvent(new Event("abrir-login"));

  const volverAlMarketplace = () => {
    window.dispatchEvent(new Event("cerrar-sidebar"));
    window.dispatchEvent(new CustomEvent("buscar-productos", { detail: "" }));
    window.scrollTo({ top: 0 });
  };

  const enTodo =
    !mostrandoMias && (!categoriaSeleccionada || categoriaSeleccionada.id === 0);

  const logo = (
    <img src={LOGO_TUVENDEDOR} alt="TuVendedor" width={83} height={50} />
  );

  const cuenta = usuario ? (
    <button
      type="button"
      className="tv-btn tv-btn-borde"
      onClick={onAbrirMenu}
      aria-label="Abrir mi menú"
    >
      <img
        className="tv-avatar"
        src={usuario.fotoUrl?.trim() || AVATAR_POR_DEFECTO}
        alt=""
      />
      <span className="tv-nombre-usuario">
        {usuario.nombreUsuario?.trim() || "Usuario"}
      </span>
      <Icono nombre="menu" tamano={20} />
    </button>
  ) : (
    <button type="button" className="tv-btn tv-btn-amarillo" onClick={abrirLogin}>
      Iniciar sesión
    </button>
  );

  return (
    <>
      <header className="tv-top">
        <div className="tv-ancho">
          <div className="tv-top-barra">
            <div className="tv-top-movil">
              <button
                type="button"
                className="tv-logo movil"
                onClick={volverAlMarketplace}
                aria-label="Ir al inicio de TuVendedor"
              >
                {logo}
              </button>
              <div className="tv-top-cuenta">
                <EnlaceGuardados />
                <BotonTema className="tv-tema" />
                {cuenta}
              </div>
            </div>

            <button
              type="button"
              className="tv-logo"
              onClick={volverAlMarketplace}
              aria-label="Ir al inicio de TuVendedor"
            >
              {logo}
            </button>

            <form
              className="tv-buscador"
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                (document.activeElement as HTMLElement | null)?.blur();
              }}
            >
              <label>
                <span>Qué buscás</span>
                <input
                  type="text"
                  inputMode="search"
                  enterKeyHint="search"
                  placeholder="Moto, terreno, auto"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                />
              </label>

              {busqueda && (
                <button
                  type="button"
                  className="tv-limpiar"
                  onClick={() => setBusqueda("")}
                  aria-label="Limpiar búsqueda"
                >
                  <Icono nombre="cerrar" tamano={16} />
                </button>
              )}

              <label>
                <span>Categoría</span>
                <Lista
                  value={categoriaSeleccionada?.id ?? 0}
                  onChange={(e) => {
                    const elegida = categorias.find(
                      (cat) => cat.id === Number(e.target.value),
                    );

                    if (elegida) onSelectCategoria(elegida);
                  }}
                >
                  {categorias.map((cat) => (
                    <option
                      key={cat.id}
                      value={cat.id}
                      data-icono={cat.icono}
                    >
                      {cat.id === 0 ? "Todas" : cat.nombre}
                    </option>
                  ))}
                </Lista>
              </label>

              <button type="submit" aria-label="Buscar">
                <Icono nombre="lupa" tamano={21} />
              </button>
            </form>

            <div className="tv-top-acciones">
              {puedePublicar && (
                <button
                  type="button"
                  className="tv-btn tv-btn-amarillo"
                  onClick={onCrearPublicacion}
                >
                  Publicar
                </button>
              )}
              <EnlaceGuardados />
              <BotonTema className="tv-tema" />
              {cuenta}
            </div>
          </div>

          <nav className="tv-rubros" aria-label="Categorías">
            <button
              type="button"
              aria-current={enTodo ? "page" : undefined}
              onClick={volverAlMarketplace}
            >
              <Icono nombre="casa" tamano={26} />
              Todo
            </button>

            {categoriasConPublicaciones.map((cat) => (
              <button
                key={cat.id}
                type="button"
                aria-current={
                  categoriaSeleccionada?.id === cat.id ? "page" : undefined
                }
                onClick={() => onSelectCategoria(cat)}
              >
                <Icono nombre={iconoDeCategoria(cat.nombre)} tamano={26} />
                {cat.nombre.replace("/", " y ")}
              </button>
            ))}

            <button type="button" onClick={onAbrirMenu}>
              <Icono nombre="categorias" tamano={26} />
              Más categorías
            </button>

            <button
              type="button"
              className="tv-rubro-final"
              onClick={onAnunciar}
            >
              <Icono nombre="megafono" tamano={26} />
              Anunciá tu negocio
            </button>
          </nav>
        </div>
      </header>

      <nav className="tv-tab" aria-label="Accesos">
        <button
          type="button"
          aria-current={enTodo ? "page" : undefined}
          onClick={volverAlMarketplace}
        >
          <Icono nombre="casa" tamano={25} />
          Inicio
        </button>

        <button type="button" onClick={onAbrirMenu}>
          <Icono nombre="categorias" tamano={25} />
          Categorías
        </button>

        <button
          type="button"
          className="publicar"
          onClick={puedePublicar ? onCrearPublicacion : usuario ? onAbrirMenu : abrirLogin}
          hidden={Boolean(usuario) && !puedePublicar}
        >
          <Icono nombre="mas" tamano={25} />
          Publicar
        </button>

        <button type="button" onClick={onAnunciar}>
          <Icono nombre="megafono" tamano={25} />
          Anunciar
        </button>

        <button type="button" onClick={usuario ? onAbrirMenu : abrirLogin}>
          <Icono nombre="usuario" tamano={25} />
          {usuario ? "Mi menú" : "Ingresar"}
        </button>
      </nav>
    </>
  );
};

export default Cabecera;
