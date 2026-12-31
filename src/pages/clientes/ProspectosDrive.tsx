import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  Bike,
  CheckCircle2,
  ChevronDown,
  Clock3,
  ExternalLink,
  FileSpreadsheet,
  Filter,
  Home,
  Loader2,
  MapPin,
  RefreshCcw,
  Search,
  ShieldCheck,
  Sparkles,
  X,
  AlertCircle,
  NotebookPen,
  CalendarDays,
} from "lucide-react";
import Panel from "./Panel";
import BotonVolverPanel from "./components/BotonVolverPanel";
import { useUsuario } from "../../context/UsuarioContext";
import {
  cambiarGestionProspecto,
  listarProspectosDrive,
  obtenerEstadoSincronizacionDrive,
  sincronizarProspectosDrive,
  type EstadoProspecto,
  type EstadoTrabajoDrive,
  type ListadoProspectosDrive,
  type ProspectoDrive,
  type RubroProspectos,
} from "../../api/prospectosDriveService";
import Lista from "../../propios/Lista";

const ESTADOS: Array<{ valor: EstadoProspecto; texto: string }> = [
  { valor: "NUEVO", texto: "Nuevo" },
  { valor: "EN_REVISION", texto: "En revisión" },
  { valor: "CONTACTADO", texto: "Contactado" },
  { valor: "DESCARTADO", texto: "Descartado" },
];
const claseEstado: Record<EstadoProspecto, string> = {
  NUEVO: "border-[#ecd58a] bg-[#fff6d6] text-[#7a5a00]",
  EN_REVISION: "border-sky-200 bg-sky-50 text-sky-700",
  CONTACTADO: "border-emerald-200 bg-emerald-50 text-emerald-700",
  DESCARTADO: "border-neutral-200 bg-neutral-100 text-neutral-600",
};
const formatoFecha = (valor: string | null) => {
  if (!valor) return "Sin sincronizar";
  const fecha = new Date(valor.endsWith("Z") ? valor : `${valor}Z`);
  return Number.isNaN(fecha.getTime())
    ? "Sin fecha"
    : fecha.toLocaleString("es-PY", {
        timeZone: "America/Asuncion",
        dateStyle: "short",
        timeStyle: "short",
      });
};
const textoError = (error: unknown) => {
  const e = error as {
    response?: { status?: number; data?: { message?: string } };
    message?: string;
  };
  if (e?.response?.status === 401 || e?.response?.status === 403)
    return "Solo administradores pueden consultar las investigaciones.";
  return (
    e?.response?.data?.message ||
    e?.message ||
    "No se pudieron cargar las investigaciones."
  );
};
const etiqueta = (valor?: string | null) => valor?.trim() || "No consta";

function Info({ titulo, valor }: { titulo: string; valor?: string | null }) {
  return (
    <div className="space-y-1">
      <dt className="text-xs uppercase tracking-wide text-neutral-600">
        {titulo}
      </dt>
      <dd className="break-words text-sm text-neutral-800">{etiqueta(valor)}</dd>
    </div>
  );
}

