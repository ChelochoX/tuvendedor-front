import React, {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  ArrowLeft,
  BadgeDollarSign,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Crown,
  Eraser,
  RefreshCcw,
  Search,
  ShieldAlert,
  Store,
  XCircle,
  PauseCircle,
  PlayCircle,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";

import flatpickr from "flatpickr";
import { Spanish } from "flatpickr/dist/l10n/es.js";

import "flatpickr/dist/flatpickr.min.css";
import "./ServiciosPremiumAdmin.css";

import { useUsuario } from "../../context/UsuarioContext";
import { obtenerTemporadas } from "../../api/publicacionesService";
import {
  activarServicioPremiumAdmin,
  cancelarServicioPremiumAdmin,
  obtenerResumenServiciosPremiumAdmin,
  obtenerServiciosPremiumAdmin,
  reactivarServicioPremiumAdmin,
  suspenderServicioPremiumAdmin,
} from "../../api/serviciosPremiumService";

import {
  Datos,
  ESTADOS_SERVICIO_PREMIUM,
  FiltrosServiciosPremium,
  ResumenServiciosPremium,
  ServicioPremium,
  TIPOS_SERVICIO_PREMIUM,
} from "../../types/servicioPremium.types";
import BotonTema from "../../components/tema/BotonTema";
import Lista from "../../propios/Lista";
import CampoFecha from "../../propios/CampoFecha";

const resumenInicial: ResumenServiciosPremium = {
  solicitudesPendientes: 0,
  serviciosActivos: 0,
  proximosAVencer: 0,
  montoCobrado: 0,
};

const resultadoInicial: Datos<ServicioPremium[]> = {
  items: [],
  totalRegistros: 0,
};

const filtrosIniciales: FiltrosServiciosPremium = {
  estado: "",
  tipoServicio: "",
  cliente: "",
  fechaDesde: "",
  fechaHasta: "",
  pagina: 1,
  tamanioPagina: 10,
};

interface PlanActivacionPremiumAdmin {
  clave: string;
  dias?: number;
  nombre: string;
  precio: number;
  descripcion: string;
  recomendado?: boolean;
  badgeTexto?: string;
  badgeColor?: string;
}

const PLANES_DESTACADO_ADMIN: PlanActivacionPremiumAdmin[] = [
  {
    clave: "7",
    dias: 7,
    nombre: "Destacado 7 días",
    precio: 10000,
    descripcion: "Ideal para probar y darle impulso rápido.",
  },
  {
    clave: "15",
    dias: 15,
    nombre: "Destacado 15 días",
    precio: 18000,
    descripcion: "Más visibilidad con mejor relación precio/días.",
    recomendado: true,
  },
  {
    clave: "30",
    dias: 30,
    nombre: "Destacado 30 días",
    precio: 30000,
    descripcion: "Mayor presencia durante todo el mes.",
  },
];

const PLANES_ESPECIAL_DIAS_ADMIN: PlanActivacionPremiumAdmin[] = [
  {
    clave: "7",
    dias: 7,
    nombre: "Especial 7 días",
    precio: 20000,
    descripcion: "Para campañas cortas, ofertas o promociones rápidas.",
    badgeTexto: "ESPECIAL",
    badgeColor: "#D946EF",
  },
  {
    clave: "15",
    dias: 15,
    nombre: "Especial 15 días",
    precio: 35000,
    descripcion: "Buen equilibrio para campañas de temporada.",
    recomendado: true,
    badgeTexto: "ESPECIAL",
    badgeColor: "#A855F7",
  },
  {
    clave: "30",
    dias: 30,
    nombre: "Especial 30 días",
    precio: 55000,
    descripcion: "Más impacto para campañas mensuales.",
    badgeTexto: "ESPECIAL",
    badgeColor: "#7C3AED",
  },
];

const PLANES_ESPECIAL_TEMPORADA_ADMIN: PlanActivacionPremiumAdmin[] = [
  {
    clave: "TEMPORADA_BASE",
    nombre: "Campaña de temporada",
    precio: 30000,
    descripcion: "Para aparecer dentro de una campaña comercial activa.",
    recomendado: true,
    badgeTexto: "TEMPORADA",
    badgeColor: "#FFB703",
  },
];

const formatearPrecioPlan = (precio: number) => {
  return `Gs. ${Number(precio).toLocaleString("es-PY", {
    maximumFractionDigits: 0,
  })}`;
};

const obtenerRolesGuardados = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem("roles") || "[]");
  } catch {
    return [];
  }
};

const formatearFecha = (fecha?: string | null) => {
  if (!fecha) return "—";

  return new Intl.DateTimeFormat("es-PY", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(fecha));
};

const formatearMonto = (monto?: number | null) => {
  return new Intl.NumberFormat("es-PY", {
    style: "currency",
    currency: "PYG",
    maximumFractionDigits: 0,
  }).format(monto || 0);
};

const fechaParaInput = (fecha: Date) => {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
};

const sumarDias = (fecha: Date, dias: number) => {
  const copia = new Date(fecha);
  copia.setDate(copia.getDate() + dias);
  return copia;
};

const escaparHtml = (valor: string) => {
  return valor
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
};

const obtenerValorInput = (id: string) => {
  const elemento = document.getElementById(id) as
    | HTMLInputElement
    | HTMLSelectElement
    | null;

  return elemento?.value?.trim() || "";
};

/**
 * Formatea el monto mientras el administrador escribe.
 *
 * Ejemplos:
 * 1000    -> 1.000
 * 100000  -> 100.000
 */
const formatearMontoInput = (valor: string) => {
  const soloNumeros = valor.replace(/\D/g, "");

  if (!soloNumeros) {
    return "";
  }

  return Number(soloNumeros).toLocaleString("es-PY");
};

/**
 * Convierte nuevamente el texto visual a número
 * antes de enviarlo al backend.
 *
 * Ejemplo:
 * 1.500.000 -> 1500000
 */
const obtenerMontoNumerico = (valor: string) => {
  const soloNumeros = valor.replace(/\D/g, "");

  if (!soloNumeros) {
    return Number.NaN;
  }

  return Number(soloNumeros);
};

/**
 * Agrega la máscara al input que SweetAlert
 * inserta dinámicamente dentro del modal.
 */
const configurarMascaraMonto = () => {
  const input = document.getElementById(
    "premium-monto",
  ) as HTMLInputElement | null;

  if (!input) {
    return;
  }

  const aplicarFormato = () => {
    input.value = formatearMontoInput(input.value);
  };

  input.addEventListener("input", aplicarFormato);
  input.addEventListener("blur", aplicarFormato);
};

const obtenerPlanPorClave = (
  planes: PlanActivacionPremiumAdmin[],
  clave: string,
) => {
  return planes.find((plan) => plan.clave === clave) || planes[0];
};

