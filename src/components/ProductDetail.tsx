import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";

import { Producto } from "../types/producto";
import { obtenerPublicaciones } from "../api/publicacionesService";
import {
  registrarClickWhatsapp,
  registrarVistaPublicacion,
} from "../api/publicacionInteraccionesService";
import {
  registrarMetaMarketplaceContactoWhatsapp,
  registrarMetaMarketplaceViewContent,
} from "../utils/metaPixel";
import { buildProductoShareUrl } from "../config/appConfig";
import { generarMensajeConsultaWhatsapp } from "../utils/whatsappConsulta";
import {
  esVideo,
  formatearContador,
  formatearPrecio,
} from "../utils/publicacionVista";
import FilaProductos from "./marketplace/FilaProductos";
import EtiquetasPublicacion from "./marketplace/EtiquetasPublicacion";
import Icono from "./marketplace/Icono";
import MarcasPublicacion from "./marketplace/MarcasPublicacion";
import MediaPublicacion from "./marketplace/MediaPublicacion";
import VisorFotos from "./marketplace/VisorFotos";
import "../styles/marketplace.css";
import BotonTema from "../components/tema/BotonTema";

interface Props {
  producto: Producto;
  isFavorite: boolean;
  onToggleFavorite: () => void;
}

const obtenerUrlMedia = (media: any): string => {
  if (!media) return "";
  if (typeof media === "string") return media;
  return media.mainUrl || media.url || media.thumbUrl || "";
};

const obtenerThumbMedia = (media: any): string => {
  if (!media) return "";
  if (typeof media === "string") return media;
  return media.thumbUrl || media.mainUrl || media.url || "";
};

const obtenerPosterVideo = (media: any): string => {
  const url = obtenerUrlMedia(media);
  const thumb = obtenerThumbMedia(media);

  if (thumb && !esVideo(thumb)) {
    return thumb;
  }

  if (!url || !esVideo(url)) {
    return "";
  }

  const urlSinQuery = url.split("?")[0];

  /*
    Si es Cloudinary, generamos una imagen JPG del primer frame del video.
    Esto evita que la miniatura salga rota.
  */
  if (urlSinQuery.includes("/video/upload/")) {
    return urlSinQuery
      .replace(
        "/video/upload/",
        "/video/upload/so_0,w_300,h_220,c_fill,q_auto,f_jpg/",
      )
      .replace(/\.(mp4|mov|webm|avi|mkv)$/i, ".jpg");
  }

  return "";
};

const obtenerIniciales = (nombre?: string | null): string => {
  const limpio = nombre?.trim() || "TV";
  const partes = limpio.split(/\s+/).filter(Boolean);

  return partes
    .slice(0, 2)
    .map((parte) => parte[0])
    .join("")
    .toUpperCase();
};

const limpiarTituloParaVista = (titulo: string): string => {
  return titulo
    .replace(/^\s*promo\s*/i, "")
    .replace(/^\s*publicaci[oó]n\s*/i, "")
    .replace(/\s+/g, " ")
    .trim();
};

const obtenerSlugVendedor = (producto: Producto): string => {
  const origen: any = producto as any;
  const vendedor: any = producto.vendedor || {};

  const slug =
    vendedor.slug ||
    vendedor.Slug ||
    vendedor.slugVendedor ||
    vendedor.SlugVendedor ||
    origen.slugVendedor ||
    origen.SlugVendedor ||
    origen.vendedorSlug ||
    origen.VendedorSlug ||
    origen.perfilVendedorSlug ||
    origen.PerfilVendedorSlug ||
    origen.perfilVendedor?.slug ||
    origen.PerfilVendedor?.Slug ||
    origen.vendedor?.slug ||
    origen.Vendedor?.Slug ||
    "";

  return String(slug || "").trim();
};

const obtenerRubroVendedor = (producto: Producto): string => {
  const origen: any = producto as any;
  const vendedor: any = producto.vendedor || {};

  return (
    vendedor.rubro ||
    vendedor.Rubro ||
    origen.rubroVendedor ||
    origen.RubroVendedor ||
    origen.perfilVendedor?.rubro ||
    origen.PerfilVendedor?.Rubro ||
    origen.Vendedor?.rubro ||
    origen.Vendedor?.Rubro ||
    producto.categoria ||
    "Marketplace"
  );
};

