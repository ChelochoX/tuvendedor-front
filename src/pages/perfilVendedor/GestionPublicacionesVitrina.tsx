import React, { useEffect, useRef, useState } from "react";
import Swal from "sweetalert2";
import { useLocation, useNavigate } from "react-router-dom";
import ProductoCard from "../../components/ProductoCard";
import CrearPublicacionModal from "../../components/publicaciones/CrearPublicacionModal";
import { obtenerMisPublicaciones } from "../../api/publicacionesService";
import { Producto } from "../../types/producto";
import { PublicacionEditable } from "../../types/publicacion.types";

interface Props {
  slug?: string | null;
  rubro?: string;
  ofreceDelivery?: boolean;
}

const mapearProductoAEditable = (producto: Producto): PublicacionEditable => {
  const planCreditoNormalizado = Array.isArray(producto.planCredito)
    ? producto.planCredito.map((plan: any) => ({
        cuotas: plan?.cuotas,
        valorCuota: plan?.valorCuota,
      }))
    : Array.isArray((producto.planCredito as any)?.opciones)
      ? (producto.planCredito as any).opciones.map((plan: any) => ({
          cuotas: plan?.cuotas,
          valorCuota: plan?.valorCuota,
        }))
      : [];

  const imagenesExistentes = Array.isArray(producto.imagenes)
    ? producto.imagenes.map((img: any) => ({
        mainUrl: img?.mainUrl || img?.url || "",
        thumbUrl: img?.thumbUrl || img?.mainUrl || img?.url || "",
      }))
    : [];

  return {
    id: producto.id,
    titulo: producto.nombre,
    descripcion: producto.descripcion,
    precio: producto.precio,
    moneda: producto.moneda ?? "PYG",
    categoria: producto.categoria,
    idModeloProducto: producto.idModeloProducto ?? null,
    codigoReferenciaModelo: producto.codigoReferenciaModelo ?? null,
    nombreModelo: producto.nombreModelo ?? null,
    marcaModelo: producto.marcaModelo ?? null,
    ubicacion: producto.ubicacion,
    canalPublicacion: producto.canalPublicacion ?? "VITRINA",
    mostrarBotonesCompra: producto.mostrarBotonesCompra,
    permiteDelivery: Boolean(producto.permiteDelivery),
    planCredito: planCreditoNormalizado,
    latitud: producto.latitud ?? null,

    longitud: producto.longitud ?? null,

    googleMapsUrl: producto.googleMapsUrl ?? null,
    imagenesExistentes,
  };
};

const GestionPublicacionesVitrina: React.FC<Props> = ({
  slug,
  rubro,
  ofreceDelivery = false,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const publicacionesRef = useRef<HTMLElement | null>(null);

  const [publicaciones, setPublicaciones] = useState<Producto[]>([]);
  const [cargando, setCargando] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [publicacionAEditar, setPublicacionAEditar] =
    useState<PublicacionEditable | null>(null);

  const cargarPublicaciones = async () => {
    try {
      setCargando(true);

      const data = await obtenerMisPublicaciones();

      setPublicaciones(
        data.filter(
          (producto) =>
            (producto.canalPublicacion || "MARKETPLACE").toUpperCase() ===
            "VITRINA",
        ),
      );
    } catch (error) {
      console.error("Error al cargar publicaciones de la vitrina:", error);

      Swal.fire({
        icon: "error",
        title: "No se pudo cargar",
        text: "No se pudieron obtener tus publicaciones.",
        background: "#ffffff",
        color: "#1b1b1b",
        confirmButtonColor: "#ffd02b",
      });
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarPublicaciones();
  }, []);

  useEffect(() => {
    const actualizar = async () => {
      await cargarPublicaciones();
    };

    window.addEventListener("actualizar-publicaciones", actualizar);

    return () => {
      window.removeEventListener("actualizar-publicaciones", actualizar);
    };
  }, []);

  useEffect(() => {
    if (location.hash !== "#publicaciones") return;

    const timer = window.setTimeout(() => {
      publicacionesRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 350);

    return () => window.clearTimeout(timer);
  }, [location.hash, cargando, publicaciones.length]);

  const handleEditar = (producto: Producto) => {
    setPublicacionAEditar(mapearProductoAEditable(producto));
    setModalOpen(true);
  };

  const handleVerDetalle = (producto: Producto) => {
    const slugSeguro = slug?.trim();

    if (!slugSeguro) {
      void Swal.fire({
        icon: "warning",
        title: "Falta el enlace de la vitrina",
        text: "Primero configurá el slug público de tu vitrina para abrir esta publicación.",
        background: "#ffffff",
        color: "#1b1b1b",
        confirmButtonColor: "#ffd02b",
      });

      return;
    }

    navigate(`/vendedor/${slugSeguro}?producto=${producto.id}`, {
      state: {
        returnTo: "/clientes/perfil-vendedor#publicaciones",
        origen: "gestion-vendedor",
      },
    });
  };

  const handleGuardado = async () => {
    setModalOpen(false);
    setPublicacionAEditar(null);

    await cargarPublicaciones();

    window.dispatchEvent(new Event("actualizar-publicaciones"));
  };

  return (
    <>
      <section
        id="publicaciones"
        ref={publicacionesRef}
        className="mt-8 scroll-mt-32 rounded-[28px] border border-neutral-200 bg-white p-5 shadow-sm"
      >
        <div className="mb-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7a5a00]">
            Gestión premium
          </p>

          <h3 className="mt-2 text-2xl font-semibold text-neutral-900">
            Tus publicaciones
          </h3>

          <p className="mt-1 text-sm text-neutral-600">
            Desde acá podés editar, eliminar, destacar y administrar tu
            catálogo.
          </p>
        </div>

        {cargando ? (
          <div className="flex items-center justify-center py-10 text-[#7a5a00]">
            Cargando publicaciones...
          </div>
        ) : publicaciones.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-neutral-200 bg-[#fafafa] px-6 py-10 text-center text-sm text-neutral-600">
            Todavía no tenés publicaciones cargadas en tu vitrina.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-[repeat(auto-fill,minmax(250px,1fr))]">
            {publicaciones.map((producto) => (
              <ProductoCard
                key={producto.id}
                producto={producto}
                onEditar={handleEditar}
                onVerDetalle={handleVerDetalle}
                onEliminado={(id: number) =>
                  setPublicaciones((prev) => prev.filter((x) => x.id !== id))
                }
                mostrarAcciones
                variant="compact"
              />
            ))}
          </div>
        )}
      </section>

      <CrearPublicacionModal
        abierto={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setPublicacionAEditar(null);
        }}
        onCreado={handleGuardado}
        onActualizada={handleGuardado}
        modo="perfil-vendedor"
        rubroVendedor={rubro}
        vendedorOfreceDelivery={ofreceDelivery}
        publicacionAEditar={publicacionAEditar}
      />
    </>
  );
};

export default GestionPublicacionesVitrina;