const renderOpcionesPlanes = (planes: PlanActivacionPremiumAdmin[]) => {
  return planes
    .map(
      (plan) => `
        <option value="${plan.clave}">
          ${escaparHtml(plan.nombre)} — ${formatearPrecioPlan(plan.precio)}${
            plan.recomendado ? " · Recomendado" : ""
          }
        </option>
      `,
    )
    .join("");
};

const aplicarDatosPlanSeleccionado = ({
  planes,
  idSelect,
  idMonto,
  idObservacion,
  idBadgeTexto,
  idBadgeColor,
  forzarObservacion = true,
}: {
  planes: PlanActivacionPremiumAdmin[];
  idSelect: string;
  idMonto: string;
  idObservacion?: string;
  idBadgeTexto?: string;
  idBadgeColor?: string;
  forzarObservacion?: boolean;
}) => {
  const selectPlan = document.getElementById(
    idSelect,
  ) as HTMLSelectElement | null;

  const inputMonto = document.getElementById(
    idMonto,
  ) as HTMLInputElement | null;

  const textareaObservacion = idObservacion
    ? (document.getElementById(idObservacion) as HTMLTextAreaElement | null)
    : null;

  const inputBadgeTexto = idBadgeTexto
    ? (document.getElementById(idBadgeTexto) as HTMLInputElement | null)
    : null;

  const inputBadgeColor = idBadgeColor
    ? (document.getElementById(idBadgeColor) as HTMLInputElement | null)
    : null;

  if (!selectPlan || !inputMonto) {
    return;
  }

  const plan = obtenerPlanPorClave(planes, selectPlan.value);

  inputMonto.value = formatearMontoInput(String(plan.precio));

  if (
    textareaObservacion &&
    (forzarObservacion || !textareaObservacion.value.trim())
  ) {
    textareaObservacion.value = `${plan.nombre} - ${plan.descripcion}`;
  }

  if (inputBadgeTexto) {
    inputBadgeTexto.value = plan.badgeTexto || "ESPECIAL";
  }

  if (inputBadgeColor) {
    inputBadgeColor.value = plan.badgeColor || "#A855F7";
  }
};

const configurarPlanAutomatico = ({
  planes,
  idSelect,
  idMonto,
  idObservacion,
  idBadgeTexto,
  idBadgeColor,
}: {
  planes: PlanActivacionPremiumAdmin[];
  idSelect: string;
  idMonto: string;
  idObservacion?: string;
  idBadgeTexto?: string;
  idBadgeColor?: string;
}) => {
  const selectPlan = document.getElementById(
    idSelect,
  ) as HTMLSelectElement | null;

  if (!selectPlan) {
    return;
  }

  const actualizar = () => {
    aplicarDatosPlanSeleccionado({
      planes,
      idSelect,
      idMonto,
      idObservacion,
      idBadgeTexto,
      idBadgeColor,
      forzarObservacion: true,
    });
  };

  selectPlan.addEventListener("change", actualizar);

  actualizar();
};

const configurarSelectorEspecial = (tieneTemporadas: boolean) => {
  const modoSelect = document.getElementById(
    "premium-modo-especial",
  ) as HTMLSelectElement | null;

  const wrapperDias = document.getElementById(
    "premium-wrapper-dias",
  ) as HTMLElement | null;

  const wrapperTemporada = document.getElementById(
    "premium-wrapper-temporada",
  ) as HTMLElement | null;

  if (!modoSelect || !wrapperDias || !wrapperTemporada) {
    return;
  }

  const actualizarModo = () => {
    const modo = modoSelect.value;

    if (modo === "TEMPORADA") {
      wrapperDias.style.display = "none";
      wrapperTemporada.style.display = "block";

      aplicarDatosPlanSeleccionado({
        planes: PLANES_ESPECIAL_TEMPORADA_ADMIN,
        idSelect: "premium-plan-temporada",
        idMonto: "premium-monto",
        idObservacion: "premium-observacion",
        forzarObservacion: true,
      });
    } else {
      wrapperDias.style.display = "block";
      wrapperTemporada.style.display = "none";

      aplicarDatosPlanSeleccionado({
        planes: PLANES_ESPECIAL_DIAS_ADMIN,
        idSelect: "premium-plan-especial-dias",
        idMonto: "premium-monto",
        idObservacion: "premium-observacion",
        idBadgeTexto: "premium-badge-texto",
        idBadgeColor: "premium-badge-color",
        forzarObservacion: true,
      });
    }
  };

  modoSelect.addEventListener("change", actualizarModo);

  if (!tieneTemporadas) {
    modoSelect.value = "DIAS";
  }

  configurarPlanAutomatico({
    planes: PLANES_ESPECIAL_DIAS_ADMIN,
    idSelect: "premium-plan-especial-dias",
    idMonto: "premium-monto",
    idObservacion: "premium-observacion",
    idBadgeTexto: "premium-badge-texto",
    idBadgeColor: "premium-badge-color",
  });

  configurarPlanAutomatico({
    planes: PLANES_ESPECIAL_TEMPORADA_ADMIN,
    idSelect: "premium-plan-temporada",
    idMonto: "premium-monto",
    idObservacion: "premium-observacion",
  });

  actualizarModo();
};

const configurarCalendarioVigencia = () => {
  const inputRango = document.getElementById(
    "premium-rango",
  ) as HTMLInputElement | null;

  const inputInicio = document.getElementById(
    "premium-inicio",
  ) as HTMLInputElement | null;

  const inputFin = document.getElementById(
    "premium-fin",
  ) as HTMLInputElement | null;

  const popup = document.querySelector(".swal2-popup") as HTMLElement | null;

  if (!inputRango || !inputInicio || !inputFin || !popup) {
    return;
  }

  flatpickr(inputRango, {
    mode: "range",

    locale: {
      ...Spanish,
      rangeSeparator: "  →  ",
    },

    dateFormat: "Y-m-d",

    altInput: true,

    altFormat: "d/m/Y",

    /*
     * Esta clase se aplica al segundo input que flatpickr
     * genera visualmente. Es la parte clave para evitar
     * el fondo blanco.
     */
    altInputClass: "premium-date-input premium-date-alt-input",

    defaultDate: [inputInicio.value, inputFin.value],

    allowInput: false,

    clickOpens: true,

    disableMobile: true,

    monthSelectorType: "static",

    position: "below center",

    appendTo: popup,

    onReady: (_fechasSeleccionadas, _textoSeleccionado, calendario) => {
      calendario.calendarContainer.classList.add("premium-flatpickr");

      if (calendario.altInput) {
        calendario.altInput.classList.add(
          "premium-date-input",
          "premium-date-alt-input",
        );

        calendario.altInput.setAttribute("readonly", "readonly");

        calendario.altInput.setAttribute("autocomplete", "off");

        calendario.altInput.placeholder = "Seleccioná inicio y vencimiento";
      }
    },

    onChange: (fechasSeleccionadas, _textoSeleccionado, calendario) => {
      inputInicio.value = fechasSeleccionadas[0]
        ? calendario.formatDate(fechasSeleccionadas[0], "Y-m-d")
        : "";

      inputFin.value = fechasSeleccionadas[1]
        ? calendario.formatDate(fechasSeleccionadas[1], "Y-m-d")
        : "";

      if (fechasSeleccionadas.length === 2) {
        window.setTimeout(() => {
          calendario.close();
        }, 0);
      }
    },

    onClose: (_fechasSeleccionadas, _textoSeleccionado, calendario) => {
      /*
       * Quitamos el foco y la selección visual al cerrar
       * el calendario para evitar el resaltado blanco.
       */
      window.setTimeout(() => {
        inputRango.blur();

        if (calendario.altInput) {
          calendario.altInput.blur();

          calendario.altInput.setSelectionRange(0, 0);
        }
      }, 0);
    },
  });
};