const obtenerCiudadVendedor = (producto: Producto): string => {
  const origen: any = producto as any;
  const vendedor: any = producto.vendedor || {};

  return (
    vendedor.ciudadVisible ||
    vendedor.CiudadVisible ||
    vendedor.ciudad ||
    vendedor.Ciudad ||
    origen.ciudadVisibleVendedor ||
    origen.CiudadVisibleVendedor ||
    origen.perfilVendedor?.ciudadVisible ||
    origen.PerfilVendedor?.CiudadVisible ||
    origen.Vendedor?.ciudadVisible ||
    origen.Vendedor?.CiudadVisible ||
    producto.ubicacion ||
    "Ubicación no especificada"
  );
};

const obtenerCantidadPublicacionesVendedor = (producto: Producto): number => {
  const origen: any = producto as any;
  const vendedor: any = producto.vendedor || {};

  return Number(
    vendedor.cantidadPublicaciones ??
      vendedor.CantidadPublicaciones ??
      origen.cantidadPublicacionesVendedor ??
      origen.CantidadPublicacionesVendedor ??
      origen.perfilVendedor?.cantidadPublicaciones ??
      origen.PerfilVendedor?.CantidadPublicaciones ??
      origen.Vendedor?.cantidadPublicaciones ??
      origen.Vendedor?.CantidadPublicaciones ??
      0,
  );
};

const obtenerDestacadosRapidos = (producto: Producto): string[] => {
  const textoOriginal = `${producto.nombre || ""} ${producto.descripcion || ""} ${
    producto.categoria || ""
  } ${producto.ubicacion || ""}`;

  const texto = textoOriginal
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  const destacados: string[] = [];

  const agregar = (valor: string) => {
    const limpio = valor.trim();

    if (!limpio) return;

    const yaExiste = destacados.some(
      (item) => item.toLowerCase() === limpio.toLowerCase(),
    );

    if (!yaExiste && destacados.length < 5) {
      destacados.push(limpio);
    }
  };

  const esInmobiliario =
    texto.includes("inmueble") ||
    texto.includes("casa") ||
    texto.includes("departamento") ||
    texto.includes("duplex") ||
    texto.includes("terreno") ||
    texto.includes("lote") ||
    texto.includes("quinta") ||
    texto.includes("oficina") ||
    texto.includes("salon") ||
    texto.includes("local") ||
    texto.includes("alquiler") ||
    texto.includes("venta sobre");

  const esVehiculo =
    texto.includes("moto") ||
    texto.includes("vehiculo") ||
    texto.includes("auto") ||
    texto.includes("camioneta") ||
    texto.includes("kenton") ||
    texto.includes("yamaha") ||
    texto.includes("honda") ||
    texto.includes("cc");

  if (esInmobiliario) {
    if (texto.includes("duplex")) agregar("Dúplex");
    else if (texto.includes("casa")) agregar("Casa");
    else if (texto.includes("departamento")) agregar("Departamento");
    else if (texto.includes("terreno") || texto.includes("lote")) {
      agregar("Terreno / Lote");
    } else {
      agregar(producto.categoria || "Inmueble");
    }

    const matchM2 = textoOriginal.match(/(\d+(?:[.,]\d+)?)\s*m[²2]/i);
    if (matchM2?.[1]) {
      agregar(`${matchM2[1]} m²`);
    }

    const matchDormitorios = texto.match(
      /(\d+)\s*(dormitorio|habitacion|habitaciones)/i,
    );
    if (matchDormitorios?.[1]) {
      agregar(`${matchDormitorios[1]} dormitorios`);
    }

    const matchBanos = texto.match(/(\d+)\s*(bano|banos|baño|baños)/i);
    if (matchBanos?.[1]) {
      agregar(`${matchBanos[1]} baños`);
    }

    if (
      texto.includes("cochera") ||
      texto.includes("garage") ||
      texto.includes("garaje")
    ) {
      agregar("Con cochera");
    }

    if (producto.ubicacion) {
      agregar("Buena ubicación");
    }

    return destacados;
  }

  if (esVehiculo) {
    const matchCc = texto.match(/(\d{2,4})\s*cc/);
    if (matchCc?.[1]) agregar(`${matchCc[1]} cc`);

    if (texto.includes("freno") && texto.includes("disco")) {
      agregar("Freno a disco");
    }

    const matchTanque = texto.match(/tanque\D{0,12}(\d{1,2})\s*l/);
    if (matchTanque?.[1]) agregar(`Tanque ${matchTanque[1]} L`);

    if (texto.includes("doble proposito")) {
      agregar("Doble propósito");
    }

    if (texto.includes("ciudad") || texto.includes("ruta")) {
      agregar("Ciudad y ruta");
    }

    if (producto.categoria) agregar(producto.categoria);

    return destacados;
  }

  if (producto.categoria) agregar(producto.categoria);
  if (producto.ubicacion) agregar("Ubicación visible");
  if (producto.precio && producto.precio > 0) agregar("Precio publicado");
  if (producto.vendedor?.telefono) agregar("WhatsApp disponible");

  return destacados;
};

