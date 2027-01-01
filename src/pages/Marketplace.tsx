import React, {
  Fragment,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Cabecera from "../components/Cabecera";
import CategoriasPanel from "../components/CategoriasPanel";
import ProductoCard from "../components/ProductoCard";
import MisPublicaciones from "../components/misPublicaciones/MisPublicaciones";
import CarruselEspeciales from "../components/CarruselEspeciales";
import FilaProductos from "../components/marketplace/FilaProductos";
import PortadaPublica from "../components/marketplace/PortadaPublica";
import VenderMas from "../components/marketplace/VenderMas";
import CrearPublicacionModal from "../components/publicaciones/CrearPublicacionModal";
import LoginModal from "../components/auth/LoginModal";
import RegisterModal from "../components/auth/RegisterModal";
import CambiarClaveModal from "../components/auth/CambiarClaveModal";
import { BannerPublicidadCarousel } from "../components/banners/BannerPublicidadCarousel";

import { Producto } from "../types/producto";
import { Categoria } from "../types/categoria";
import { PublicacionEditable } from "../types/publicacion.types";
import PromocionBannersCTA from "../components/banners/PromocionBannersCTA";

import {
  obtenerPublicaciones,
  obtenerMisPublicaciones,
  obtenerCategorias,
} from "../api/publicacionesService";

import { useUsuario } from "../context/UsuarioContext";
import { useBannersHome } from "../hooks/useBannersHome";
import {
  normalizarCategoria,
  prepararCategoriasMarketplace,
} from "../utils/categorias";
import { esVideo, obtenerPrimeraCuota } from "../utils/publicacionVista";
import { construirLinkWhatsapp } from "../utils/whatsapp";
import { ADMIN_WHATSAPP } from "../config/comercialConfig";
import { conservarGuardados, useGuardados } from "../utils/guardados";
import "../styles/marketplace.css";

type DatosPreviosRegistro = {
  email?: string;
  nombre?: string;
  fotoUrl?: string;
  tipoLogin?: string;
  proveedor?: string;
  proveedorId?: string;
} | null;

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

    canalPublicacion: producto.canalPublicacion ?? "MARKETPLACE",

    mostrarBotonesCompra: producto.mostrarBotonesCompra,

    permiteDelivery: Boolean(producto.permiteDelivery),

    planCredito: planCreditoNormalizado,

    latitud: producto.latitud ?? null,

    longitud: producto.longitud ?? null,

    googleMapsUrl: producto.googleMapsUrl ?? null,

    imagenesExistentes,
  };
};

/* Con menos publicaciones que esto, un rubro no llena una fila. */
const MINIMO_FILA_PROPIA = 4;

