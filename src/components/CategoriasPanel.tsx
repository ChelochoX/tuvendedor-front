// src/components/CategoriasPanel.tsx
import React, { useEffect, useState } from "react";
import { Categoria } from "../types/categoria";
import { useNavigate } from "react-router-dom";
import { useUsuario } from "../context/UsuarioContext";
import Swal from "sweetalert2";
import { enviarSugerencia as enviarSugerenciaService } from "../api/publicacionesService";
import SugerenciaModal from "./SugerenciaModal";
import Avatar from "./Avatar";
import Icono, { NombreIcono } from "./marketplace/Icono";
import { ADMIN_WHATSAPP } from "../config/comercialConfig";
import { construirLinkWhatsapp } from "../utils/whatsapp";
import { RUTA_GUARDADOS, useGuardados } from "../utils/guardados";
import BotonTema from "../components/tema/BotonTema";

interface Props {
  categorias: Categoria[];
  categoriaSeleccionada: Categoria | null;
  onSelect: (categoria: Categoria) => void;
  onCrearPublicacion: () => void;
  abierto: boolean;
  onCerrarSidebar?: () => void;
}

const CategoriasPanel: React.FC<Props> = ({
  categorias,
  categoriaSeleccionada,
  onSelect,
  onCrearPublicacion,
  abierto,
  onCerrarSidebar,
}) => {
  const navigate = useNavigate();

  const {
    usuario,
    cerrarSesion,
    esVisitante,
    puedePublicar,
    puedeVerClientes,
    esAdmin,
  } = useUsuario();

  const [abrirSugerencia, setAbrirSugerencia] = useState(false);

  const mensajeConsultaEspacios =
    "Hola, quiero consultar por espacios publicitarios en TuVendedor";

  const whatsappConsultaEspaciosUrl =
    construirLinkWhatsapp(ADMIN_WHATSAPP, mensajeConsultaEspacios) || "#";

  const enviarSugerencia = async (comentario: string) => {
    try {
      await enviarSugerenciaService(comentario);

      Swal.fire({
        title: "¡Gracias por tu aporte! 💛",
        text: "Tu sugerencia fue enviada correctamente.",
        icon: "success",
        confirmButtonColor: "#facc15",
      });
    } catch {
      Swal.fire({
        title: "Error",
        text: "No se pudo enviar la sugerencia.",
        icon: "error",
      });
    }
  };

  const irAMiPerfil = () => {
    navigate("/mi-perfil");
    onCerrarSidebar?.();
  };

  const irAMiVitrinaPublica = () => {
    navigate("/clientes/perfil-vendedor");
    onCerrarSidebar?.();
  };

  const irAGestionClientes = () => {
    navigate("/clientes");
    onCerrarSidebar?.();
  };

  const irAServiciosPremium = () => {
    navigate("/admin/servicios-premium");
    onCerrarSidebar?.();
  };

  const irABannersPublicitarios = () => {
    navigate("/admin/banners-publicitarios");
    onCerrarSidebar?.();
  };

  const irADashboardComercial = () => {
    navigate("/admin/dashboard-comercial");
    onCerrarSidebar?.();
  };

  const guardados = useGuardados();

  const verGuardados = () => {
    navigate(RUTA_GUARDADOS);
    onCerrarSidebar?.();
  };

  const verMisPublicaciones = () => {
    window.dispatchEvent(new Event("ver-mis-publicaciones"));
    onCerrarSidebar?.();
  };

  useEffect(() => {
    if (!abierto) return;

    const alPresionar = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCerrarSidebar?.();
    };

    const scrollPrevio = document.body.style.overflow;

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", alPresionar);

    return () => {
      document.body.style.overflow = scrollPrevio;
      window.removeEventListener("keydown", alPresionar);
    };
  }, [abierto, onCerrarSidebar]);

  const opcion = (icono: NombreIcono, texto: string, accion: () => void) => (
    <button type="button" className="tv-menu-opcion" onClick={accion}>
      <Icono nombre={icono} />
      {texto}
    </button>
  );

  return (
    <>
      {abierto && (
        <>
          <div className="tv-menu-fondo" onClick={onCerrarSidebar} />

          <aside className="tv-menu" role="dialog" aria-label="Menú">
            <div className="tv-menu-cabecera">
              {usuario ? (
                <button
                  type="button"
                  className="tv-menu-perfil"
                  onClick={irAMiPerfil}
                >
                  <Avatar url={usuario.fotoUrl} />
                  <span>
                    <b>{usuario.nombreUsuario || "Usuario"}</b>
                    Editar mi perfil
                  </span>
                </button>
              ) : (
                <div>
                  <b>Menú</b>
                </div>
              )}

              <button
                type="button"
                className="tv-menu-cerrar"
                onClick={onCerrarSidebar}
                aria-label="Cerrar menú"
              >
                <Icono nombre="cerrar" tamano={20} />
              </button>
            </div>

            {esVisitante && (
              <button
                type="button"
                className="tv-btn tv-btn-amarillo"
                style={{ width: "100%" }}
                onClick={() => {
                  onCerrarSidebar?.();
                  window.dispatchEvent(new Event("abrir-login"));
                }}
              >
                Iniciar sesión
              </button>
            )}

            {puedePublicar && (
              <button
                type="button"
                className="tv-btn tv-btn-amarillo"
                style={{ width: "100%" }}
                onClick={() => {
                  onCrearPublicacion();
                  onCerrarSidebar?.();
                }}
              >
                <Icono nombre="mas" tamano={20} />
                Crear publicación
              </button>
            )}

            {usuario && (
              <>
                <h3>Mi cuenta</h3>
                {opcion("usuario", "Mi perfil", irAMiPerfil)}
              </>
            )}

            {puedePublicar && (
              <>
                <h3>Mi negocio</h3>
                {opcion("lista", "Mis publicaciones", verMisPublicaciones)}
                {opcion("vitrina", "Mi vitrina pública", irAMiVitrinaPublica)}
              </>
            )}

            {(puedeVerClientes || esAdmin) && <h3>Gestión</h3>}
            {puedeVerClientes &&
              opcion("personas", "Gestionar Clientes", irAGestionClientes)}

            {esAdmin && (
              <>
                {opcion("grafico", "Dashboard comercial", irADashboardComercial)}
                {opcion("estrella", "Servicios Premium", irAServiciosPremium)}
                {opcion(
                  "imagen",
                  "Banners publicitarios",
                  irABannersPublicitarios,
                )}
              </>
            )}

            <h3>Tus guardados</h3>
            {opcion(
              "marcador",
              guardados.length
                ? `Ver guardados (${guardados.length})`
                : "Ver guardados",
              verGuardados,
            )}

            <h3>Apariencia</h3>
            <BotonTema className="tv-menu-opcion" conTexto tamano={24} />

            <h3>Categorías</h3>
            <div className="tv-menu-categorias">
              {categorias.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className="tv-menu-opcion"
                  aria-pressed={categoriaSeleccionada?.id === cat.id}
                  onClick={() => {
                    onSelect(cat);
                    onCerrarSidebar?.();
                  }}
                >
                  <span aria-hidden="true">{cat.icono}</span>
                  {cat.nombre}
                </button>
              ))}
            </div>

            <h3>Más</h3>
            {opcion("megafono", "Anunciá tu negocio", () => {
              window.open(
                whatsappConsultaEspaciosUrl,
                "_blank",
                "noopener,noreferrer",
              );
            })}
            {opcion("corazon", "Enviar sugerencia", () => {
              setAbrirSugerencia(true);
              onCerrarSidebar?.();
            })}
            {usuario &&
              opcion("salir", "Cerrar sesión", () => {
                cerrarSesion();
                onCerrarSidebar?.();
              })}

            <p className="tv-menu-pie">
              <a href="mailto:soporte@tuvendedor.com.py">
                soporte@tuvendedor.com.py
              </a>
              <br />
              Desarrollado por{" "}
              <a
                href="https://www.graciatech.com.py"
                target="_blank"
                rel="noreferrer"
              >
                Gracia Tech
              </a>
            </p>
          </aside>
        </>
      )}

      <SugerenciaModal
        abierto={abrirSugerencia}
        onClose={() => setAbrirSugerencia(false)}
        onEnviar={enviarSugerencia}
      />
    </>
  );
};

export default CategoriasPanel;