const esPublicacionInmobiliaria = (producto: Producto): boolean => {
  const texto = `${producto.nombre || ""} ${producto.categoria || ""} ${
    producto.descripcion || ""
  }`
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  return (
    texto.includes("inmueble") ||
    texto.includes("casa") ||
    texto.includes("departamento") ||
    texto.includes("duplex") ||
    texto.includes("terreno") ||
    texto.includes("lote") ||
    texto.includes("quinta") ||
    texto.includes("oficina") ||
    texto.includes("salon") ||
    texto.includes("local") ||
    texto.includes("alquiler") ||
    texto.includes("venta sobre")
  );
};

const obtenerEtiquetaPrecioPrincipal = (producto: Producto): string => {
  if (producto.mostrarBotonesCompra) {
    return "Precio contado";
  }

  if (esPublicacionInmobiliaria(producto)) {
    return "Precio de venta";
  }

  return "Precio publicado";
};

const ProductDetail: React.FC<Props> = ({
  producto,
  isFavorite,
  onToggleFavorite,
}) => {
  const navigate = useNavigate();

  const descripcionTexto = producto.descripcion?.trim() || "";
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [fotoVisible, setFotoVisible] = useState(0);
  const [visorAbierto, setVisorAbierto] = useState(false);
  const [relacionadas, setRelacionadas] = useState<Producto[]>([]);

  const imagenes = Array.isArray(producto.imagenes) ? producto.imagenes : [];
  const totalMedia = imagenes.length;
  const mediaActual = imagenes[selectedImageIndex];
  const currentUrl = obtenerUrlMedia(mediaActual);

  const tituloOriginal =
    producto.nombre?.trim() ||
    (producto as any).titulo?.trim() ||
    "Publicación disponible";

  const tituloProducto =
    limpiarTituloParaVista(tituloOriginal) || tituloOriginal;

  const vendedorNombre = producto.vendedor?.nombre || "Tu Vendedor";
  const vendedorAvatar = producto.vendedor?.avatar || "";
  const vendedorTelefono = producto.vendedor?.telefono || "";
  const rubroVendedor = obtenerRubroVendedor(producto);
  const ciudadVendedor = obtenerCiudadVendedor(producto);
  const slugVendedor = obtenerSlugVendedor(producto);
  const cantidadPublicaciones = obtenerCantidadPublicacionesVendedor(producto);
  const destacados = obtenerDestacadosRapidos(producto);

  const precioTexto = formatearPrecio(producto.precio, producto.moneda);
  const urlVitrina = slugVendedor ? `/vendedor/${slugVendedor}` : "";
  const etiquetaPrecioPrincipal = obtenerEtiquetaPrecioPrincipal(producto);

  const cuotas = useMemo(() => {
    return (
      producto.planCredito?.opciones?.map(
        (opcion) =>
          `${opcion.cuotas} cuotas de ${formatearPrecio(
            opcion.valorCuota,
            producto.moneda,
          )}`,
      ) || []
    );
  }, [producto.planCredito, producto.moneda]);

  useEffect(() => {
    if (!producto?.id) return;

    registrarVistaPublicacion(producto.id).catch((error) => {
      console.error("No se pudo registrar la vista de la publicación", error);
    });

    registrarMetaMarketplaceViewContent(producto);
  }, [producto?.id]);

  useEffect(() => {
    let cancelado = false;

    const cargarRelacionadas = async () => {
      try {
        const data = await obtenerPublicaciones();

        if (cancelado) return;

        const vendedorActual = producto.vendedor?.nombre?.trim().toLowerCase();
        const categoriaActual = producto.categoria?.trim().toLowerCase();

        const filtradas = data
          .filter((item) => item.id !== producto.id)
          .filter((item) => {
            const mismoVendedor =
              vendedorActual &&
              item.vendedor?.nombre?.trim().toLowerCase() === vendedorActual;

            const mismaCategoria =
              categoriaActual &&
              item.categoria?.trim().toLowerCase() === categoriaActual;

            return mismoVendedor || mismaCategoria;
          })
          .slice(0, 4);

        setRelacionadas(filtradas);
      } catch (error) {
        console.error(
          "No se pudieron cargar publicaciones relacionadas",
          error,
        );
        setRelacionadas([]);
      }
    };

    void cargarRelacionadas();

    return () => {
      cancelado = true;
    };
  }, [producto.id, producto.categoria, producto.vendedor?.nombre]);

  const handlePrevImage = () => {
    if (totalMedia === 0) return;

    setSelectedImageIndex((actual) =>
      actual === 0 ? totalMedia - 1 : actual - 1,
    );
  };

  const handleNextImage = () => {
    if (totalMedia === 0) return;

    setSelectedImageIndex((actual) =>
      actual === totalMedia - 1 ? 0 : actual + 1,
    );
  };

  const handleContactarVendedor = () => {
    const numeroCrudo = vendedorTelefono.trim();

    if (!numeroCrudo) {
      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "info",
        title: "El vendedor no configuró un número de WhatsApp.",
        background: "#111827",
        color: "#fff",
        showConfirmButton: false,
        timer: 2500,
      });

      return;
    }

    let numero = numeroCrudo.replace(/\D/g, "");

    if (numero.startsWith("0")) {
      numero = `595${numero.slice(1)}`;
    }

    if (!numero.startsWith("595")) {
      numero = `595${numero}`;
    }

    const mensaje = generarMensajeConsultaWhatsapp(
      {
        id: producto.id,
        titulo: tituloProducto,
        precioTexto: precioTexto,
      },
      slugVendedor,
    );

    registrarClickWhatsapp(producto.id).catch((error) => {
      console.error("No se pudo registrar el click de WhatsApp", error);
    });

    registrarMetaMarketplaceContactoWhatsapp(producto);

    window.open(
      `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`,
      "_blank",
      "noopener,noreferrer",
    );
  };

  const handleCompartir = async () => {
    const url = buildProductoShareUrl(producto.id, slugVendedor);

    try {
      if (navigator.share) {
        await navigator.share({
          title: tituloProducto,
          text: `Mirá esta publicación en Tu Vendedor: ${tituloProducto}`,
          url,
        });
        return;
      }

      await navigator.clipboard.writeText(url);

      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "success",
        title: "Link copiado",
        background: "#111827",
        color: "#fff",
        showConfirmButton: false,
        timer: 1800,
      });
    } catch {
      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "info",
        title: "No se pudo compartir la publicación.",
        background: "#111827",
        color: "#fff",
        showConfirmButton: false,
        timer: 1800,
      });
    }
  };

  const irAVitrina = () => {
    if (!urlVitrina) return;
    navigate(urlVitrina);
  };

  const barra = (
    <header className="tv-top">
      <div className="tv-ancho tv-ficha-barra">
        <button
          type="button"
          className="tv-logo movil"
          onClick={() => navigate("/")}
          aria-label="Ir al inicio de TuVendedor"
        >
          <img
            src="/logoTuVendedorDark.png"
            alt="TuVendedor"
            width={83}
            height={50}
          />
        </button>

        <div className="tv-ficha-barra-acciones">
          <button
            type="button"
            className="tv-btn tv-btn-borde"
            onClick={() => navigate("/")}
          >
            Ver todos los productos
          </button>

          <BotonTema className="tv-tema" />

          <button
            type="button"
            className="tv-menu-cerrar"
            onClick={() => navigate(-1)}
            aria-label="Volver"
          >
            <Icono nombre="cerrar" tamano={20} />
          </button>
        </div>
      </div>
    </header>
  );

  const sinFotos = totalMedia === 0 || !currentUrl;

  const cantidadMosaico = sinFotos ? 1 : totalMedia >= 5 ? 5 : totalMedia >= 3 ? 3 : totalMedia;

  const abrirVisor = (indice: number) => {
    setSelectedImageIndex(indice);
    setVisorAbierto(true);
  };

  const mostrarCuotas = producto.mostrarBotonesCompra && cuotas.length > 0;
  const favoritos = Number(producto.cantidadFavoritos ?? 0).toLocaleString(
    "es-PY",
  );

  return (
    <div className="tvm">
      {barra}

      <main className="tv-ancho tv-ficha-pagina">
        <h1 className="tv-ficha-titulo">{tituloProducto}</h1>

        <div className="tv-mosaico-contenedor">
          <div
            className={`tv-mosaico n${cantidadMosaico}`}
            onScroll={(e) =>
              setFotoVisible(
                Math.round(
                  e.currentTarget.scrollLeft /
                    Math.max(1, e.currentTarget.clientWidth),
                ),
              )
            }
          >
            {sinFotos && (
              <div className="tv-sin-fotos">
                <Icono nombre="imagen" tamano={56} />
                Esta publicación todavía no tiene fotos.
              </div>
            )}

            {imagenes.map((media, indice) => (
              <button
                key={`${obtenerUrlMedia(media)}-${indice}`}
                type="button"
                className={indice >= cantidadMosaico ? "solo-movil" : ""}
                onClick={() => abrirVisor(indice)}
                aria-label={`Ampliar foto ${indice + 1} de ${totalMedia}`}
              >
                <MediaPublicacion
                  url={obtenerUrlMedia(media)}
                  miniatura={
                    indice === 0 ? undefined : obtenerThumbMedia(media)
                  }
                  poster={obtenerPosterVideo(media)}
                  alt={`${tituloProducto}, foto ${indice + 1}`}
                  reproducir={indice === 0}
                />
              </button>
            ))}
          </div>

          <EtiquetasPublicacion producto={producto} />

          <MarcasPublicacion
            producto={producto}
            corazon={
              <button
                type="button"
                className="tv-fav"
                onClick={onToggleFavorite}
                aria-pressed={isFavorite}
                aria-label={`${favoritos} favoritos`}
                title={`${favoritos} favoritos`}
              >
                <Icono nombre="corazon" tamano={22} />
                <b>{formatearContador(Number(producto.cantidadFavoritos ?? 0))}</b>
              </button>
            }
          />

          {totalMedia > 1 && (
            <span className="tv-contador-fotos" aria-hidden="true">
              {fotoVisible + 1} / {totalMedia}
            </span>
          )}

          {!sinFotos && (
            <button
              type="button"
              className="tv-ver-fotos"
              onClick={() => abrirVisor(0)}
            >
              {totalMedia === 1 ? "Ampliar" : `Ver ${totalMedia} fotos`}
            </button>
          )}
        </div>

        <div className="tv-ficha">
          <aside className="tv-ficha-caja">
            <span className="tv-ficha-tipo">
              {producto.esDestacada ? "Publicación destacada" : "Publicación"}
            </span>

            {mostrarCuotas && (
              <>
                <h3>¿Preferís comprar en cuotas?</h3>
                {producto.planCredito!.opciones.map((opcion, indice) =>
                  indice === 0 ? (
                    <div key={indice}>
                      <big>
                        {formatearPrecio(opcion.valorCuota, producto.moneda)}
                      </big>
                      <br />
                      {opcion.cuotas} cuotas
                    </div>
                  ) : (
                    <div key={indice} className="tv-renglon">
                      <span>Otra opción</span>
                      <b>
                        {opcion.cuotas} x{" "}
                        {formatearPrecio(opcion.valorCuota, producto.moneda)}
                      </b>
                    </div>
                  ),
                )}
              </>
            )}

            {mostrarCuotas ? (
              <div className="tv-renglon">
                <span>{etiquetaPrecioPrincipal}</span>
                <b>{precioTexto}</b>
              </div>
            ) : (
              <div>
                <big>{precioTexto}</big>
                <br />
                {etiquetaPrecioPrincipal}
              </div>
            )}

            <button
              type="button"
              className="tv-btn tv-btn-whatsapp"
              onClick={handleContactarVendedor}
            >
              Consultar por WhatsApp
            </button>

            <button
              type="button"
              className="tv-btn tv-btn-borde"
              onClick={handleCompartir}
            >
              Compartir
            </button>

            <button
              type="button"
              className="tv-btn tv-btn-borde"
              onClick={onToggleFavorite}
              aria-pressed={isFavorite}
            >
              Guardar
            </button>
          </aside>

          <div className="tv-texto">
            <h2>{producto.ubicacion || "Ubicación no especificada"}</h2>

            {destacados.length > 0 && (
              <h3 className="tv-ficha-subtitulo">Resumen rápido</h3>
            )}

            {destacados.length > 0 && (
              <div className="tv-etiquetas">
                {destacados.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </div>
            )}

            <hr />

            <div className="tv-vendedor">
              {vendedorAvatar ? (
                <img src={vendedorAvatar} alt={vendedorNombre} />
              ) : (
                <i>{obtenerIniciales(vendedorNombre)}</i>
              )}

              <div>
                <b>
                  {vendedorNombre}
                  <span className="tv-verificado" role="img" aria-label="Verificado">
                    ✓
                  </span>
                </b>
                <span>{rubroVendedor}</span>
                <span>{ciudadVendedor}</span>
              </div>

              {urlVitrina && (
                <button
                  type="button"
                  className="tv-btn tv-btn-borde"
                  onClick={irAVitrina}
                >
                  Ver vitrina
                </button>
              )}
            </div>

            <div className="tv-vendedor-datos">
              <span>
                <Icono nombre="escudo" tamano={20} />
                Contacto directo
              </span>
              <span>
                <Icono nombre="caja" tamano={20} />
                {cantidadPublicaciones > 0
                  ? `${cantidadPublicaciones} publicaciones`
                  : "Más publicaciones"}
              </span>
            </div>

            {descripcionTexto && (
              <>
                <hr />
                <h2>Descripción</h2>
                <p>{descripcionTexto}</p>
              </>
            )}
          </div>
        </div>
      </main>

      <FilaProductos
        titulo="Más publicaciones del vendedor"
        productos={relacionadas}
        onVerTodos={urlVitrina ? irAVitrina : undefined}
      />

      <div className="tv-ficha-fija">
        <div>
          <b>{precioTexto}</b>
          <small>{etiquetaPrecioPrincipal}</small>
        </div>

        <button
          type="button"
          className="tv-btn tv-btn-whatsapp"
          onClick={handleContactarVendedor}
        >
          WhatsApp
        </button>
      </div>

      {visorAbierto && (
        <VisorFotos
          titulo={tituloProducto}
          indice={selectedImageIndex}
          medios={imagenes.map((media) => ({
            url: obtenerUrlMedia(media),
            miniatura: obtenerThumbMedia(media),
            poster: obtenerPosterVideo(media),
          }))}
          onAnterior={handlePrevImage}
          onSiguiente={handleNextImage}
          onElegir={setSelectedImageIndex}
          onCerrar={() => setVisorAbierto(false)}
        />
      )}
    </div>
  );
};

export default ProductDetail;
