import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  actualizarMiPerfilUsuario,
  obtenerMiPerfilUsuario,
} from "../../api/perfilUsuarioService";
import { obtenerCategorias } from "../../api/publicacionesService";
import { AVATAR_POR_DEFECTO } from "../../components/Cabecera";
import Icono from "../../components/marketplace/Icono";
import BotonTema from "../../components/tema/BotonTema";
import { useUsuario } from "../../context/UsuarioContext";
import { avisar, confirmar } from "../../propios/avisos";
import Lista from "../../propios/Lista";
import type {
  CambioFoto,
  DatosEditablesPerfil,
  MiPerfilUsuario,
} from "../../types/perfilUsuario.types";
import { prepararCategoriasMarketplace } from "../../utils/categorias";
import RecortarFoto from "./RecortarFoto";
import "../../styles/marketplace.css";
import "./miPerfil.css";

const aFormulario = (perfil: MiPerfilUsuario): DatosEditablesPerfil => ({
  nombreUsuario: perfil.nombreUsuario,
  telefono: perfil.telefono,
  ciudad: perfil.ciudad,
  direccion: perfil.direccion,
  nombreNegocio: perfil.nombreNegocio,
  ruc: perfil.ruc,
  rubro: perfil.rubro,
});

const MiPerfil: React.FC = () => {
  const navigate = useNavigate();
  const { puedePublicar } = useUsuario();

  const [estado, setEstado] = useState<
    "cargando" | "listo" | "sin-sesion" | "error"
  >("cargando");
  const [perfil, setPerfil] = useState<MiPerfilUsuario | null>(null);
  const [form, setForm] = useState<DatosEditablesPerfil | null>(null);
  const [foto, setFoto] = useState<CambioFoto>(null);
  const [aRecortar, setARecortar] = useState<File | null>(null);
  const [rubros, setRubros] = useState<string[]>([]);
  const [guardando, setGuardando] = useState(false);
  const [guardado, setGuardado] = useState(false);

  const cargar = useCallback(async () => {
    if (!localStorage.getItem("token")) {
      setEstado("sin-sesion");
      return;
    }

    setEstado("cargando");

    try {
      const datos = await obtenerMiPerfilUsuario();
      setPerfil(datos);
      setForm(aFormulario(datos));
      setEstado("listo");
    } catch (error: any) {
      setEstado(error?.response?.status === 401 ? "sin-sesion" : "error");
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const esVendedor = Boolean(perfil?.esVendedor);

  useEffect(() => {
    if (!esVendedor) return;

    obtenerCategorias()
      .then((categorias) =>
        setRubros(
          prepararCategoriasMarketplace(categorias)
            .filter((categoria) => categoria.id !== 0)
            .map((categoria) => categoria.nombre),
        ),
      )
      // Sin categorías la lista muestra solo el rubro actual.
      .catch(() => setRubros([]));
  }, [esVendedor]);

  const fotoNueva = useMemo(
    () => (foto instanceof File ? URL.createObjectURL(foto) : ""),
    [foto],
  );
  useEffect(
    () => () => {
      if (fotoNueva) URL.revokeObjectURL(fotoNueva);
    },
    [fotoNueva],
  );

  const hayCambios = Boolean(
    perfil &&
      form &&
      (foto || JSON.stringify(form) !== JSON.stringify(aFormulario(perfil))),
  );

  // Cerrar o recargar la pestaña no se puede frenar con un aviso propio, así
  // que solo se pregunta al salir desde la página.
  const volver = async () => {
    if (
      hayCambios &&
      !(await confirmar("¿Salir sin guardar? Los cambios que hiciste se pierden."))
    )
      return;

    navigate("/");
  };

  const cancelarRecorte = useCallback(() => setARecortar(null), []);

  const fotoIlegible = useCallback(() => {
    setARecortar(null);
    void avisar("No pudimos abrir esa foto. Probá con una imagen JPG o PNG.");
  }, []);

  const cambiar =
    (campo: keyof DatosEditablesPerfil) =>
    (evento: { target: { value: string } }) => {
      const { value } = evento.target;
      setGuardado(false);
      setForm((actual) => actual && { ...actual, [campo]: value });
    };

  const guardar = async (evento: React.FormEvent) => {
    evento.preventDefault();
    if (!form || !hayCambios || guardando) return;

    setGuardando(true);

    try {
      const datos = await actualizarMiPerfilUsuario(form, foto);

      setPerfil(datos);
      setForm(aFormulario(datos));
      setFoto(null);
      setGuardado(true);

      // El menú y la cabecera toman el nombre y la foto de acá.
      localStorage.setItem("usuario", datos.nombreUsuario);
      localStorage.setItem("fotoUrl", datos.fotoPerfil);
      window.dispatchEvent(new Event("usuario-actualizado"));
    } catch (error: any) {
      if (error?.response?.status === 401) {
        void avisar("Tu sesión se venció. Volvé a iniciar sesión para guardar.");
      } else {
        const esperado = error?.response?.status === 400;
        void avisar(
          (esperado && error.response.data?.Errors?.[0]) ||
            "No se pudieron guardar los cambios. Probá de nuevo en un momento.",
        );
      }
    } finally {
      setGuardando(false);
    }
  };

  const campo = (
    nombre: keyof DatosEditablesPerfil,
    etiqueta: string,
    opciones: React.InputHTMLAttributes<HTMLInputElement> & {
      ayuda?: string;
    } = {},
  ) => {
    const { ayuda, ...resto } = opciones;

    return (
      <label className="tv-perfil-campo">
        <span>{etiqueta}</span>
        <input
          type="text"
          value={form?.[nombre] ?? ""}
          onChange={cambiar(nombre)}
          {...resto}
        />
        {ayuda && <small>{ayuda}</small>}
      </label>
    );
  };

  /** Un dato que las publicaciones ya usan no se puede dejar en blanco. */
  const obligatorio = (nombre: keyof DatosEditablesPerfil) =>
    esVendedor && Boolean(perfil?.[nombre]);

  const mensaje = (titulo: string, texto: string, accion: React.ReactNode) => (
    <div className="tv-perfil-mensaje">
      <h1>{titulo}</h1>
      <p>{texto}</p>
      {accion}
    </div>
  );

  const contenido = () => {
    if (estado === "cargando")
      return (
        <p className="tv-perfil-mensaje" role="status">
          Cargando tu perfil…
        </p>
      );

    if (estado === "sin-sesion")
      return mensaje(
        "Iniciá sesión",
        "Para ver y cambiar tu perfil primero tenés que ingresar a tu cuenta.",
        <button
          type="button"
          className="tv-btn tv-btn-amarillo"
          onClick={() => navigate("/")}
        >
          Ir al inicio
        </button>,
      );

    if (estado === "error" || !perfil || !form)
      return mensaje(
        "No pudimos cargar tu perfil",
        "Tus datos están bien. Probá de nuevo en un momento.",
        <button
          type="button"
          className="tv-btn tv-btn-amarillo"
          onClick={() => void cargar()}
        >
          Probar de nuevo
        </button>,
      );

    const fotoGuardada = foto === "quitar" ? "" : perfil.fotoPerfil.trim();
    const fotoVisible = fotoNueva || fotoGuardada;
    const opcionesRubro =
      form.rubro && !rubros.includes(form.rubro)
        ? [form.rubro, ...rubros]
        : rubros;

    return (
      <form className="tv-perfil" onSubmit={guardar}>
        <section className="tv-perfil-quien" aria-label="Foto de perfil">
          <div className="tv-perfil-foto">
            <img
              src={fotoVisible || AVATAR_POR_DEFECTO}
              alt="Tu foto de perfil"
            />
          </div>

          <div className="tv-perfil-nombre">
            <h1>{form.nombreUsuario.trim() || "Tu nombre"}</h1>
            <p>{perfil.email}</p>
            <span className="tv-perfil-tipo">
              {esVendedor ? "Vendedor" : "Comprador"}
            </span>
          </div>

          <div className="tv-perfil-foto-acciones">
            <label className="tv-btn tv-btn-amarillo">
              <Icono nombre="imagen" tamano={20} />
              {fotoVisible ? "Cambiar foto" : "Subir foto"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(evento) => {
                  setARecortar(evento.target.files?.[0] ?? null);
                  // Permite volver a elegir el mismo archivo.
                  evento.target.value = "";
                }}
              />
            </label>
            {fotoVisible && (
              <button
                type="button"
                className="tv-btn tv-btn-borde"
                onClick={() => {
                  setGuardado(false);
                  setFoto(perfil.fotoPerfil.trim() ? "quitar" : null);
                }}
              >
                Quitar
              </button>
            )}
          </div>
        </section>

        <div className="tv-perfil-datos">
          <section className="tv-perfil-tarjeta">
            <h2>Tus datos</h2>
            <div className="tv-perfil-campos">
              {campo("nombreUsuario", "Nombre completo", {
                required: true,
                maxLength: 100,
              })}
              {campo("telefono", "Teléfono", {
                type: "tel",
                inputMode: "tel",
                maxLength: 20,
                required: obligatorio("telefono"),
                ayuda: esVendedor
                  ? "Es el contacto que usan tus publicaciones."
                  : undefined,
              })}
              {campo("ciudad", "Ciudad", { maxLength: 100 })}
              {campo("direccion", "Dirección", { maxLength: 200 })}
            </div>
          </section>

          {esVendedor && (
            <section className="tv-perfil-tarjeta">
              <h2>Tu negocio</h2>
              <div className="tv-perfil-campos">
                {campo("nombreNegocio", "Nombre del negocio", {
                  maxLength: 100,
                  required: obligatorio("nombreNegocio"),
                  ayuda: "Es el nombre que se ve en tus publicaciones.",
                })}
                {campo("ruc", "RUC", {
                  maxLength: 20,
                  required: obligatorio("ruc"),
                })}
                <div className="tv-perfil-campo">
                  <span>Rubro</span>
                  <Lista
                    aria-label="Rubro"
                    value={form.rubro}
                    onChange={cambiar("rubro")}
                  >
                    {!form.rubro && <option value="">Elegí un rubro</option>}
                    {opcionesRubro.map((rubro) => (
                      <option key={rubro} value={rubro}>
                        {rubro}
                      </option>
                    ))}
                  </Lista>
                </div>
              </div>

              {puedePublicar && (
                <button
                  type="button"
                  className="tv-perfil-enlace"
                  onClick={async () => {
                    if (
                      hayCambios &&
                      !(await confirmar(
                        "¿Salir sin guardar? Los cambios que hiciste se pierden.",
                      ))
                    )
                      return;
                    navigate("/clientes/perfil-vendedor");
                  }}
                >
                  <Icono nombre="vitrina" tamano={22} />
                  <span>
                    <b>Mi vitrina pública</b>
                    Portada, descripción, redes y delivery
                  </span>
                  <Icono nombre="derecha" tamano={18} />
                </button>
              )}
            </section>
          )}

          <section className="tv-perfil-tarjeta">
            <h2>Tu cuenta</h2>
            <dl className="tv-perfil-cuenta">
              <div>
                <dt>Correo</dt>
                <dd>{perfil.email || "Sin correo"}</dd>
              </div>
              {perfil.usuarioLogin && (
                <div>
                  <dt>Usuario</dt>
                  <dd>{perfil.usuarioLogin}</dd>
                </div>
              )}
            </dl>
            <p className="tv-perfil-nota">
              Con estos datos ingresás a TuVendedor, por eso no se cambian desde
              acá.
            </p>
          </section>
        </div>

        <div
          className="tv-perfil-guardar"
          data-visible={hayCambios || guardado || undefined}
        >
          <p role="status">
            {hayCambios
              ? "Tenés cambios sin guardar"
              : guardado
                ? "Listo, tus cambios se guardaron"
                : ""}
          </p>
          {hayCambios && (
            <>
              <button
                type="button"
                className="tv-btn tv-btn-borde"
                disabled={guardando}
                onClick={() => {
                  setForm(aFormulario(perfil));
                  setFoto(null);
                }}
              >
                Descartar
              </button>
              <button
                type="submit"
                className="tv-btn tv-btn-amarillo"
                disabled={guardando}
              >
                {guardando ? "Guardando…" : "Guardar cambios"}
              </button>
            </>
          )}
        </div>
      </form>
    );
  };

  return (
    <div className="tvm tv-perfil-pagina">
      <header className="tv-top">
        <div className="tv-ancho tv-perfil-barra">
          <button
            type="button"
            className="tv-menu-cerrar"
            onClick={() => void volver()}
            aria-label="Volver al inicio"
          >
            <Icono nombre="izquierda" tamano={22} />
          </button>
          <b>Mi perfil</b>
          <BotonTema className="tv-tema" />
        </div>
      </header>

      <main className="tv-ancho">{contenido()}</main>

      {aRecortar && (
        <RecortarFoto
          archivo={aRecortar}
          onListo={(nueva) => {
            setARecortar(null);
            setGuardado(false);
            setFoto(nueva);
          }}
          onCancelar={cancelarRecorte}
          onError={fotoIlegible}
        />
      )}
    </div>
  );
};

export default MiPerfil;
