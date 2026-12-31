import React, {
  ChangeEvent,
  FormEvent,
  useEffect,
  useMemo,
  useState,
} from "react";
import { ArrowLeft, ImagePlus, Mail, Save } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";

import {
  obtenerMiPerfilVendedor,
  actualizarMiPerfilVendedor,
} from "../../api/perfilVendedorService";

import HerramientasPremiumVitrina from "../../components/perfilVendedor/HerramientasPremiumVitrina";
import GestionPublicacionesVitrina from "./GestionPublicacionesVitrina";
import VitrinaPremiumLanding from "./VitrinaPremiumLanding";
import PortadaPredeterminada from "../../components/perfilVendedor/PortadaPredeterminada";
import BotonTema from "../../components/tema/BotonTema";

interface MiPerfilVendedorForm {
  idVendedor?: number;
  idUsuario?: number;
  slug: string;
  nombreNegocio: string;
  nombreUsuario?: string;
  descripcion: string;
  bannerUrl?: string;
  fotoPerfil?: string;
  rubro: string;
  ciudadVisible: string;
  telefono?: string;
  whatsapp: string;
  email: string;
  instagramUrl: string;
  facebookUrl: string;
  esPerfilPublico: boolean;
  esPremium: boolean;
  mostrarTelefono: boolean;
  mostrarCorreo: boolean;
  ofreceDelivery: boolean;
  zonaDelivery: string;
  costoDelivery: string;
  tiempoEstimadoDelivery: string;
}

const estadoInicial: MiPerfilVendedorForm = {
  slug: "",
  nombreNegocio: "",
  nombreUsuario: "",
  descripcion: "",
  bannerUrl: "",
  fotoPerfil: "",
  rubro: "",
  ciudadVisible: "",
  telefono: "",
  whatsapp: "",
  email: "",
  instagramUrl: "",
  facebookUrl: "",
  esPerfilPublico: true,
  esPremium: false,
  mostrarTelefono: true,
  mostrarCorreo: true,
  ofreceDelivery: false,
  zonaDelivery: "",
  costoDelivery: "",
  tiempoEstimadoDelivery: "",
};