function ModalProspecto({
  prospecto,
  cerrando,
  guardando,
  guardar,
}: {
  prospecto: ProspectoDrive;
  cerrando: () => void;
  guardando: boolean;
  guardar: (estado: EstadoProspecto, notas: string) => Promise<void>;
}) {
  const [estado, setEstado] = useState<EstadoProspecto>(
    prospecto.estadoGestion,
  );
  const [notas, setNotas] = useState(prospecto.notasGestion || "");
  const [error, setError] = useState("");
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") cerrando();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [cerrando]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) cerrando();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-prospecto"
        className="max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-neutral-200 bg-white p-5 shadow-2xl sm:p-7"
      >
        <header className="flex items-start justify-between gap-4">
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-[#7a5a00]">
              Detalle de oportunidad
            </p>
            <h2
              id="titulo-prospecto"
              className="text-xl font-bold leading-snug text-neutral-900"
            >
              {prospecto.solicitudCompra}
            </h2>
          </div>
          <button
            type="button"
            onClick={cerrando}
            aria-label="Cerrar detalle"
            className="rounded-xl bg-neutral-100 p-2 hover:bg-neutral-100"
          >
            <X size={20} />
          </button>
        </header>
        <div className="mt-6 grid gap-4 rounded-2xl border border-neutral-200 bg-white p-4 sm:grid-cols-2">
          <Info
            titulo="Zona buscada"
            valor={[prospecto.distrito, prospecto.departamento]
              .filter(Boolean)
              .join(" · ")}
          />
          <Info titulo="Fuente" valor={prospecto.fuente} />
          <Info
            titulo="Fecha publicación"
            valor={prospecto.fechaPublicacionOriginal}
          />
          <Info titulo="Prioridad" valor={prospecto.prioridad} />
          <Info
            titulo="Presupuesto confirmado"
            valor={prospecto.presupuestoConfirmadoGs}
          />
          <Info
            titulo="Importe mostrado (no confirmado)"
            valor={prospecto.importeMostradoGs}
          />
          <Info titulo="Nivel de confianza" valor={prospecto.confianza} />
          <Info
            titulo="Verificación de vigencia"
            valor={prospecto.estadoFuente}
          />
          <div className="sm:col-span-2">
            <Info titulo="Evidencia" valor={prospecto.motivoConfianza} />
          </div>
          <div className="sm:col-span-2">
            <Info
              titulo="Observaciones de investigación"
              valor={prospecto.observaciones}
            />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          {prospecto.urlOriginal && (
            <a
              href={prospecto.urlOriginal}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-neutral-900 hover:bg-amber-300"
            >
              <ExternalLink size={17} /> Ver anuncio original
            </a>
          )}
          {prospecto.urlPlanilla && (
            <a
              href={prospecto.urlPlanilla}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 px-4 py-2.5 text-sm text-neutral-800 hover:bg-neutral-100"
            >
              <FileSpreadsheet size={17} /> Abrir planilla
            </a>
          )}
        </div>
        <div className="mt-6 border-t border-neutral-200 pt-5">
          <div className="mb-4 flex items-center gap-2 font-semibold">
            <NotebookPen size={18} className="text-[#7a5a00]" /> Seguimiento
            comercial
          </div>
          <label
            className="block text-xs font-medium text-neutral-600"
            htmlFor="estado-gestion"
          >
            Estado del prospecto
          </label>
          <Lista
            id="estado-gestion"
            value={estado}
            onChange={(e) => setEstado(e.target.value as EstadoProspecto)}
            style={{ colorScheme: "light" }}
            className="mt-2 w-full rounded-xl border border-neutral-300 bg-white p-3 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
          >
            {ESTADOS.map((x) => (
              <option
                key={x.valor}
                value={x.valor}
                className="bg-white text-neutral-900"
              >
                {x.texto}
              </option>
            ))}
          </Lista>
          <label
            htmlFor="notas-gestion"
            className="mt-4 block text-xs font-medium text-neutral-600"
          >
            Notas internas
          </label>
          <textarea
            id="notas-gestion"
            maxLength={2000}
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            rows={3}
            placeholder="Ej.: Verificar vigencia del anuncio antes de contactar"
            className="mt-2 w-full resize-y rounded-xl border border-neutral-300 bg-white p-3 text-sm text-neutral-900 placeholder:text-neutral-600 focus:border-neutral-900 focus:outline-none"
          />
          {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
          <div className="mt-4 flex justify-end gap-3">
            <button
              type="button"
              onClick={cerrando}
              className="rounded-xl px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-100"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={guardando}
              onClick={async () => {
                try {
                  setError("");
                  await guardar(estado, notas);
                } catch (e) {
                  setError(textoError(e));
                }
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-neutral-900 disabled:opacity-50"
            >
              {guardando && <Loader2 size={16} className="animate-spin" />}{" "}
              Guardar seguimiento
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

/** Menú propio: evita el desplegable blanco nativo de Windows/Chrome. */
function FiltroEstadoProspectos({
  valor,
  alCambiar,
}: {
  valor: EstadoProspecto | "";
  alCambiar: (estado: EstadoProspecto | "") => void;
}) {
  const [abierto, setAbierto] = useState(false);
  const contenedor = useRef<HTMLDivElement>(null);
  const opciones = [{ valor: "" as const, texto: "Todos" }, ...ESTADOS];

  useEffect(() => {
    if (!abierto) return;
    const cerrarAlSalir = (evento: MouseEvent) => {
      if (!contenedor.current?.contains(evento.target as Node))
        setAbierto(false);
    };
    const cerrarConEscape = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") {
        setAbierto(false);
        contenedor.current?.querySelector<HTMLButtonElement>("button")?.focus();
      }
    };
    document.addEventListener("mousedown", cerrarAlSalir);
    document.addEventListener("keydown", cerrarConEscape);
    return () => {
      document.removeEventListener("mousedown", cerrarAlSalir);
      document.removeEventListener("keydown", cerrarConEscape);
    };
  }, [abierto]);

  const nombre =
    opciones.find((item) => item.valor === valor)?.texto ?? "Todos";

  return (
    <div ref={contenedor} className="relative shrink-0">
      <button
        type="button"
        aria-label="Filtrar por estado"
        aria-haspopup="listbox"
        aria-expanded={abierto}
        onClick={() => setAbierto((anterior) => !anterior)}
        className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-neutral-200 bg-white px-3 text-sm font-medium text-neutral-900 transition-colors hover:border-neutral-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
      >
        <Filter size={17} className="text-[#7a5a00]" aria-hidden="true" />
        <span>{nombre}</span>
        <ChevronDown
          size={16}
          className={`text-neutral-600 transition-transform ${abierto ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>
      {abierto && (
        <div
          role="listbox"
          aria-label="Estado comercial"
          className="absolute right-0 top-full z-30 mt-2 min-w-[180px] overflow-hidden rounded-xl border border-neutral-200 bg-white p-1.5 text-neutral-900 shadow-2xl shadow-black/10"
        >
          {opciones.map((opcion) => (
            <button
              key={opcion.valor}
              type="button"
              role="option"
              aria-selected={valor === opcion.valor}
              onClick={() => {
                alCambiar(opcion.valor);
                setAbierto(false);
              }}
              className={`block w-full rounded-lg px-3 py-2.5 text-left text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-neutral-900 ${valor === opcion.valor ? "bg-[#fff6d6] font-semibold text-[#7a5a00]" : "text-neutral-800 hover:bg-neutral-100"}`}
            >
              {opcion.texto}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ProspectosDrive() {
  const { esAdmin } = useUsuario();
  const [rubro, setRubro] = useState<RubroProspectos>("INMUEBLES");
  const [estado, setEstado] = useState<EstadoProspecto | "">("");
  const [texto, setTexto] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [pagina, setPagina] = useState(1);
  const [datos, setDatos] = useState<ListadoProspectosDrive | null>(null);
  const [cargando, setCargando] = useState(true);
  const [sincronizando, setSincronizando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [estadoTrabajo, setEstadoTrabajo] = useState<EstadoTrabajoDrive | null>(null);
  const [seleccionado, setSeleccionado] = useState<ProspectoDrive | null>(null);
  const porPagina = 20;
  const ultimaFinalizacionProcesada = useRef<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setBusqueda(texto.trim());
      setPagina(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [texto]);

  const cargar = useCallback(
    async (silencioso = false) => {
      if (!esAdmin) {
        setCargando(false);
        return;
      }
      if (!silencioso) setCargando(true);
      try {
        const r = await listarProspectosDrive({
          rubro,
          estado,
          buscar: busqueda,
          pagina,
          porPagina,
        });
        setDatos(r);
        setError("");
      } catch (e) {
        setError(textoError(e));
      } finally {
        setCargando(false);
      }
    },
    [esAdmin, rubro, estado, busqueda, pagina],
  );

  useEffect(() => {
    void cargar();
  }, [cargar]);
  useEffect(() => {
    const timer = window.setInterval(() => {
      void cargar(true);
    }, 60000);
    return () => window.clearInterval(timer);
  }, [cargar]);

  // El backend responde 202 al encolar; el resultado llega después por el endpoint de estado.
  useEffect(() => {
    if (!esAdmin) return;
    let cancelado = false;
    const consultar = async () => {
      try {
        const actual = await obtenerEstadoSincronizacionDrive();
        if (cancelado) return;
        setEstadoTrabajo((anterior) => {
          // Evitar mostrar un resultado anterior como si fuera la ejecución actual.
          if (anterior?.estado === "pendiente" && actual.estado === "inactivo") return anterior;
          return actual;
        });
        if (actual.estado === "pendiente" || actual.estado === "ejecutando") {
          setSincronizando(true);
        } else {
          setSincronizando(false);
        }
        if (actual.estado === "completado" && actual.finUtc &&
            ultimaFinalizacionProcesada.current !== actual.finUtc) {
          ultimaFinalizacionProcesada.current = actual.finUtc;
          await cargar(true);
        }
      } catch {
        // La carga del listado sigue funcionando aunque el estado no esté disponible.
      }
    };
    void consultar();
    const intervalo = window.setInterval(() => { void consultar(); }, 5000);
    return () => { cancelado = true; window.clearInterval(intervalo); };
  }, [esAdmin, cargar]);

  const sincronizar = async () => {
    setSincronizando(true);
    setAviso("");
    setError("");
    try {
      const trabajo = await sincronizarProspectosDrive();
      setEstadoTrabajo(trabajo);
      setAviso("Solicitud recibida. La sincronización se está procesando en segundo plano.");
    } catch (e) {
      setError(textoError(e));
      setSincronizando(false);
    }
  };
  const procesandoDrive = sincronizando || estadoTrabajo?.estado === "pendiente" || estadoTrabajo?.estado === "ejecutando";
  const resultadoDrive = estadoTrabajo?.estado === "completado" ? estadoTrabajo.resultado : null;
  const textoEstadoDrive = estadoTrabajo?.estado === "pendiente"
    ? "Sincronización pendiente de ejecución…"
    : estadoTrabajo?.estado === "ejecutando"
      ? "Sincronización de Google Drive en curso…"
      : estadoTrabajo?.estado === "fallido"
        ? estadoTrabajo.error || "La sincronización falló. Revisá los logs del servidor."
        : resultadoDrive
          ? `Drive actualizado: ${resultadoDrive.planillas} planillas · ${resultadoDrive.filasNuevas} nuevos · ${resultadoDrive.filasRepetidas} repetidos omitidos.`
          : estadoTrabajo?.estado === "completado"
            ? "Sincronización finalizada. Actualizá el listado para verificar los registros."
            : aviso;
  const guardar = async (estadoNuevo: EstadoProspecto, notas: string) => {
    if (!seleccionado) return;
    setGuardando(true);
    try {
      await cambiarGestionProspecto(seleccionado.id, rubro, estadoNuevo, notas);
      setSeleccionado(null);
      setAviso(
        "Seguimiento actualizado. Los datos de investigación no se modificaron.",
      );
      await cargar(true);
    } finally {
      setGuardando(false);
    }
  };
  const paginas = Math.max(1, Math.ceil((datos?.total || 0) / porPagina));
  const registros = useMemo(() => datos?.items ?? [], [datos]);

  return (
    <div className="min-h-screen bg-[#f7f7f7] text-neutral-900 md:flex">
      <aside className="tv-panel-tira w-full border-r border-neutral-200 bg-white p-3 md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0 md:overflow-auto">
        <Panel />
      </aside>
      <main className="mx-auto w-full min-w-0 max-w-7xl space-y-6 p-4 pb-24 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-start gap-3">
              <BotonVolverPanel className="mt-1" />
              <div className="flex min-w-0 items-center gap-3">
                <span className="rounded-2xl bg-[#fff6d6] p-3 text-[#7a5a00]">
                  <Sparkles size={26} />
                </span>
                <div>
                  <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                    Investigaciones comerciales
                  </h1>
                  <p className="mt-1 text-sm text-neutral-600">
                    Oportunidades detectadas en Drive, sin esperar al informe
                    diario.
                  </p>
                </div>
              </div>
            </div>
          </div>
          {esAdmin && (
            <button
              type="button"
              disabled={procesandoDrive}
              onClick={sincronizar}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-3 text-sm font-bold text-neutral-900 hover:bg-amber-300 disabled:opacity-60"
            >
              <RefreshCcw
                size={17}
                className={procesandoDrive ? "animate-spin" : ""}
              />{" "}
              {procesandoDrive ? "Sincronizando…" : "Sincronizar Drive"}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200 bg-white p-3 sm:p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-2 text-xs font-semibold uppercase tracking-wide text-neutral-600">
              Rubro
            </span>
            {(
              [
                { valor: "INMUEBLES", texto: "Inmuebles", icono: Home },
                { valor: "MOTOS", texto: "Motos", icono: Bike },
              ] as const
            ).map(({ valor, texto, icono: Icono }) => (
              <button
                key={valor}
                type="button"
                onClick={() => {
                  setRubro(valor);
                  setPagina(1);
                  setEstado("");
                  setTexto("");
                  setSeleccionado(null);
                }}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${rubro === valor ? "bg-amber-400 text-neutral-900" : "bg-[#fafafa] text-neutral-700 hover:bg-neutral-100"}`}
              >
                <Icono size={17} /> {texto}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 text-xs text-neutral-600">
            <Clock3 size={15} /> Última sincronización:{" "}
            <span className="font-medium text-neutral-800">
              {formatoFecha(datos?.ultimaSincronizacionUtc ?? null)}
            </span>
          </div>
        </div>

        {!esAdmin && (
          <div className="rounded-2xl border border-[#ecd58a] bg-[#fff6d6] p-5 text-[#7a5a00]">
            Solo un administrador puede acceder a investigaciones comerciales.
          </div>
        )}
        {esAdmin && (
          <>
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
              >
                <AlertCircle size={19} className="shrink-0" /> {error}
              </div>
            )}
            {textoEstadoDrive && (
              <div
                role="status"
                className={`flex items-start gap-2 rounded-xl border p-4 text-sm ${estadoTrabajo?.estado === "fallido" ? "border-red-200 bg-red-50 text-red-800" : procesandoDrive ? "border-sky-200 bg-sky-50 text-sky-800" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}
              >
                {procesandoDrive ? <Loader2 size={19} className="shrink-0 animate-spin" /> : estadoTrabajo?.estado === "fallido" ? <AlertCircle size={19} className="shrink-0" /> : <CheckCircle2 size={19} className="shrink-0" />}
                {textoEstadoDrive}
              </div>
            )}
            {datos &&
              !datos.ultimaSincronizacionExitosa &&
              datos.ultimaSincronizacionUtc && (
                <div className="rounded-xl border border-[#ecd58a] bg-[#fff6d6] p-3 text-sm text-[#7a5a00]">
                  La última sincronización falló. Los registros existentes
                  siguen disponibles; comprobá el acceso de Google Drive en el
                  servidor.
                </div>
              )}
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {[
                {
                  nombre: "Total detectados",
                  valor: datos?.total ?? 0,
                  icono: Search,
                  ayuda: "Según los filtros actuales",
                },
                {
                  nombre: "Nuevos",
                  valor: datos?.nuevos ?? 0,
                  icono: Sparkles,
                  ayuda: "Sin revisión comercial",
                },
                {
                  nombre: "En revisión",
                  valor: datos?.enRevision ?? 0,
                  icono: Clock3,
                  ayuda: "Pendientes de validar",
                },
                {
                  nombre: "Contactados",
                  valor: datos?.contactados ?? 0,
                  icono: ShieldCheck,
                  ayuda: "Con seguimiento registrado",
                },
              ].map(({ nombre, valor, icono: Icono, ayuda }) => (
                <div
                  key={nombre}
                  className="rounded-2xl border border-neutral-200 bg-white p-5"
                >
                  <div className="mb-3 flex items-center justify-between text-neutral-600">
                    <span className="text-sm">{nombre}</span>
                    <Icono size={18} className="text-[#7a5a00]" />
                  </div>
                  <p className="text-3xl font-bold">{valor}</p>
                  <p className="mt-1 text-xs text-neutral-600">{ayuda}</p>
                </div>
              ))}
            </div>
            <div className="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold">
                    {rubro === "INMUEBLES"
                      ? "Compradores de inmuebles"
                      : "Interesados en motocicletas"}
                  </h2>
                  <p className="mt-1 text-xs text-neutral-600">
                    La detección indica interés, no confirma que la compra siga
                    vigente.
                  </p>
                </div>
                <div className="flex w-full flex-wrap gap-2 sm:w-auto">
                  <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-neutral-200 bg-white px-3 sm:w-60">
                    <Search size={18} className="shrink-0 text-neutral-600" />
                    <input
                      value={texto}
                      onChange={(e) => setTexto(e.target.value)}
                      placeholder="Buscar por zona, fuente..."
                      aria-label="Buscar prospectos"
                      className="w-full min-w-0 bg-transparent py-2.5 text-sm text-neutral-900 outline-none placeholder:text-neutral-600"
                    />
                  </label>
                  <FiltroEstadoProspectos
                    valor={estado}
                    alCambiar={(nuevo) => {
                      setEstado(nuevo);
                      setPagina(1);
                    }}
                  />
                </div>
              </div>
              <div className="mt-5 overflow-x-auto">
                <table className="tv-tarjetas w-full min-w-[750px] text-left text-sm">
                  <thead className="border-b border-neutral-200 text-xs font-semibold uppercase tracking-wider text-neutral-600">
                    <tr>
                      <th className="pb-4 pr-4">Interés detectado</th>
                      <th className="pb-4 pr-4">Ubicación</th>
                      <th className="pb-4 pr-4">Fuente / publicación</th>
                      <th className="pb-4 pr-4">Prioridad</th>
                      <th className="pb-4 pr-4">Gestión</th>
                      <th className="pb-4 text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200">
                    {registros.map((p) => (
                      <tr key={p.id} className="hover:bg-neutral-100">
                        <td data-col="Interés detectado" className="max-w-xs py-4 pr-4 align-top">
                          <p className="line-clamp-3 font-medium leading-relaxed text-neutral-900">
                            {p.solicitudCompra}
                          </p>
                          <span className="mt-2 inline-block text-xs text-neutral-600">
                            Confianza: {etiqueta(p.confianza)}
                          </span>
                        </td>
                        <td data-col="Ubicación" className="py-4 pr-4 align-top">
                          <div className="flex items-start gap-1.5 text-neutral-700">
                            <MapPin
                              size={16}
                              className="mt-0.5 shrink-0 text-neutral-600"
                            />
                            <span>{etiqueta(p.distrito)}</span>
                          </div>
                        </td>
                        <td data-col="Fuente / publicación" className="py-4 pr-4 align-top">
                          <p className="text-neutral-700">{etiqueta(p.fuente)}</p>
                          <p className="mt-1 text-xs text-neutral-600">
                            {etiqueta(p.fechaPublicacionOriginal)}
                          </p>
                        </td>
                        <td data-col="Prioridad" className="py-4 pr-4 align-top">
                          <span
                            className={`rounded-full border px-2.5 py-1 text-xs ${p.prioridad?.toLowerCase() === "alta" ? "border-[#ecd58a] bg-[#fff6d6] text-[#7a5a00]" : "border-neutral-200 bg-[#fafafa] text-neutral-700"}`}
                          >
                            {etiqueta(p.prioridad)}
                          </span>
                        </td>
                        <td data-col="Gestión" className="py-4 pr-4 align-top">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-1 text-xs ${claseEstado[p.estadoGestion]}`}
                          >
                            {ESTADOS.find((s) => s.valor === p.estadoGestion)
                              ?.texto || p.estadoGestion}
                          </span>
                        </td>
                        <td data-col="Acción" className="py-4 text-right align-top">
                          <button
                            type="button"
                            onClick={() => setSeleccionado(p)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#ecd58a] px-3 py-2 text-xs font-semibold text-[#7a5a00] hover:bg-[#fff6d6]"
                          >
                            Ver detalle <ArrowUpRight size={15} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!cargando && !error && registros.length === 0 && (
                  <div className="py-16 text-center">
                    <FileSpreadsheet
                      size={34}
                      className="mx-auto mb-3 text-neutral-600"
                    />
                    <p className="font-semibold text-neutral-800">
                      No hay registros para mostrar
                    </p>
                    <p className="mt-2 text-sm text-neutral-600">
                      Probá quitando filtros o sincronizando la carpeta de
                      Drive.
                    </p>
                  </div>
                )}
                {cargando && (
                  <div className="flex justify-center gap-2 py-12 text-sm text-neutral-600">
                    <Loader2 className="animate-spin" size={18} /> Cargando
                    investigaciones...
                  </div>
                )}
              </div>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 pt-4 text-xs text-neutral-600">
                <span>
                  {datos?.total ?? 0} registros filtrados · página {pagina} de{" "}
                  {paginas}
                </span>
                <div className="flex gap-2">
                  <button
                    disabled={pagina <= 1}
                    onClick={() => setPagina((p) => p - 1)}
                    className="rounded-lg border border-neutral-200 px-3 py-2 disabled:opacity-30"
                  >
                    Anterior
                  </button>
                  <button
                    disabled={pagina >= paginas}
                    onClick={() => setPagina((p) => p + 1)}
                    className="rounded-lg border border-neutral-200 px-3 py-2 disabled:opacity-30"
                  >
                    Siguiente
                  </button>
                </div>
              </div>
            </div>
            <p className="flex items-start gap-2 text-xs text-neutral-600">
              <CalendarDays size={15} className="shrink-0" /> Los importes
              mostrados en anuncios no equivalen necesariamente a presupuestos
              confirmados. Verificá la vigencia y evitá mensajes no solicitados.
            </p>
          </>
        )}
      </main>
      {seleccionado && (
        <ModalProspecto
          key={seleccionado.id}
          prospecto={seleccionado}
          guardando={guardando}
          guardar={guardar}
          cerrando={() => setSeleccionado(null)}
        />
      )}
    </div>
  );
}