const SWAL_DARK_CLASSES = {
  popup:
    "!rounded-[24px] !bg-white !text-neutral-900 !shadow-xl !border !border-neutral-200 !px-0 !pb-0 !pt-0",
  title:
    "!text-[26px] md:!text-[28px] !font-extrabold !leading-tight !text-neutral-900",
  htmlContainer: "!m-0 !px-0 !pb-0 !pt-0 !text-left",
  confirmButton:
    "!rounded-full !bg-yellow-400 !px-4 !py-2.5 !text-sm !font-extrabold !text-black hover:!bg-yellow-300",
  cancelButton:
    "!rounded-full !bg-neutral-100 !px-4 !py-2.5 !text-sm !font-bold !text-neutral-900 hover:!bg-neutral-200",
};

const baseModalWrapperStyle =
  "padding: 22px 22px 18px; color: #1b1b1b; text-align: left;";

const renderInfoRow = (label: string, value: string) => `
  <div style="
    display:flex;
    flex-direction:column;
    gap:4px;
    margin-bottom:12px;
  ">
    <span style="
      font-size:12px;
      color:#5f5f5f;
      font-weight:700;
      text-transform:uppercase;
      letter-spacing:0.04em;
    ">
      ${escaparHtml(label)}
    </span>

    <div style="
      font-size:14px;
      color:#1b1b1b;
      font-weight:600;
      line-height:1.45;
      background:#fafafa;
      border:1px solid #e3e3e3;
      border-radius:12px;
      padding:10px 12px;
    ">
      ${escaparHtml(value)}
    </div>
  </div>
`;

const renderFieldLabel = (texto: string) => `
  <label style="
    display:block;
    margin:12px 0 6px;
    font-size:12px;
    color:#444444;
    font-weight:700;
    letter-spacing:0.02em;
  ">
    ${escaparHtml(texto)}
  </label>
`;

const inputStyle = `
  width:100%;
  margin:0;
  height:42px;
  border-radius:12px;
  border:1px solid #c9c9c9;
  background:#ffffff;
  color:#1b1b1b;
  padding:0 12px;
  font-size:14px;
  outline:none;
  box-sizing:border-box;
`;

const textareaStyle = `
  width:100%;
  margin:0;
  min-height:74px;
  border-radius:12px;
  border:1px solid #c9c9c9;
  background:#ffffff;
  color:#1b1b1b;
  padding:10px 12px;
  font-size:14px;
  outline:none;
  resize:vertical;
  box-sizing:border-box;
`;

const camposPagoHtml = `
 ${renderFieldLabel("Monto cobrado (Gs.)")}
    <input
      id="premium-monto"
      type="text"
      inputmode="numeric"
      autocomplete="off"
      placeholder="Ej.: 100.000"
      style="${inputStyle}"
    />

    <div style="
      margin-top:5px;
      font-size:11px;
      color:#5f5f5f;
    ">
      El separador de miles se agrega automáticamente.
    </div>

  ${renderFieldLabel("Medio de pago")}
  <select data-lista
    id="premium-medio"
    style="${inputStyle}"
  >
    <option value="TRANSFERENCIA">Transferencia</option>
    <option value="EFECTIVO">Efectivo</option>
    <option value="CORTESIA">Cortesía</option>
  </select>

  ${renderFieldLabel("Referencia del pago")}
  <input
    id="premium-referencia"
    placeholder="Número de operación o comprobante"
    style="${inputStyle}"
  />

  ${renderFieldLabel("Observación")}
  <textarea
    id="premium-observacion"
    placeholder="Opcional, salvo para cortesías"
    style="${textareaStyle}"
  ></textarea>
`;

const obtenerDatosPago = () => {
  const montoTexto = obtenerValorInput("premium-monto");
  const medioPago = obtenerValorInput("premium-medio");
  const referenciaPago = obtenerValorInput("premium-referencia");
  const observacion = obtenerValorInput("premium-observacion");

  if (!montoTexto) {
    Swal.showValidationMessage(
      "Ingresá el monto cobrado. Para una cortesía utilizá 0.",
    );
    return null;
  }

  const monto = obtenerMontoNumerico(montoTexto);

  if (Number.isNaN(monto) || monto < 0) {
    Swal.showValidationMessage("El monto ingresado no es válido.");
    return null;
  }

  if (!medioPago) {
    Swal.showValidationMessage(
      "Indicá el medio de pago. Para una promoción gratuita utilizá CORTESIA.",
    );
    return null;
  }

  const medioPagoNormalizado = medioPago.toUpperCase();

  if (monto === 0 && medioPagoNormalizado !== "CORTESIA") {
    Swal.showValidationMessage(
      "Cuando el monto es 0, el medio de pago debe ser CORTESIA.",
    );
    return null;
  }

  if (monto === 0 && !observacion) {
    Swal.showValidationMessage(
      "Agregá una observación para justificar la cortesía.",
    );
    return null;
  }

  return {
    monto,
    medioPago: medioPagoNormalizado,
    referenciaPago: referenciaPago || undefined,
    observacion: observacion || undefined,
  };
};