const MiPerfilVendedor: React.FC = () => {
  const navigate = useNavigate();

  const [form, setForm] = useState<MiPerfilVendedorForm>(estadoInicial);
  const [fotoPerfilArchivo, setFotoPerfilArchivo] = useState<File | null>(null);
  const [bannerArchivo, setBannerArchivo] = useState<File | null>(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const fotoPreview = useMemo(() => {
    if (fotoPerfilArchivo) return URL.createObjectURL(fotoPerfilArchivo);
    return form.fotoPerfil || "";
  }, [fotoPerfilArchivo, form.fotoPerfil]);

  const bannerPreview = useMemo(() => {
    if (bannerArchivo) return URL.createObjectURL(bannerArchivo);

    return form.bannerUrl?.trim() || "";
  }, [bannerArchivo, form.bannerUrl]);

  const esVideoBannerPreview =
    bannerArchivo?.type.startsWith("video/") ||
    /\.(mp4|webm|mov)(\?.*)?$/i.test(bannerPreview);

  const tieneBannerPreview = Boolean(bannerPreview);

  useEffect(() => {
    cargarPerfil();
  }, []);

  const cargarPerfil = async () => {
    try {
      setCargando(true);

      const data = await obtenerMiPerfilVendedor();

      setForm({
        idVendedor: data.idVendedor,
        idUsuario: data.idUsuario,
        slug: data.slug || "",
        nombreNegocio: data.nombreNegocio || "",
        nombreUsuario: data.nombreUsuario || "",
        descripcion: data.descripcion || "",
        bannerUrl: data.bannerUrl || "",
        fotoPerfil: data.fotoPerfil || "",
        rubro: data.rubro || "",
        ciudadVisible: data.ciudadVisible || "",
        telefono: data.telefono || "",
        whatsapp: data.whatsapp || "",
        email: data.correoContacto || data.email || "",
        instagramUrl: data.instagramUrl || "",
        facebookUrl: data.facebookUrl || "",
        esPerfilPublico: data.esPerfilPublico ?? true,
        esPremium: data.esPremium ?? false,
        mostrarTelefono: data.mostrarTelefono ?? true,
        mostrarCorreo: data.mostrarEmail ?? data.mostrarCorreo ?? true,
        ofreceDelivery: Boolean(data.ofreceDelivery ?? data.OfreceDelivery),
        zonaDelivery: data.zonaDelivery ?? data.ZonaDelivery ?? "",
        costoDelivery: data.costoDelivery ?? data.CostoDelivery ?? "",
        tiempoEstimadoDelivery:
          data.tiempoEstimadoDelivery ?? data.TiempoEstimadoDelivery ?? "",
      });
    } catch (error: any) {
      console.error("Error al cargar perfil vendedor:", error);

      Swal.fire({
        title: "No se pudo cargar tu vitrina",
        text:
          error?.response?.data?.Message ||
          error?.message ||
          "Ocurrió un error al obtener los datos del perfil.",
        icon: "error",
        confirmButtonColor: "#ffd02b",
      });
    } finally {
      setCargando(false);
    }
  };

  const actualizarCampo = <K extends keyof MiPerfilVendedorForm>(
    campo: K,
    valor: MiPerfilVendedorForm[K],
  ) => {
    setForm((prev) => ({
      ...prev,
      [campo]: valor,
    }));
  };

  const normalizarSlug = (valor: string) => {
    return valor
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9-]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
  };

  const handleSlugChange = (valor: string) => {
    actualizarCampo("slug", normalizarSlug(valor));
  };

  const handleFotoPerfilChange = (event: ChangeEvent<HTMLInputElement>) => {
    const archivo = event.target.files?.[0];
    if (!archivo) return;
    setFotoPerfilArchivo(archivo);
  };

  const handleBannerChange = (event: ChangeEvent<HTMLInputElement>) => {
    const archivo = event.target.files?.[0];
    if (!archivo) return;
    setBannerArchivo(archivo);
  };

  const validar = () => {
    if (!form.nombreNegocio.trim()) {
      return "Ingresá el nombre comercial de tu vitrina.";
    }

    if (!form.slug.trim()) {
      return "Ingresá el slug público de tu vitrina.";
    }

    if (!form.rubro.trim()) {
      return "Ingresá el rubro principal.";
    }

    if (!form.descripcion.trim()) {
      return "Ingresá una biografía o descripción comercial.";
    }

    return null;
  };

  const handleGuardar = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const error = validar();

    if (error) {
      Swal.fire({
        title: "Faltan datos",
        text: error,
        icon: "warning",
        confirmButtonColor: "#ffd02b",
      });

      return;
    }

    try {
      setGuardando(true);

      const formData = new FormData();

      formData.append("NombreNegocio", form.nombreNegocio);
      formData.append("Slug", form.slug);
      formData.append("Rubro", form.rubro);
      formData.append("CiudadVisible", form.ciudadVisible);
      formData.append("Descripcion", form.descripcion);
      formData.append("Whatsapp", form.whatsapp);
      formData.append("CorreoContacto", form.email);
      formData.append("InstagramUrl", form.instagramUrl);
      formData.append("FacebookUrl", form.facebookUrl);
      formData.append("EsPerfilPublico", String(form.esPerfilPublico));
      formData.append("MostrarTelefono", String(form.mostrarTelefono));
      formData.append("MostrarEmail", String(form.mostrarCorreo));
      formData.append("OfreceDelivery", String(form.ofreceDelivery));
      formData.append("ZonaDelivery", form.zonaDelivery || "");
      formData.append("CostoDelivery", form.costoDelivery || "");
      formData.append(
        "TiempoEstimadoDelivery",
        form.tiempoEstimadoDelivery || "",
      );

      if (fotoPerfilArchivo) {
        formData.append("FotoPerfil", fotoPerfilArchivo);
      }

      if (bannerArchivo) {
        formData.append("Banner", bannerArchivo);
      }

      await actualizarMiPerfilVendedor(formData);

      Swal.fire({
        title: "Vitrina actualizada",
        text: "Los cambios se guardaron correctamente.",
        icon: "success",
        confirmButtonColor: "#ffd02b",
      });

      setFotoPerfilArchivo(null);
      setBannerArchivo(null);

      await cargarPerfil();
    } catch (error: any) {
      console.error("Error al guardar perfil vendedor:", error);

      Swal.fire({
        title: "No se pudo guardar",
        text:
          error?.response?.data?.Errors?.[0] ||
          error?.response?.data?.Message ||
          error?.message ||
          "Ocurrió un error al actualizar la vitrina.",
        icon: "error",
        confirmButtonColor: "#ffd02b",
      });
    } finally {
      setGuardando(false);
    }
  };

  if (cargando) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f7f7] px-4 text-neutral-900">
        <div className="rounded-3xl border border-neutral-200 bg-[#fafafa] px-5 py-4 text-center shadow-sm sm:px-6 sm:py-5">
          <p className="text-sm font-bold text-[#7a5a00]">
            Cargando tu vitrina...
          </p>
          <p className="mt-1 text-xs text-neutral-600">
            Estamos preparando tu panel premium.
          </p>
        </div>
      </div>
    );
  }

  if (!form.esPremium) {
    return (
      <VitrinaPremiumLanding
        idVendedor={form.idVendedor}
        nombreNegocio={form.nombreNegocio}
        requiereRegularizacion={form.esPerfilPublico}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f7f7] px-3 py-4 pb-32 text-neutral-900 sm:px-6 sm:py-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-4 sm:mb-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="inline-flex items-center gap-2 rounded-full bg-neutral-100 px-4 py-2 text-xs font-bold text-neutral-900 transition hover:bg-yellow-400 hover:text-black sm:px-5 sm:text-sm"
          >
            <ArrowLeft size={15} />
            Volver al marketplace
          </button>
          <BotonTema />
        </div>

        <section className="overflow-hidden rounded-[26px] border border-neutral-200 bg-white shadow-sm sm:rounded-3xl">
          <div className="relative min-h-[220px] overflow-hidden sm:min-h-[255px]">
            {bannerPreview ? (
              esVideoBannerPreview ? (
                <video
                  src={bannerPreview}
                  autoPlay
                  muted
                  loop
                  playsInline
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : (
                <div
                  className="absolute inset-0 bg-cover bg-center"
                  style={{
                    backgroundImage: `url(${bannerPreview})`,
                  }}
                />
              )
            ) : (
              <PortadaPredeterminada />
            )}

            <div className="relative z-10 flex min-h-[220px] flex-col justify-between p-4 sm:min-h-[255px] sm:p-7">
              <div className="w-fit rounded-2xl bg-white/95 p-4 sm:p-5">
                <p className="text-xs font-black uppercase tracking-wide text-[#7a5a00] sm:text-sm">
                  Perfil público del vendedor
                </p>

                <h1 className="mt-2 text-3xl font-black leading-tight sm:text-4xl">
                  Mi vitrina pública
                </h1>

                <p className="mt-2 max-w-2xl text-xs leading-relaxed text-neutral-900 sm:text-sm">
                  Editá cómo se ve tu perfil comercial para los visitantes:
                  portada, foto, biografía, redes, WhatsApp, correo y
                  visibilidad.
                </p>
              </div>

              <div className="mt-5 flex w-fit max-w-full items-center gap-3 rounded-2xl bg-white/95 p-3 sm:mt-6 sm:gap-4">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm sm:h-28 sm:w-28 sm:rounded-3xl">
                  {fotoPreview ? (
                    <img
                      src={fotoPreview}
                      alt={form.nombreNegocio}
                      className="h-full w-full object-cover object-center"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-neutral-100 text-[11px] text-neutral-600">
                      Sin foto
                    </div>
                  )}
                </div>

                <div className="min-w-0 pb-1">
                  <h2 className="truncate text-xl font-black sm:text-2xl">
                    {form.nombreNegocio || "Nombre comercial"}
                  </h2>

                  <p className="mt-1 text-xs text-neutral-800 sm:text-sm">
                    {form.rubro || "Rubro"} ·{" "}
                    {form.ciudadVisible || "Ciudad visible"}
                  </p>

                  <div className="mt-2 flex flex-wrap gap-2 sm:mt-3">
                    {form.esPremium && (
                      <span className="rounded-full bg-yellow-400 px-3 py-1 text-[11px] font-black text-black sm:px-4 sm:text-xs">
                        Premium
                      </span>
                    )}

                    {form.esPerfilPublico && (
                      <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-black text-emerald-800 sm:px-4 sm:text-xs">
                        Perfil visible
                      </span>
                    )}

                    {form.mostrarCorreo && (
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-[11px] font-black text-blue-800 sm:px-4 sm:text-xs">
                        Correo visible
                      </span>
                    )}

                    {form.ofreceDelivery && (
                      <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-black text-emerald-800 sm:px-4 sm:text-xs">
                        🛵 Delivery activo
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-neutral-200 p-4 sm:p-7">
            {form.slug && (
              <div className="mb-5 sm:mb-6">
                <HerramientasPremiumVitrina
                  slug={form.slug}
                  rubro={form.rubro}
                  nombreNegocio={form.nombreNegocio}
                  descripcion={form.descripcion}
                  ciudadVisible={form.ciudadVisible}
                  ofreceDelivery={form.ofreceDelivery}
                  onPublicacionCreada={() => {
                    window.dispatchEvent(new Event("actualizar-publicaciones"));

                    Swal.fire({
                      title: "Producto agregado",
                      text: "Ya podés verlo en tu vitrina pública.",
                      icon: "success",
                      confirmButtonColor: "#ffd02b",
                      background: "#ffffff",
                      color: "#1b1b1b",
                    });
                  }}
                />
              </div>
            )}

            <form
              onSubmit={handleGuardar}
              className="grid gap-5 lg:grid-cols-[1fr_360px] lg:gap-6"
            >
              <div className="space-y-5 sm:space-y-6">
                <section className="rounded-[24px] border border-neutral-200 bg-[#fafafa] p-4 sm:rounded-3xl sm:p-5">
                  <h3 className="text-lg font-black text-neutral-900 sm:text-xl">
                    Datos comerciales
                  </h3>

                  <div className="mt-4 grid gap-3 sm:mt-5 md:grid-cols-2 md:gap-4">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-neutral-800 sm:mb-2 sm:text-sm">
                        Nombre comercial
                      </label>
                      <input
                        value={form.nombreNegocio}
                        onChange={(e) =>
                          actualizarCampo("nombreNegocio", e.target.value)
                        }
                        className="w-full rounded-2xl border border-neutral-200 bg-white px-4 py-2.5 text-sm text-neutral-900 outline-none transition focus:border-neutral-900 sm:py-3"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-neutral-800 sm:mb-2 sm:text-sm">
                        Slug público
                      </label>
                      <input
                        value={form.slug}
                        onChange={(e) => handleSlugChange(e.target.value)}
                        className="w-full rounded-2xl border border-neutral-200 bg-white px-4 py-2.5 text-sm text-neutral-900 outline-none transition focus:border-neutral-900 sm:py-3"
                      />
                      <p className="mt-1 text-[11px] text-neutral-600 sm:text-xs">
                        URL: /vendedor/{form.slug || "mi-vitrina"}
                      </p>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-neutral-800 sm:mb-2 sm:text-sm">
                        Rubro
                      </label>
                      <input
                        value={form.rubro}
                        onChange={(e) =>
                          actualizarCampo("rubro", e.target.value)
                        }
                        className="w-full rounded-2xl border border-neutral-200 bg-white px-4 py-2.5 text-sm text-neutral-900 outline-none transition focus:border-neutral-900 sm:py-3"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-neutral-800 sm:mb-2 sm:text-sm">
                        Ciudad visible
                      </label>
                      <input
                        value={form.ciudadVisible}
                        onChange={(e) =>
                          actualizarCampo("ciudadVisible", e.target.value)
                        }
                        className="w-full rounded-2xl border border-neutral-200 bg-white px-4 py-2.5 text-sm text-neutral-900 outline-none transition focus:border-neutral-900 sm:py-3"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="mb-1.5 block text-xs font-semibold text-neutral-800 sm:mb-2 sm:text-sm">
                        Biografía / descripción
                      </label>
                      <textarea
                        value={form.descripcion}
                        onChange={(e) =>
                          actualizarCampo("descripcion", e.target.value)
                        }
                        rows={4}
                        className="scroll-elegante w-full resize-none rounded-2xl border border-neutral-200 bg-white px-4 py-2.5 text-sm leading-6 text-neutral-900 outline-none transition focus:border-neutral-900 sm:py-3"
                      />
                    </div>
                  </div>
                </section>

                <section className="rounded-[24px] border border-neutral-200 bg-[#fafafa] p-4 sm:rounded-3xl sm:p-5">
                  <h3 className="text-lg font-black text-neutral-900 sm:text-xl">
                    Contacto y redes
                  </h3>

                  <div className="mt-4 grid gap-3 sm:mt-5 md:grid-cols-2 md:gap-4">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-neutral-800 sm:mb-2 sm:text-sm">
                        WhatsApp
                      </label>
                      <input
                        value={form.whatsapp}
                        onChange={(e) =>
                          actualizarCampo("whatsapp", e.target.value)
                        }
                        className="w-full rounded-2xl border border-neutral-200 bg-white px-4 py-2.5 text-sm text-neutral-900 outline-none transition focus:border-neutral-900 sm:py-3"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-neutral-800 sm:mb-2 sm:text-sm">
                        <Mail size={14} />
                        Correo de contacto
                      </label>
                      <input
                        value={form.email}
                        onChange={(e) =>
                          actualizarCampo("email", e.target.value)
                        }
                        className="w-full rounded-2xl border border-neutral-200 bg-white px-4 py-2.5 text-sm text-neutral-900 outline-none transition focus:border-neutral-900 sm:py-3"
                      />
                      <p className="mt-1 text-[11px] text-neutral-600 sm:text-xs">
                        Este correo puede ser distinto al correo de inicio de
                        sesión.
                      </p>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-neutral-800 sm:mb-2 sm:text-sm">
                        Instagram
                      </label>
                      <input
                        value={form.instagramUrl}
                        onChange={(e) =>
                          actualizarCampo("instagramUrl", e.target.value)
                        }
                        className="w-full rounded-2xl border border-neutral-200 bg-white px-4 py-2.5 text-sm text-neutral-900 outline-none transition focus:border-neutral-900 sm:py-3"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-neutral-800 sm:mb-2 sm:text-sm">
                        Facebook
                      </label>
                      <input
                        value={form.facebookUrl}
                        onChange={(e) =>
                          actualizarCampo("facebookUrl", e.target.value)
                        }
                        className="w-full rounded-2xl border border-neutral-200 bg-white px-4 py-2.5 text-sm text-neutral-900 outline-none transition focus:border-neutral-900 sm:py-3"
                      />
                    </div>
                  </div>
                </section>

                <section className="rounded-[24px] border border-neutral-200 bg-[#fafafa] p-4 sm:rounded-3xl sm:p-5">
                  <div className="mb-4">
                    <p className="text-[11px] font-black uppercase tracking-[0.18em] text-emerald-700">
                      Delivery del negocio
                    </p>
                    <h3 className="mt-1 text-lg font-black text-neutral-900 sm:text-xl">
                      Servicio de entrega
                    </h3>
                    <p className="mt-1 text-xs leading-5 text-neutral-600 sm:text-sm">
                      Activá esta opción si tu negocio puede enviar productos a
                      domicilio. Luego cada publicación podrá marcarse como
                      disponible para delivery.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const nuevoValor = !form.ofreceDelivery;

                      setForm((actual) => ({
                        ...actual,
                        ofreceDelivery: nuevoValor,
                        zonaDelivery: nuevoValor ? actual.zonaDelivery : "",
                        costoDelivery: nuevoValor ? actual.costoDelivery : "",
                        tiempoEstimadoDelivery: nuevoValor
                          ? actual.tiempoEstimadoDelivery
                          : "",
                      }));
                    }}
                    className={`flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition ${
                      form.ofreceDelivery
                        ? "border-emerald-200 bg-emerald-50"
                        : "border-neutral-200 bg-white hover:border-emerald-200 hover:bg-emerald-50"
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-xs font-black ${
                        form.ofreceDelivery
                          ? "border-green-300 bg-green-400 text-black"
                          : "border-neutral-200 bg-white text-transparent"
                      }`}
                    >
                      ✓
                    </span>

                    <span>
                      <span className="block text-sm font-black text-neutral-900">
                        🛵 Mi negocio ofrece delivery
                      </span>
                      <span className="mt-1 block text-xs leading-5 text-neutral-600">
                        En tu vitrina pública se mostrará “Delivery disponible”.
                        Los productos marcados para delivery podrán agregarse al
                        pedido y el cliente podrá enviar su ubicación por
                        WhatsApp.
                      </span>
                    </span>
                  </button>

                  {form.ofreceDelivery && (
                    <div className="mt-4 grid gap-3 md:grid-cols-3">
                      <input
                        value={form.zonaDelivery}
                        onChange={(e) =>
                          actualizarCampo("zonaDelivery", e.target.value)
                        }
                        className="rounded-2xl border border-neutral-200 bg-white px-4 py-3 text-sm text-neutral-900 outline-none placeholder:text-neutral-600 focus:border-neutral-900"
                        placeholder="Zona de delivery"
                      />

                      <input
                        value={form.costoDelivery}
                        onChange={(e) =>
                          actualizarCampo("costoDelivery", e.target.value)
                        }
                        className="rounded-2xl border border-neutral-200 bg-white px-4 py-3 text-sm text-neutral-900 outline-none placeholder:text-neutral-600 focus:border-neutral-900"
                        placeholder="Costo: A coordinar"
                      />

                      <input
                        value={form.tiempoEstimadoDelivery}
                        onChange={(e) =>
                          actualizarCampo(
                            "tiempoEstimadoDelivery",
                            e.target.value,
                          )
                        }
                        className="rounded-2xl border border-neutral-200 bg-white px-4 py-3 text-sm text-neutral-900 outline-none placeholder:text-neutral-600 focus:border-neutral-900"
                        placeholder="Tiempo estimado"
                      />
                    </div>
                  )}
                </section>
              </div>

              <aside className="space-y-5 sm:space-y-6">
                <section className="rounded-[24px] border border-neutral-200 bg-[#fafafa] p-4 sm:rounded-3xl sm:p-5">
                  <h3 className="flex items-center gap-2 text-lg font-black text-neutral-900 sm:text-xl">
                    <ImagePlus size={18} />
                    Foto y portada
                  </h3>

                  <div className="mt-4 space-y-4 sm:mt-5 sm:space-y-5">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-neutral-800 sm:mb-2 sm:text-sm">
                        Foto de perfil
                      </label>

                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-yellow-400 px-4 py-2 text-xs font-black text-black transition hover:bg-yellow-300 sm:px-5 sm:text-sm">
                        Elegir archivo
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleFotoPerfilChange}
                        />
                      </label>

                      <span className="ml-2 text-[11px] text-neutral-600 sm:ml-3 sm:text-xs">
                        {fotoPerfilArchivo?.name || "No se seleccionó archivo"}
                      </span>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-neutral-800 sm:mb-2 sm:text-sm">
                        Banner / portada
                      </label>

                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-yellow-400 px-4 py-2 text-xs font-black text-black transition hover:bg-yellow-300 sm:px-5 sm:text-sm">
                        Elegir archivo
                        <input
                          type="file"
                          accept="image/*,video/*"
                          className="hidden"
                          onChange={handleBannerChange}
                        />
                      </label>

                      <span className="ml-2 text-[11px] text-neutral-600 sm:ml-3 sm:text-xs">
                        {bannerArchivo?.name || "No se seleccionó archivo"}
                      </span>

                      <p className="mt-2 text-[11px] leading-relaxed text-neutral-600 sm:mt-3 sm:text-xs">
                        Para ahorrar espacio, el backend optimiza la imagen y la
                        sube una sola vez.
                      </p>
                    </div>
                  </div>
                </section>

                <section className="rounded-[24px] border border-neutral-200 bg-[#fafafa] p-4 sm:rounded-3xl sm:p-5">
                  <h3 className="text-lg font-black text-neutral-900 sm:text-xl">
                    Visibilidad
                  </h3>

                  <div className="mt-4 space-y-3 sm:mt-5">
                    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3">
                      <div>
                        <p className="text-sm font-black text-neutral-900 sm:text-base">
                          Perfil público
                        </p>
                        <p className="text-[11px] text-neutral-600 sm:text-xs">
                          Permite que otros vean tu vitrina.
                        </p>
                      </div>

                      <input
                        type="checkbox"
                        checked={form.esPerfilPublico}
                        onChange={(e) =>
                          actualizarCampo("esPerfilPublico", e.target.checked)
                        }
                        className="h-5 w-5 shrink-0 accent-neutral-900"
                      />
                    </label>

                    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3">
                      <div>
                        <p className="text-sm font-black text-neutral-900 sm:text-base">
                          Mostrar teléfono
                        </p>
                        <p className="text-[11px] text-neutral-600 sm:text-xs">
                          Expone tu teléfono en el perfil.
                        </p>
                      </div>

                      <input
                        type="checkbox"
                        checked={form.mostrarTelefono}
                        onChange={(e) =>
                          actualizarCampo("mostrarTelefono", e.target.checked)
                        }
                        className="h-5 w-5 shrink-0 accent-neutral-900"
                      />
                    </label>

                    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3">
                      <div>
                        <p className="text-sm font-black text-neutral-900 sm:text-base">
                          Mostrar correo
                        </p>
                        <p className="text-[11px] text-neutral-600 sm:text-xs">
                          Expone el correo comercial en el perfil.
                        </p>
                      </div>

                      <input
                        type="checkbox"
                        checked={form.mostrarCorreo}
                        onChange={(e) =>
                          actualizarCampo("mostrarCorreo", e.target.checked)
                        }
                        className="h-5 w-5 shrink-0 accent-neutral-900"
                      />
                    </label>
                  </div>
                </section>

                <button
                  type="submit"
                  disabled={guardando}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-yellow-400 px-5 py-3 text-sm font-black text-black shadow-sm transition hover:-translate-y-0.5 hover:bg-yellow-300 disabled:cursor-not-allowed disabled:opacity-60 sm:px-6 sm:py-4 sm:text-base"
                >
                  <Save size={17} />
                  {guardando ? "Guardando..." : "Guardar cambios"}
                </button>
              </aside>
            </form>
          </div>
        </section>

        <div className="pb-32 sm:pb-10">
          <GestionPublicacionesVitrina
            slug={form.slug}
            rubro={form.rubro}
            ofreceDelivery={form.ofreceDelivery}
          />
        </div>
      </div>
    </div>
  );
};

export default MiPerfilVendedor;