const Marketplace: React.FC = () => {
  const [categoriaSeleccionada, setCategoriaSeleccionada] =
    useState<Categoria | null>(null);

  const [sidebarAbierto, setSidebarAbierto] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const [openLogin, setOpenLogin] = useState(false);
  const [openRegister, setOpenRegister] = useState(false);
  const [openRecuperar, setOpenRecuperar] = useState(false);

  const [publicacionAEditar, setPublicacionAEditar] =
    useState<PublicacionEditable | null>(null);

  const [datosPreviosRegistro, setDatosPreviosRegistro] =
    useState<DatosPreviosRegistro>(null);

  const [quierePublicar, setQuierePublicar] = useState(false);

  const [busqueda, setBusqueda] = useState("");
  const [productos, setProductos] = useState<Producto[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);

  /* Última lista completa: define qué categorías se muestran como accesos. */
  const [todas, setTodas] = useState<Producto[]>([]);

  const [cargando, setCargando] = useState(false);

  const { usuario, puedePublicar } = useUsuario();

  /* Guardados y Mis publicaciones tienen su propia dirección: anda el botón
     Atrás y, al volver de una publicación, se sigue en la misma lista. */
  const guardados = useGuardados();
  const navigate = useNavigate();
  const { search } = useLocation();
  const mostrarGuardados =
    new URLSearchParams(search).get("ver") === "guardados";
  const mostrarSoloMias =
    new URLSearchParams(search).get("ver") === "mis-publicaciones";

  const volverAPortada = useCallback(() => {
    if (new URLSearchParams(search).has("ver")) navigate("/");
  }, [navigate, search]);

  /*
    NUEVO:
    Consume GET /api/banners-publicitarios/home
    y separa los anuncios según su ubicación.
  */
  const { homeTop, homeInline } = useBannersHome();

  const productosEspeciales = mostrarGuardados
    ? []
    : productos.filter((p) => p.esTemporada);
  const productosNormales = productos.filter((p) => !p.esTemporada);

  const itemsEnGrid = mostrarGuardados
    ? guardados.flatMap((id) => productos.find((p) => p.id === id) ?? [])
    : productosNormales;

  const mostrarCarruselEspeciales =
    !mostrarSoloMias && productosEspeciales.length > 0;

  /*
    Los banners comerciales aparecen solamente en la vitrina pública.
    No se muestran dentro de "Mis publicaciones".
  */
  const mostrarBannersPublicitarios = !mostrarSoloMias && !mostrarGuardados;

  const enPortada =
    !mostrarSoloMias &&
    !mostrarGuardados &&
    !busqueda &&
    (!categoriaSeleccionada || categoriaSeleccionada.nombre === "Todos");

  const solicitudPublicaciones = useRef(0);
  const cargarPublicaciones = useCallback(async (silenciosa = false) => {
    const solicitud = ++solicitudPublicaciones.current;
    if (!silenciosa) setCargando(true);

    try {
      let data: Producto[] = [];

      if (mostrarSoloMias) {
        const propias = await obtenerMisPublicaciones();

        data = propias.filter(
          (producto) =>
            (producto.canalPublicacion || "MARKETPLACE").toUpperCase() ===
            "MARKETPLACE",
        );
      } else {
        const categoria =
          categoriaSeleccionada && categoriaSeleccionada.nombre !== "Todos"
            ? categoriaSeleccionada.nombre
            : undefined;

        data = await obtenerPublicaciones(categoria, busqueda || undefined);
      }

      if (solicitud === solicitudPublicaciones.current) {
        setProductos(data || []);

        if (
          !mostrarSoloMias &&
          !busqueda &&
          (!categoriaSeleccionada || categoriaSeleccionada.nombre === "Todos")
        ) {
          setTodas(data || []);
        }
      }
    } catch (error) {
      console.error("Error al obtener publicaciones:", error);
      if (!silenciosa && solicitud === solicitudPublicaciones.current) setProductos([]);
    } finally {
      if (solicitud === solicitudPublicaciones.current) setCargando(false);
    }
  }, [categoriaSeleccionada, busqueda, mostrarSoloMias]);

  useEffect(() => {
    const cargarCategorias = async () => {
      try {
        const data = await obtenerCategorias();

        setCategorias(prepararCategoriasMarketplace(data));
      } catch (error) {
        console.error("Error al cargar categorías:", error);
        setCategorias([{ id: 0, nombre: "Todos", icono: "🌐" }]);
      }
    };

    void cargarCategorias();
  }, []);

  useEffect(() => {
    void cargarPublicaciones();
  }, [cargarPublicaciones, usuario]);

  useEffect(() => {
    const handleAbrirLogin = () => setOpenLogin(true);

    window.addEventListener("abrir-login", handleAbrirLogin);

    return () => {
      window.removeEventListener("abrir-login", handleAbrirLogin);
    };
  }, []);

  useEffect(() => {
    const handleAbrirRecuperar = () => setOpenRecuperar(true);

    window.addEventListener("abrir-recuperar", handleAbrirRecuperar);

    return () => {
      window.removeEventListener("abrir-recuperar", handleAbrirRecuperar);
    };
  }, []);

  useEffect(() => {
    const handleLoginExitoso = () => {
      if (quierePublicar) {
        setModalOpen(true);
        setQuierePublicar(false);
      }
    };

    window.addEventListener("login-exitoso", handleLoginExitoso);

    return () => {
      window.removeEventListener("login-exitoso", handleLoginExitoso);
    };
  }, [quierePublicar]);

  useEffect(() => {
    const handleVerMisPublicaciones = () => {
      setCategoriaSeleccionada(null);
      setBusqueda("");
      navigate("/?ver=mis-publicaciones");
      window.scrollTo({ top: 0 });
    };

    window.addEventListener("ver-mis-publicaciones", handleVerMisPublicaciones);

    return () => {
      window.removeEventListener(
        "ver-mis-publicaciones",
        handleVerMisPublicaciones,
      );
    };
  }, [navigate]);

  useEffect(() => {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      const texto = customEvent.detail || "";

      setBusqueda(texto);
      setCategoriaSeleccionada(null);
      volverAPortada();
    };

    window.addEventListener("buscar-productos", handler as EventListener);

    return () => {
      window.removeEventListener("buscar-productos", handler as EventListener);
    };
  }, [volverAPortada]);

  useEffect(() => {
    const actualizar = () => {
      if (document.visibilityState === "visible") void cargarPublicaciones(true);
    };

    window.addEventListener("actualizar-publicaciones", actualizar);
    window.addEventListener("focus", actualizar);
    document.addEventListener("visibilitychange", actualizar);
    return () => {
      window.removeEventListener("actualizar-publicaciones", actualizar);
      window.removeEventListener("focus", actualizar);
      document.removeEventListener("visibilitychange", actualizar);
    };
  }, [cargarPublicaciones]);

  useEffect(() => {
    const toggle = () => setSidebarAbierto((prev) => !prev);

    const close = () => {
      setSidebarAbierto(false);
    };

    window.addEventListener("toggle-sidebar", toggle);
    window.addEventListener("cerrar-sidebar", close);

    return () => {
      window.removeEventListener("toggle-sidebar", toggle);
      window.removeEventListener("cerrar-sidebar", close);
    };
  }, []);

  /* Al entrar a guardados se parte de la lista completa. */
  useEffect(() => {
    if (!mostrarGuardados) return;

    setCategoriaSeleccionada(null);
    setBusqueda("");
    window.scrollTo({ top: 0 });
  }, [mostrarGuardados]);

  useEffect(() => {
    if (mostrarGuardados && todas.length > 0) {
      conservarGuardados(new Set(todas.map((p) => p.id)));
    }
  }, [mostrarGuardados, todas]);

  /* Si se entra directo a Mis publicaciones, los rubros de la cabecera
     necesitan igual la lista completa. */
  const faltanTodas = mostrarSoloMias && todas.length === 0;

  useEffect(() => {
    if (!faltanTodas) return;

    obtenerPublicaciones()
      .then(setTodas)
      .catch((error) => console.error("Error al cargar los rubros:", error));
  }, [faltanTodas]);

  const handleCrearPublicacion = () => {
    const token = localStorage.getItem("token");

    if (token) {
      setPublicacionAEditar(null);
      setModalOpen(true);
      return;
    }

    setQuierePublicar(true);
    setOpenLogin(true);
  };

  const handleEditarPublicacion = (producto: Producto) => {
    setPublicacionAEditar(mapearProductoAEditable(producto));
    setModalOpen(true);
  };

  const handlePublicacionGuardada = async () => {
    setModalOpen(false);
    setPublicacionAEditar(null);
    /* En silencio: la lista no se desarma y se sigue en el mismo lugar. */
    await cargarPublicaciones(true);
  };

  const seleccionarCategoria = (cat: Categoria) => {
    setCategoriaSeleccionada(cat);
    setSidebarAbierto(false);
    volverAPortada();
    window.scrollTo({ top: 0 });
  };

  const cerrarMenu = useCallback(() => setSidebarAbierto(false), []);

  const consultarEspacios = () => {
    window.open(
      construirLinkWhatsapp(
        ADMIN_WHATSAPP,
        "Hola, quiero consultar por espacios publicitarios en TuVendedor",
      ) || "#",
      "_blank",
      "noopener,noreferrer",
    );
  };

  /* Filas de la portada: solo ordenan y agrupan lo que ya devolvió la API. */
  const categoriasConPublicaciones = useMemo(() => {
    const cantidades = new Map<string, number>();

    todas.forEach((p) => {
      const clave = normalizarCategoria(p.categoria);

      cantidades.set(clave, (cantidades.get(clave) || 0) + 1);
    });

    const cantidad = (cat: Categoria) =>
      cantidades.get(normalizarCategoria(cat.nombre)) || 0;

    return categorias
      .filter((cat) => cat.id !== 0 && cantidad(cat) > 0)
      .sort((a, b) => cantidad(b) - cantidad(a))
      .slice(0, 6);
  }, [categorias, todas]);

  const filas = useMemo(() => {
    const disponibles = productos.filter((p) => p.estado !== "Vendido");

    const masVistas = [...disponibles]
      .sort((a, b) => (b.cantidadVistas ?? 0) - (a.cantidadVistas ?? 0))
      .slice(0, 12);

    const cuotasBajas = disponibles
      .map((producto) => ({ producto, cuota: obtenerPrimeraCuota(producto) }))
      .filter(
        ({ producto, cuota }) =>
          cuota &&
          cuota.valorCuota <= 400000 &&
          (producto.moneda || "PYG").toUpperCase() === "PYG",
      )
      .sort((a, b) => a.cuota!.valorCuota - b.cuota!.valorCuota)
      .map(({ producto }) => producto)
      .slice(0, 12);

    /* Las de temporada ya aparecen primeras, en el carrusel. */
    const destacadas = disponibles.filter(
      (p) => p.esDestacada && !p.esTemporada,
    );

    return { disponibles, destacadas, masVistas, cuotasBajas };
  }, [productos]);

  /* Una fila por rubro. Los rubros con pocas publicaciones comparten fila. */
  const filasPorRubro = useMemo(() => {
    const rubros = categoriasConPublicaciones
      .map((categoria) => ({
        categoria: categoria as Categoria | null,
        titulo: categoria.nombre.replace("/", " y "),
        productos: filas.disponibles
          .filter(
            (p) =>
              normalizarCategoria(p.categoria) ===
              normalizarCategoria(categoria.nombre),
          )
          .slice(0, 12),
      }))
      .filter((rubro) => rubro.productos.length > 0);

    const chicos = rubros.filter(
      (rubro) => rubro.productos.length < MINIMO_FILA_PROPIA,
    );

    if (chicos.length < 2) return rubros;

    return [
      ...rubros.filter((rubro) => !chicos.includes(rubro)),
      {
        categoria: null,
        titulo:
          chicos.length === 2
            ? chicos.map((rubro) => rubro.titulo).join(" y ")
            : "Más rubros",
        productos: chicos.flatMap((rubro) => rubro.productos),
      },
    ];
  }, [categoriasConPublicaciones, filas]);

  const bannerIntermedio = homeInline.length > 0 && (
    <div className="home__banner-inline">
      <BannerPublicidadCarousel
        banners={homeInline}
        ubicacion="HOME_INLINE"
        intervaloMs={4000}
      />
    </div>
  );

  const titulo = mostrarGuardados
    ? "Tus guardados"
    : busqueda
      ? `Resultados para “${busqueda}”`
      : enPortada
        ? "Todos los productos"
        : categoriaSeleccionada?.nombre;

  return (
    <>
      <div className="tvm">
        <Cabecera
          busqueda={busqueda}
          setBusqueda={(texto) => {
            setBusqueda(texto);
            volverAPortada();
          }}
          categorias={categorias}
          categoriasConPublicaciones={categoriasConPublicaciones}
          categoriaSeleccionada={categoriaSeleccionada}
          mostrandoMias={mostrarSoloMias || mostrarGuardados}
          onSelectCategoria={seleccionarCategoria}
          onCrearPublicacion={handleCrearPublicacion}
          onAbrirMenu={() => setSidebarAbierto(true)}
          onAnunciar={consultarEspacios}
        />

        <CategoriasPanel
          abierto={sidebarAbierto}
          categorias={categorias}
          categoriaSeleccionada={categoriaSeleccionada}
          onSelect={seleccionarCategoria}
          onCrearPublicacion={handleCrearPublicacion}
          onCerrarSidebar={cerrarMenu}
        />

        <main>
          {cargando ? (
            <div className="tv-cargando" role="status">
              <i />
              Cargando publicaciones...
            </div>
          ) : (
            <>
              {mostrarCarruselEspeciales ? (
                <CarruselEspeciales productos={productosEspeciales} />
              ) : (
                enPortada && (
                  <PortadaPublica
                    producto={
                      filas.masVistas.find((p) =>
                        p.imagenes?.some((img) => !esVideo(img.mainUrl)),
                      ) ?? filas.masVistas[0]
                    }
                    onExplorar={() =>
                      document
                        .getElementById("todas-las-publicaciones")
                        ?.scrollIntoView({ behavior: "smooth" })
                    }
                  />
                )
              )}

              {mostrarBannersPublicitarios && homeTop.length > 0 && (
                <section className="tv-ancho tv-sec">
                  <BannerPublicidadCarousel
                    banners={homeTop}
                    ubicacion="HOME_TOP"
                    intervaloMs={5000}
                  />
                </section>
              )}

              {enPortada && (
                <>
                  <FilaProductos
                    titulo="Publicaciones destacadas"
                    productos={filas.destacadas}
                  />

                  <FilaProductos
                    titulo="Lo más visto"
                    productos={filas.masVistas}
                  />

                  {homeTop.length === 0 && (
                    <section className="tv-ancho tv-sec">
                      <PromocionBannersCTA />
                    </section>
                  )}

                  {filasPorRubro.map((fila) => (
                    <FilaProductos
                      key={fila.titulo}
                      titulo={fila.titulo}
                      productos={fila.productos}
                      onVerTodos={
                        fila.categoria
                          ? () => seleccionarCategoria(fila.categoria!)
                          : undefined
                      }
                    />
                  ))}

                  {bannerIntermedio && (
                    <section className="tv-ancho tv-sec">
                      {bannerIntermedio}
                    </section>
                  )}

                  {filas.cuotasBajas.length >= 3 && (
                    <FilaProductos
                      titulo="Cuotas hasta Gs. 400.000"
                      productos={filas.cuotasBajas}
                    />
                  )}

                  <VenderMas onAnunciar={consultarEspacios} />
                </>
              )}

              {mostrarSoloMias ? (
                <MisPublicaciones
                  productos={productos}
                  onEditar={handleEditarPublicacion}
                  onEliminado={(id) =>
                    setProductos((prev) => prev.filter((x) => x.id !== id))
                  }
                  onPublicar={handleCrearPublicacion}
                />
              ) : (
                <section
                  className="tv-ancho tv-sec"
                  id="todas-las-publicaciones"
                >
                  <div className="tv-cabecera-seccion">
                    <h2>{titulo}</h2>

                    {!enPortada && (
                      <button
                        type="button"
                        className="tv-btn tv-btn-borde"
                        onClick={() => {
                          setCategoriaSeleccionada(null);
                          setBusqueda("");
                          volverAPortada();
                        }}
                      >
                        Ver todo
                      </button>
                    )}
                  </div>

                  {itemsEnGrid.length === 0 ? (
                    !mostrarCarruselEspeciales && (
                      <div className="tv-vacio">
                        {mostrarGuardados
                          ? "Todavía no guardaste publicaciones. Tocá el marcador en la que te guste y la vas a encontrar acá."
                          : "No hay publicaciones disponibles."}
                      </div>
                    )
                  ) : (
                    <div className="tv-grilla">
                      {itemsEnGrid.map((p, index) => (
                        <Fragment key={p.id}>
                          <ProductoCard producto={p} />

                          {/* En la portada, este banner va entre las filas. */}
                          {mostrarBannersPublicitarios &&
                            !enPortada &&
                            index === Math.min(5, itemsEnGrid.length - 1) &&
                            bannerIntermedio}
                        </Fragment>
                      ))}
                    </div>
                  )}
                </section>
              )}
            </>
          )}
        </main>

        <footer className="tv-ancho">
          <p>
            <b>TuVendedor</b>, tu mejor opción en ventas
            <br />
            soporte@tuvendedor.com.py · Desarrollado por Gracia Tech
          </p>
        </footer>
      </div>

      <CrearPublicacionModal
        abierto={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setPublicacionAEditar(null);
        }}
        onCreado={handlePublicacionGuardada}
        onActualizada={handlePublicacionGuardada}
        modo="marketplace"
        publicacionAEditar={publicacionAEditar}
        categorias={categorias.filter((c) => c.nombre !== "Todos")}
      />

      <LoginModal
        open={openLogin}
        onClose={() => setOpenLogin(false)}
        onSwitchToRegister={(datos?: any) => {
          setDatosPreviosRegistro(null);

          setTimeout(() => {
            setDatosPreviosRegistro(datos || null);
            setOpenLogin(false);
            setOpenRegister(true);
          }, 0);
        }}
      />

      <RegisterModal
        open={openRegister}
        onClose={() => setOpenRegister(false)}
        datosPrevios={datosPreviosRegistro}
      />

      <CambiarClaveModal
        open={openRecuperar}
        onClose={() => setOpenRecuperar(false)}
      />
    </>
  );
};

export default Marketplace;