const ServiciosPremiumAdmin: React.FC = () => {
  const navigate = useNavigate();
  const { esAdmin } = useUsuario();

  const tieneAccesoAdmin =
    esAdmin || obtenerRolesGuardados().includes("Administrador");

  const [resumen, setResumen] =
    useState<ResumenServiciosPremium>(resumenInicial);

  const [resultado, setResultado] =
    useState<Datos<ServicioPremium[]>>(resultadoInicial);

  const [filtrosFormulario, setFiltrosFormulario] =
    useState<FiltrosServiciosPremium>(filtrosIniciales);

  const [filtrosAplicados, setFiltrosAplicados] =
    useState<FiltrosServiciosPremium>(filtrosIniciales);

  const [cargando, setCargando] = useState(false);

  const tamanioPagina = filtrosAplicados.tamanioPagina || 10;
  const paginaActual = filtrosAplicados.pagina || 1;

  const totalPaginas = Math.max(
    1,
    Math.ceil(resultado.totalRegistros / tamanioPagina),
  );

  const cargarDatos = useCallback(async () => {
    if (!tieneAccesoAdmin) return;

    try {
      setCargando(true);

      const [serviciosResponse, resumenResponse] = await Promise.all([
        obtenerServiciosPremiumAdmin(filtrosAplicados),
        obtenerResumenServiciosPremiumAdmin(),
      ]);

      setResultado(serviciosResponse);
      setResumen(resumenResponse);
    } catch (error: any) {
      await Swal.fire({
        icon: "error",
        title: "No se pudo cargar el dashboard",
        text:
          error?.message ||
          "Ocurrió un error al consultar los servicios Premium.",
        background: "#ffffff",
        color: "#1b1b1b",
        confirmButtonColor: "#ffd02b",
        customClass: SWAL_DARK_CLASSES,
      });
    } finally {
      setCargando(false);
    }
  }, [filtrosAplicados, tieneAccesoAdmin]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const tarjetas = useMemo(
    () => [
      {
        titulo: "Solicitudes pendientes",
        valor: resumen.solicitudesPendientes,
        icono: <Clock3 size={18} />,
      },
      {
        titulo: "Servicios activos",
        valor: resumen.serviciosActivos,
        icono: <CheckCircle2 size={18} />,
      },
      {
        titulo: "Próximos a vencer",
        valor: resumen.proximosAVencer,
        icono: <CalendarClock size={18} />,
      },
      {
        titulo: "Total histórico cobrado",
        valor: formatearMonto(resumen.montoCobrado),
        icono: <BadgeDollarSign size={18} />,
      },
    ],
    [resumen],
  );

  const obtenerTextoPublicacion = (servicio: ServicioPremium) => {
    const titulo = servicio.tituloPublicacion || "Sin publicación";

    if (!servicio.idPublicacion) {
      return titulo;
    }

    return `${titulo} · ID #${servicio.idPublicacion}`;
  };

  const obtenerNombreTipo = (tipoServicio: string) => {
    switch (tipoServicio) {
      case TIPOS_SERVICIO_PREMIUM.VITRINA_PROFESIONAL:
        return "Vitrina profesional";
      case TIPOS_SERVICIO_PREMIUM.PUBLICACION_DESTACADA:
        return "Publicación destacada";
      case TIPOS_SERVICIO_PREMIUM.PUBLICACION_ESPECIAL:
        return "Publicación especial";
      case TIPOS_SERVICIO_PREMIUM.BANNER_MARKETPLACE:
        return "Banner publicitario";
      default:
        return tipoServicio;
    }
  };

  const obtenerClaseEstado = (estado: string) => {
    switch (estado) {
      case ESTADOS_SERVICIO_PREMIUM.ACTIVO:
        return "border-emerald-200 bg-emerald-50 text-emerald-700";
      case ESTADOS_SERVICIO_PREMIUM.CANCELADO:
        return "border-red-200 bg-red-50 text-red-700";
      case ESTADOS_SERVICIO_PREMIUM.VENCIDO:
        return "border-neutral-200 bg-neutral-100 text-neutral-700";
      case ESTADOS_SERVICIO_PREMIUM.PENDIENTE_PAGO:
        return "border-orange-200 bg-orange-50 text-orange-700";
      case ESTADOS_SERVICIO_PREMIUM.SUSPENDIDO_PAGO:
        return "border-orange-200 bg-orange-50 text-orange-700";
      default:
        return "border-[#ecd58a] bg-[#fff6d6] text-[#7a5a00]";
    }
  };

  const aplicarFiltros = (event?: FormEvent) => {
    event?.preventDefault();

    setFiltrosAplicados({
      ...filtrosFormulario,
      pagina: 1,
    });
  };

  const limpiarFiltros = () => {
    setFiltrosFormulario(filtrosIniciales);
    setFiltrosAplicados(filtrosIniciales);
  };

  const cambiarPagina = (nuevaPagina: number) => {
    if (nuevaPagina < 1 || nuevaPagina > totalPaginas) return;

    setFiltrosAplicados((actual) => ({
      ...actual,
      pagina: nuevaPagina,
    }));
  };

  const cambiarTamanioPagina = (nuevoTamanio: number) => {
    setFiltrosFormulario((actual) => ({
      ...actual,
      tamanioPagina: nuevoTamanio,
    }));

    setFiltrosAplicados((actual) => ({
      ...actual,
      tamanioPagina: nuevoTamanio,
      pagina: 1,
    }));
  };

  const activarServicio = async (servicio: ServicioPremium) => {
    try {
      if (
        servicio.tipoServicio === TIPOS_SERVICIO_PREMIUM.PUBLICACION_ESPECIAL
      ) {
        const temporadasResponse: any = await obtenerTemporadas();

        const temporadasData = Array.isArray(temporadasResponse)
          ? temporadasResponse
          : (temporadasResponse?.data ?? temporadasResponse?.Data ?? []);

        const temporadas = temporadasData.map((temporada: any) => ({
          id: Number(temporada.id ?? temporada.Id),
          nombre: String(temporada.nombre ?? temporada.Nombre ?? "Temporada"),
        }));

        const tieneTemporadas = temporadas.length > 0;

        const opcionesTemporadas = tieneTemporadas
          ? temporadas
              .map(
                (temporada: any) => `
                  <option value="${temporada.id}">
                    ${escaparHtml(temporada.nombre)}
                  </option>
                `,
              )
              .join("")
          : `
              <option value="">
                No hay temporadas activas disponibles
              </option>
            `;

        const resultadoModal = await Swal.fire({
          title: "🎉 Confirmar pago y activar especial",
          width: 620,
          html: `
            <div style="${baseModalWrapperStyle}">
              ${renderInfoRow("Negocio", servicio.nombreNegocio)}
              ${renderInfoRow("Publicación", obtenerTextoPublicacion(servicio))}

              ${renderFieldLabel("Modo de activación")}
              <select data-lista
                id="premium-modo-especial"
                style="${inputStyle}"
              >
                <option value="DIAS">
                  Plan por días
                </option>

                <option value="TEMPORADA" ${tieneTemporadas ? "" : "disabled"}>
                  Temporada comercial${tieneTemporadas ? "" : " — sin temporadas activas"}
                </option>
              </select>

              <div
                id="premium-wrapper-dias"
                style="margin-top: 12px;"
              >
                ${renderFieldLabel("Plan especial por días")}
                <select data-lista
                  id="premium-plan-especial-dias"
                  style="${inputStyle}"
                >
                  ${renderOpcionesPlanes(PLANES_ESPECIAL_DIAS_ADMIN)}
                </select>

                <input
                  id="premium-badge-texto"
                  type="hidden"
                  value="ESPECIAL"
                />

                <input
                  id="premium-badge-color"
                  type="hidden"
                  value="#A855F7"
                />

                <div style="
                  margin-top:8px;
                  padding:10px 12px;
                  border-radius:14px;
                  background:rgba(168,85,247,.10);
                  border:1px solid rgba(168,85,247,.28);
                  color:#e9d5ff;
                  font-size:12px;
                  line-height:1.45;
                  font-weight:650;
                ">
                  Este modo activa la publicación como especial por 7, 15 o 30 días.
                  No depende de una temporada comercial.
                </div>
              </div>

              <div
                id="premium-wrapper-temporada"
                style="display:none; margin-top: 12px;"
              >
                ${renderFieldLabel("Temporada comercial")}
                <select data-lista
                  id="premium-temporada"
                  style="${inputStyle}"
                  ${tieneTemporadas ? "" : "disabled"}
                >
                  ${opcionesTemporadas}
                </select>

                ${renderFieldLabel("Plan de campaña")}
                <select data-lista
                  id="premium-plan-temporada"
                  style="${inputStyle}"
                  ${tieneTemporadas ? "" : "disabled"}
                >
                  ${renderOpcionesPlanes(PLANES_ESPECIAL_TEMPORADA_ADMIN)}
                </select>

                <div style="
                  margin-top:8px;
                  padding:10px 12px;
                  border-radius:14px;
                  background:rgba(250,204,21,.08);
                  border:1px solid rgba(250,204,21,.22);
                  color:#fde68a;
                  font-size:12px;
                  line-height:1.45;
                  font-weight:650;
                ">
                  Este modo usa las fechas de la temporada seleccionada.
                  Ideal para Navidad, Black Friday, Día de la Madre, Día del Padre,
                  Verano y otras campañas reales.
                </div>
              </div>

              ${camposPagoHtml}
            </div>
          `,
          showCancelButton: true,
          confirmButtonText: "Confirmar pago y activar",
          cancelButtonText: "Cancelar",
          background: "#ffffff",
          color: "#1b1b1b",
          confirmButtonColor: "#ffd02b",
          cancelButtonColor: "#6b7280",
          customClass: SWAL_DARK_CLASSES,
          didOpen: () => {
            configurarMascaraMonto();
            configurarSelectorEspecial(tieneTemporadas);
          },
          focusConfirm: false,
          preConfirm: () => {
            const modo = obtenerValorInput("premium-modo-especial") as
              | "DIAS"
              | "TEMPORADA";

            const datosPago = obtenerDatosPago();

            if (!datosPago) {
              return false;
            }

            if (modo === "TEMPORADA") {
              const idTemporada = Number(
                obtenerValorInput("premium-temporada"),
              );

              if (!idTemporada) {
                Swal.showValidationMessage(
                  "Seleccioná una temporada comercial.",
                );

                return false;
              }

              return {
                modoActivacionEspecial: "TEMPORADA",
                idTemporada,
                ...datosPago,
              };
            }

            const clavePlan = obtenerValorInput("premium-plan-especial-dias");

            const plan = obtenerPlanPorClave(
              PLANES_ESPECIAL_DIAS_ADMIN,
              clavePlan,
            );

            if (!plan?.dias) {
              Swal.showValidationMessage(
                "Seleccioná un plan especial por días.",
              );

              return false;
            }

            return {
              modoActivacionEspecial: "DIAS",
              duracionDias: plan.dias,
              badgeTexto: plan.badgeTexto || "ESPECIAL",
              badgeColor: plan.badgeColor || "#A855F7",
              ...datosPago,
            };
          },
        });

        if (!resultadoModal.isConfirmed || !resultadoModal.value) return;

        await activarServicioPremiumAdmin(servicio.id, resultadoModal.value);
      } else if (
        servicio.tipoServicio === TIPOS_SERVICIO_PREMIUM.PUBLICACION_DESTACADA
      ) {
        const resultadoModal = await Swal.fire({
          title: "⭐ Confirmar pago y activar destacado",
          width: 560,
          html: `
            <div style="${baseModalWrapperStyle}">
              ${renderInfoRow("Negocio", servicio.nombreNegocio)}
              ${renderInfoRow("Servicio", obtenerNombreTipo(servicio.tipoServicio))}
              ${
                servicio.idPublicacion
                  ? renderInfoRow(
                      "Publicación",
                      obtenerTextoPublicacion(servicio),
                    )
                  : ""
              }

              ${renderFieldLabel("Plan destacado")}
              <select data-lista
                id="premium-plan-destacado"
                style="${inputStyle}"
              >
                ${renderOpcionesPlanes(PLANES_DESTACADO_ADMIN)}
              </select>

              <div style="
                margin-top:8px;
                padding:10px 12px;
                border-radius:14px;
                background:rgba(250,204,21,.08);
                border:1px solid rgba(250,204,21,.22);
                color:#fde68a;
                font-size:12px;
                line-height:1.45;
                font-weight:650;
              ">
                El sistema activará la publicación como destacada por la cantidad
                de días seleccionada.
              </div>

              ${camposPagoHtml}
            </div>
          `,
          showCancelButton: true,
          confirmButtonText: "Confirmar pago y activar",
          cancelButtonText: "Cancelar",
          background: "#ffffff",
          color: "#1b1b1b",
          confirmButtonColor: "#ffd02b",
          cancelButtonColor: "#6b7280",
          customClass: SWAL_DARK_CLASSES,
          didOpen: () => {
            configurarMascaraMonto();

            configurarPlanAutomatico({
              planes: PLANES_DESTACADO_ADMIN,
              idSelect: "premium-plan-destacado",
              idMonto: "premium-monto",
              idObservacion: "premium-observacion",
            });
          },
          focusConfirm: false,
          preConfirm: () => {
            const clavePlan = obtenerValorInput("premium-plan-destacado");

            const plan = obtenerPlanPorClave(PLANES_DESTACADO_ADMIN, clavePlan);

            if (!plan?.dias) {
              Swal.showValidationMessage(
                "Seleccioná un plan destacado válido.",
              );

              return false;
            }

            const datosPago = obtenerDatosPago();

            if (!datosPago) {
              return false;
            }

            return {
              duracionDias: plan.dias,
              ...datosPago,
            };
          },
        });

        if (!resultadoModal.isConfirmed || !resultadoModal.value) return;

        await activarServicioPremiumAdmin(servicio.id, resultadoModal.value);
      } else {
        const hoy = new Date();

        const diasDefault = 30;

        const resultadoModal = await Swal.fire({
          title: "👑 Confirmar pago y activar servicio",
          width: 560,
          html: `
            <div style="${baseModalWrapperStyle}">
              ${renderInfoRow("Negocio", servicio.nombreNegocio)}
              ${renderInfoRow("Servicio", obtenerNombreTipo(servicio.tipoServicio))}
              ${
                servicio.idPublicacion
                  ? renderInfoRow(
                      "Publicación",
                      obtenerTextoPublicacion(servicio),
                    )
                  : ""
              }

              <label class="premium-date-label">
                Vigencia del servicio
              </label>

              <input
                id="premium-inicio"
                type="hidden"
                value="${fechaParaInput(hoy)}"
              />

              <input
                id="premium-fin"
                type="hidden"
                value="${fechaParaInput(sumarDias(hoy, diasDefault))}"
              />

              <input
                id="premium-rango"
                class="premium-date-input"
                type="text"
                autocomplete="off"
                readonly
                placeholder="Seleccioná inicio y vencimiento"
              />

              <div class="premium-date-help">
                <span class="premium-date-help-icon">
                  💡
                </span>

                <span>
                  Elegí primero la fecha de inicio y luego la fecha de vencimiento.
                </span>
              </div>

              ${camposPagoHtml}
            </div>
          `,
          showCancelButton: true,
          confirmButtonText: "Confirmar pago y activar",
          cancelButtonText: "Cancelar",
          background: "#ffffff",
          color: "#1b1b1b",
          confirmButtonColor: "#ffd02b",
          cancelButtonColor: "#6b7280",
          customClass: SWAL_DARK_CLASSES,
          didOpen: () => {
            configurarMascaraMonto();
            configurarCalendarioVigencia();
          },
          focusConfirm: false,
          preConfirm: () => {
            const fechaInicio = obtenerValorInput("premium-inicio");
            const fechaFin = obtenerValorInput("premium-fin");

            if (!fechaInicio || !fechaFin) {
              Swal.showValidationMessage(
                "Indicá la fecha de inicio y finalización.",
              );

              return false;
            }

            if (fechaFin <= fechaInicio) {
              Swal.showValidationMessage(
                "La fecha final debe ser posterior a la inicial.",
              );

              return false;
            }

            const datosPago = obtenerDatosPago();

            if (!datosPago) {
              return false;
            }

            return {
              fechaInicio: `${fechaInicio}T00:00:00`,
              fechaFin: `${fechaFin}T23:59:59`,
              ...datosPago,
            };
          },
        });

        if (!resultadoModal.isConfirmed || !resultadoModal.value) return;

        await activarServicioPremiumAdmin(servicio.id, resultadoModal.value);
      }

      window.dispatchEvent(new Event("actualizar-publicaciones"));
      await Swal.fire({
        icon: "success",
        title: "Servicio activado",
        text: "El pago fue registrado y el beneficio Premium ya está habilitado.",
        background: "#ffffff",
        color: "#1b1b1b",
        confirmButtonColor: "#ffd02b",
        customClass: SWAL_DARK_CLASSES,
      });

      await cargarDatos();
    } catch (error: any) {
      await Swal.fire({
        icon: "error",
        title: "No se pudo activar",
        text: error?.message || "Ocurrió un error al activar el servicio.",
        background: "#ffffff",
        color: "#1b1b1b",
        confirmButtonColor: "#ffd02b",
        customClass: SWAL_DARK_CLASSES,
      });
    }
  };

  const cancelarServicio = async (servicio: ServicioPremium) => {
    const resultadoModal = await Swal.fire({
      icon: "warning",
      title: "¿Cancelar servicio Premium?",
      text: "Si el servicio está activo, el beneficio será retirado inmediatamente.",
      input: "textarea",
      inputLabel: "Observación",
      inputPlaceholder: "Motivo de cancelación o comentario interno...",
      showCancelButton: true,
      confirmButtonText: "Sí, cancelar",
      cancelButtonText: "Volver",
      background: "#ffffff",
      color: "#1b1b1b",
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#6b7280",
      customClass: SWAL_DARK_CLASSES,
    });

    if (!resultadoModal.isConfirmed) return;

    try {
      await cancelarServicioPremiumAdmin(servicio.id, {
        observacion: resultadoModal.value?.trim() || undefined,
      });

      await Swal.fire({
        icon: "success",
        title: "Servicio cancelado",
        background: "#ffffff",
        color: "#1b1b1b",
        confirmButtonColor: "#ffd02b",
        customClass: SWAL_DARK_CLASSES,
      });

      await cargarDatos();
    } catch (error: any) {
      await Swal.fire({
        icon: "error",
        title: "No se pudo cancelar",
        text: error?.message || "Ocurrió un error al cancelar el servicio.",
        background: "#ffffff",
        color: "#1b1b1b",
        confirmButtonColor: "#ffd02b",
        customClass: SWAL_DARK_CLASSES,
      });
    }
  };

  const suspenderServicio = async (servicio: ServicioPremium) => {
    const resultadoModal = await Swal.fire({
      icon: "warning",

      title: "¿Suspender vitrina por falta de pago?",

      text: "La página pública quedará temporalmente fuera de línea, pero no se borrarán productos ni configuración.",

      input: "textarea",

      inputLabel: "Observación",

      inputPlaceholder: "Ej.: Pago pendiente del período actual...",

      showCancelButton: true,

      confirmButtonText: "Sí, suspender",

      cancelButtonText: "Volver",

      background: "#ffffff",

      color: "#1b1b1b",

      confirmButtonColor: "#f59e0b",

      cancelButtonColor: "#6b7280",

      customClass: SWAL_DARK_CLASSES,
    });

    if (!resultadoModal.isConfirmed) {
      return;
    }

    try {
      await suspenderServicioPremiumAdmin(servicio.id, {
        observacion: resultadoModal.value?.trim() || undefined,
      });

      await Swal.fire({
        icon: "success",

        title: "Vitrina suspendida",

        text: "La vitrina quedó temporalmente fuera de línea y conserva toda su configuración.",

        background: "#ffffff",

        color: "#1b1b1b",

        confirmButtonColor: "#ffd02b",

        customClass: SWAL_DARK_CLASSES,
      });

      await cargarDatos();
    } catch (error: any) {
      await Swal.fire({
        icon: "error",

        title: "No se pudo suspender",

        text: error?.message || "Ocurrió un error al suspender la vitrina.",

        background: "#ffffff",

        color: "#1b1b1b",

        confirmButtonColor: "#ffd02b",

        customClass: SWAL_DARK_CLASSES,
      });
    }
  };

  const reactivarServicio = async (servicio: ServicioPremium) => {
    const resultadoModal = await Swal.fire({
      icon: "question",

      title: "¿Reactivar vitrina?",

      text: "La vitrina volverá a estar disponible con sus productos y configuración anteriores.",

      showCancelButton: true,

      confirmButtonText: "Sí, reactivar",

      cancelButtonText: "Volver",

      background: "#ffffff",

      color: "#1b1b1b",

      confirmButtonColor: "#166a3c",

      cancelButtonColor: "#6b7280",

      customClass: SWAL_DARK_CLASSES,
    });

    if (!resultadoModal.isConfirmed) {
      return;
    }

    try {
      await reactivarServicioPremiumAdmin(servicio.id);

      await Swal.fire({
        icon: "success",

        title: "Vitrina reactivada",

        text: "La página pública vuelve a estar disponible.",

        background: "#ffffff",

        color: "#1b1b1b",

        confirmButtonColor: "#ffd02b",

        customClass: SWAL_DARK_CLASSES,
      });

      await cargarDatos();
    } catch (error: any) {
      await Swal.fire({
        icon: "error",

        title: "No se pudo reactivar",

        text: error?.message || "Ocurrió un error al reactivar la vitrina.",

        background: "#ffffff",

        color: "#1b1b1b",

        confirmButtonColor: "#ffd02b",

        customClass: SWAL_DARK_CLASSES,
      });
    }
  };

  if (!tieneAccesoAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f7f7] px-4 text-neutral-900">
        <div className="max-w-lg rounded-3xl border border-red-200 bg-white p-7 text-center shadow-sm">
          <ShieldAlert className="mx-auto text-red-700" size={40} />
          <h1 className="mt-4 text-xl font-black sm:text-2xl">
            Acceso restringido
          </h1>
          <p className="mt-2 text-sm leading-6 text-neutral-700">
            Esta pantalla está disponible únicamente para administradores.
          </p>
          <button
            type="button"
            onClick={() => navigate("/")}
            className="mt-5 rounded-full bg-yellow-400 px-5 py-2 text-sm font-black text-black hover:bg-yellow-300"
          >
            Volver al marketplace
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f7f7] px-3 py-4 text-neutral-900 sm:px-5 lg:px-7">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="mb-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => navigate("/")}
              className="inline-flex items-center gap-2 rounded-full bg-neutral-100 px-4 py-2 text-[11px] font-bold transition hover:bg-yellow-400 hover:text-black"
            >
              <ArrowLeft size={14} />
              Volver al marketplace
            </button>
            <BotonTema />
            </div>

            <div className="flex items-start gap-3">
              <div className="mt-1 text-[#7a5a00]">
                <Crown size={24} />
              </div>

              <div>
                <h1 className="text-[26px] font-extrabold leading-tight tracking-[-0.02em] sm:text-[30px]">
                  Servicios Premium
                </h1>

                <p className="mt-1 max-w-2xl text-[13px] leading-5 text-neutral-600 sm:text-sm">
                  Gestioná solicitudes, pagos, activaciones y vencimientos.
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => cargarDatos()}
            disabled={cargando}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-[#ecd58a] bg-[#fff6d6] px-4 py-2 text-[12px] font-extrabold text-[#7a5a00] transition hover:bg-yellow-400 hover:text-black disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCcw className={cargando ? "animate-spin" : ""} size={15} />
            Actualizar
          </button>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {tarjetas.map((tarjeta) => (
            <div
              key={tarjeta.titulo}
              className="rounded-2xl border border-[#ecd58a] bg-white p-4 shadow-sm"
            >
              <div className="flex items-center justify-between text-[#7a5a00]">
                <span className="text-[12px] font-bold leading-4">
                  {tarjeta.titulo}
                </span>
                {tarjeta.icono}
              </div>

              <p className="mt-3 text-[28px] font-extrabold leading-none sm:text-[30px]">
                {tarjeta.valor}
              </p>
            </div>
          ))}
        </div>

        <form
          onSubmit={aplicarFiltros}
          className="mt-6 rounded-3xl border border-neutral-200 bg-white p-4 shadow-sm"
        >
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
            <input
              value={filtrosFormulario.cliente || ""}
              onChange={(event) =>
                setFiltrosFormulario((actual) => ({
                  ...actual,
                  cliente: event.target.value,
                }))
              }
              placeholder="Buscar vendedor o negocio..."
              className="rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-[13px] text-neutral-900 outline-none placeholder:text-neutral-600 focus:border-neutral-900 xl:col-span-2"
            />

            <Lista
              value={filtrosFormulario.tipoServicio || ""}
              onChange={(event) =>
                setFiltrosFormulario((actual) => ({
                  ...actual,
                  tipoServicio: event.target.value,
                }))
              }
              className="rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-[13px] text-neutral-900 outline-none focus:border-neutral-900"
            >
              <option value="">Todos los servicios</option>
              <option value="VITRINA_PROFESIONAL">Vitrina profesional</option>
              <option value="PUBLICACION_DESTACADA">
                Publicación destacada
              </option>
              <option value="PUBLICACION_ESPECIAL">Publicación especial</option>
            </Lista>

            <Lista
              value={filtrosFormulario.estado || ""}
              onChange={(event) =>
                setFiltrosFormulario((actual) => ({
                  ...actual,
                  estado: event.target.value,
                }))
              }
              className="rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-[13px] text-neutral-900 outline-none focus:border-neutral-900"
            >
              <option value="">Todos los estados</option>
              <option value="SOLICITADO">Solicitados</option>
              <option value="PENDIENTE_PAGO">Pendientes de pago</option>
              <option value="ACTIVO">Activos</option>
              <option value="SUSPENDIDO_PAGO">Suspendidos por pago</option>
              <option value="VENCIDO">Vencidos</option>
              <option value="CANCELADO">Cancelados</option>
            </Lista>

            <CampoFecha
              tipo="date"
              value={filtrosFormulario.fechaDesde || ""}
              onChange={(event) =>
                setFiltrosFormulario((actual) => ({
                  ...actual,
                  fechaDesde: event.target.value,
                }))
              }
              className="rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-[13px] text-neutral-900 outline-none focus:border-neutral-900"
            />

            <CampoFecha
              tipo="date"
              value={filtrosFormulario.fechaHasta || ""}
              onChange={(event) =>
                setFiltrosFormulario((actual) => ({
                  ...actual,
                  fechaHasta: event.target.value,
                }))
              }
              className="rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-[13px] text-neutral-900 outline-none focus:border-neutral-900"
            />
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-yellow-400 px-4 py-2 text-[13px] font-extrabold text-black transition hover:bg-yellow-300"
            >
              <Search size={15} />
              Buscar
            </button>

            <button
              type="button"
              onClick={limpiarFiltros}
              className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-[#fafafa] px-4 py-2 text-[13px] font-bold text-neutral-900 transition hover:bg-neutral-100"
            >
              <Eraser size={15} />
              Limpiar
            </button>
          </div>
        </form>

        <section className="mt-5 overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-sm">
          <div className="border-b border-neutral-200 p-4">
            <h2 className="text-[17px] font-extrabold leading-tight">
              Solicitudes y servicios
            </h2>
            <p className="mt-1 text-[12px] leading-4 text-neutral-600">
              Confirmá el pago y activá cada beneficio desde esta tabla.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="tv-tarjetas min-w-full divide-y divide-neutral-200 text-left">
              <thead className="bg-[#fafafa] text-[11px] uppercase tracking-wide text-neutral-600">
                <tr>
                  <th className="px-4 py-3 font-bold">Fecha</th>
                  <th className="px-4 py-3 font-bold">Vendedor</th>
                  <th className="px-4 py-3 font-bold">Servicio</th>
                  <th className="px-4 py-3 font-bold">Publicación</th>
                  <th className="px-4 py-3 font-bold">Estado</th>
                  <th className="px-4 py-3 font-bold">Vigencia</th>
                  <th className="px-4 py-3 font-bold">Pago</th>
                  <th className="px-4 py-3 text-right font-bold">Acciones</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-neutral-200 text-[13px]">
                {resultado.items.map((servicio) => (
                  <tr
                    key={servicio.id}
                    className="transition hover:bg-neutral-100"
                  >
                    <td data-col="Fecha" className="whitespace-nowrap px-4 py-3.5 text-neutral-700">
                      {formatearFecha(servicio.fechaSolicitud)}
                    </td>

                    <td data-col="Vendedor" className="px-4 py-3.5">
                      <div className="flex items-start gap-2">
                        <Store
                          className="mt-0.5 shrink-0 text-[#7a5a00]"
                          size={15}
                        />

                        <div>
                          <p className="font-semibold leading-5 text-neutral-900">
                            {servicio.nombreNegocio}
                          </p>
                          <p className="text-[11px] text-neutral-600">
                            #{servicio.idVendedor}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td data-col="Servicio" className="px-4 py-3.5 font-medium text-neutral-800">
                      {obtenerNombreTipo(servicio.tipoServicio)}
                    </td>

                    <td data-col="Publicación" className="max-w-[270px] px-4 py-3.5 text-neutral-700">
                      {servicio.idPublicacion ? (
                        <div>
                          <p className="line-clamp-2 font-medium leading-5 text-neutral-800">
                            {servicio.tituloPublicacion || "Sin título"}
                          </p>

                          <div className="mt-1">
                            <span className="inline-flex rounded-md border border-neutral-200 bg-[#fafafa] px-2 py-0.5 text-[10px] font-bold text-neutral-600">
                              ID publicación: #{servicio.idPublicacion}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <span className="text-neutral-600">—</span>
                      )}
                    </td>

                    <td data-col="Estado" className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-extrabold ${obtenerClaseEstado(
                          servicio.estado,
                        )}`}
                      >
                        {servicio.estado}
                      </span>
                    </td>

                    <td data-col="Vigencia" className="whitespace-nowrap px-4 py-3.5 text-[12px] leading-5 text-neutral-700">
                      <div>{formatearFecha(servicio.fechaInicio)}</div>
                      <div className="text-neutral-600">
                        hasta {formatearFecha(servicio.fechaFin)}
                      </div>
                    </td>

                    <td data-col="Pago" className="whitespace-nowrap px-4 py-3.5">
                      {servicio.fechaPago ? (
                        <>
                          <p className="text-[13px] font-extrabold text-emerald-700">
                            {formatearMonto(servicio.monto)}
                          </p>
                          <p className="text-[11px] text-neutral-600">
                            {servicio.medioPago || "—"}
                          </p>
                        </>
                      ) : (
                        <span className="text-neutral-600">—</span>
                      )}
                    </td>

                    <td data-col="Acciones" className="whitespace-nowrap px-4 py-3.5 text-right">
                      <div className="flex flex-wrap justify-end gap-2">
                        {servicio.estado !== ESTADOS_SERVICIO_PREMIUM.ACTIVO &&
                          servicio.estado !==
                            ESTADOS_SERVICIO_PREMIUM.CANCELADO &&
                          servicio.estado !==
                            ESTADOS_SERVICIO_PREMIUM.SUSPENDIDO_PAGO && (
                            <button
                              type="button"
                              onClick={() => activarServicio(servicio)}
                              className="rounded-lg bg-yellow-400 px-3 py-2 text-[11px] font-extrabold text-black transition hover:bg-yellow-300"
                            >
                              Confirmar pago y activar
                            </button>
                          )}

                        {servicio.tipoServicio ===
                          TIPOS_SERVICIO_PREMIUM.VITRINA_PROFESIONAL &&
                          servicio.estado ===
                            ESTADOS_SERVICIO_PREMIUM.ACTIVO && (
                            <button
                              type="button"
                              onClick={() => suspenderServicio(servicio)}
                              className="inline-flex items-center gap-1 rounded-lg bg-orange-50 px-3 py-2 text-[11px] font-extrabold text-orange-700 transition hover:bg-orange-500 hover:text-neutral-900"
                            >
                              <PauseCircle size={13} />
                              Suspender pago
                            </button>
                          )}

                        {servicio.tipoServicio ===
                          TIPOS_SERVICIO_PREMIUM.VITRINA_PROFESIONAL &&
                          servicio.estado ===
                            ESTADOS_SERVICIO_PREMIUM.SUSPENDIDO_PAGO && (
                            <button
                              type="button"
                              onClick={() => reactivarServicio(servicio)}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-2 text-[11px] font-extrabold text-emerald-700 transition hover:bg-[#0f5530] hover:text-white"
                            >
                              <PlayCircle size={13} />
                              Reactivar
                            </button>
                          )}

                        {servicio.estado !==
                          ESTADOS_SERVICIO_PREMIUM.CANCELADO && (
                          <button
                            type="button"
                            onClick={() => cancelarServicio(servicio)}
                            className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-3 py-2 text-[11px] font-extrabold text-red-700 transition hover:bg-red-500 hover:text-white"
                          >
                            <XCircle size={13} />
                            Cancelar
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}

                {!cargando && resultado.items.length === 0 && (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-4 py-10 text-center text-[13px] text-neutral-600"
                    >
                      No hay servicios Premium para los filtros seleccionados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {cargando && (
            <div className="border-t border-neutral-200 px-4 py-5 text-center text-[13px] text-[#7a5a00]">
              Cargando servicios Premium...
            </div>
          )}

          <div className="flex flex-col gap-3 border-t border-neutral-200 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-[12px] text-neutral-600">
              Total de registros:{" "}
              <b className="text-neutral-900">{resultado.totalRegistros}</b>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Lista
                value={tamanioPagina}
                onChange={(event) =>
                  cambiarTamanioPagina(Number(event.target.value))
                }
                className="rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-[12px] text-neutral-900"
              >
                <option value="10">10 por página</option>
                <option value="20">20 por página</option>
                <option value="50">50 por página</option>
              </Lista>

              <button
                type="button"
                disabled={paginaActual <= 1}
                onClick={() => cambiarPagina(paginaActual - 1)}
                className="rounded-lg border border-neutral-200 bg-[#fafafa] p-2 text-neutral-900 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={15} />
              </button>

              <span className="text-[12px] text-neutral-700">
                Página <b className="text-neutral-900">{paginaActual}</b> de{" "}
                <b className="text-neutral-900">{totalPaginas}</b>
              </span>

              <button
                type="button"
                disabled={
                  paginaActual >= totalPaginas || resultado.totalRegistros === 0
                }
                onClick={() => cambiarPagina(paginaActual + 1)}
                className="rounded-lg border border-neutral-200 bg-[#fafafa] p-2 text-neutral-900 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default ServiciosPremiumAdmin;
