// src/pages/clientes/ListarInteresados.tsx

import React, { useCallback, useEffect, useMemo, useState } from "react";

import Swal from "sweetalert2";

import {
  ChevronLeft,
  ChevronRight,
  Clock3,
  Search,
  SlidersHorizontal,
} from "lucide-react";

import { obtenerInteresados } from "../../api/clientesService";
import { FiltroInteresadosRequest, Interesado } from "../../types/clientes";

import {
  esFechaServidorDeHoyEnParaguay,
  formatearFechaHoraServidorParaguay,
} from "../../utils/fechaServidor";
import Lista from "../../propios/Lista";
import CampoFecha from "../../propios/CampoFecha";

interface Props {
  seleccionado: Interesado | null;
  setSeleccionado: (i: Interesado | null) => void;
  recargarLista: boolean;
  setRecargarLista: (v: boolean) => void;
}

const filtrosIniciales: FiltroInteresadosRequest = {
  nombre: "",
  estado: "Activo",
  origen: "",
  estadoConsulta: "",
  soloSeguimiento: false,
  soloSinRespuesta: false,
  soloSeguimientoVencido: false,
  fechaRegistroDesde: "",
  fechaRegistroHasta: "",
  fechaProximoContactoDesde: "",
  fechaProximoContactoHasta: "",
  numeroPagina: 1,
  registrosPorPagina: 20,
};

const fechaCorta = (fecha?: string | null) => {
  if (!fecha) {
    return "—";
  }

  const valor = new Date(fecha);

  if (Number.isNaN(valor.getTime())) {
    return "—";
  }

  return valor.toLocaleDateString("es-PY", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const fechaHora = (fecha?: string | null) =>
  formatearFechaHoraServidorParaguay(fecha, false);

const esConsultaDeHoy = (interesado: Interesado) =>
  esFechaServidorDeHoyEnParaguay(interesado.fechaUltimoMensajeCliente);

const estadoLabel = (estado?: string | null) => {
  switch (estado) {
    case "CONSULTANDO":
      return "Consultando";
    case "ESPERANDO_MODELO":
      return "Esperando modelo";
    case "CONSULTA_PROMO":
      return "Consultó promo";
    case "COTIZADO":
      return "Cotizado";
    case "PENDIENTE_ASESOR":
      return "Pendiente asesor";
    case "CREDITO_EN_PROCESO":
      return "Crédito en proceso";
    case "CONTADO_EN_PROCESO":
      return "Contado en proceso";
    case "DERIVADO_HUMANO":
      return "Atención humana";
    case "CERRADO":
      return "Cerrado";
    case "SIN_RESPUESTA":
      return "Sin respuesta";
    case "REGISTRADO":
      return "Registrado";
    default:
      return estado?.replaceAll("_", " ") || "Sin etapa";
  }
};

const estadoClass = (interesado: Interesado) => {
  if (interesado.estadoConsulta === "CERRADO") {
    return "border-rose-200 bg-rose-50 text-rose-700";
  }
  if (interesado.sinRespuesta) {
    return "border-red-200 bg-red-50 text-red-700";
  }

  switch (interesado.estadoGestion || interesado.estadoConsulta) {
    case "CREDITO_EN_PROCESO":
      return "border-[#ecd58a] bg-[#fff6d6] text-[#7a5a00]";
    case "CONTADO_EN_PROCESO":
      return "border-orange-200 bg-orange-50 text-orange-700";
    case "COTIZADO":
      return "border-sky-200 bg-sky-50 text-sky-700";
    case "DERIVADO_HUMANO":
    case "PENDIENTE_ASESOR":
      return "border-violet-200 bg-violet-50 text-violet-700";
    case "ESPERANDO_MODELO":
      return "border-indigo-200 bg-indigo-50 text-indigo-700";
    case "CONSULTA_PROMO":
      return "border-cyan-200 bg-sky-50 text-sky-800";
    case "SIN_RESPUESTA":
      return "border-red-200 bg-red-50 text-red-700";
    case "CERRADO":
      return "border-neutral-200 bg-neutral-100 text-neutral-600";
    default:
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }
};

const ListarInteresados: React.FC<Props> = ({
  seleccionado,
  setSeleccionado,
  recargarLista,
  setRecargarLista,
}) => {
  const [interesados, setInteresados] = useState<Interesado[]>([]);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const [cargando, setCargando] = useState(false);
  const [mostrarFiltros, setMostrarFiltros] = useState(false);

  const [borrador, setBorrador] =
    useState<FiltroInteresadosRequest>(filtrosIniciales);

  const [aplicados, setAplicados] =
    useState<FiltroInteresadosRequest>(filtrosIniciales);

  const cargarInteresados = useCallback(async () => {
    setCargando(true);

    try {
      const data = await obtenerInteresados({
        ...aplicados,

        nombre: aplicados.nombre?.trim() || undefined,

        estado: aplicados.estado || undefined,

        origen: aplicados.origen || undefined,

        estadoConsulta: aplicados.estadoConsulta || undefined,

        fechaRegistroDesde: aplicados.fechaRegistroDesde || undefined,

        fechaRegistroHasta: aplicados.fechaRegistroHasta || undefined,

        fechaProximoContactoDesde:
          aplicados.fechaProximoContactoDesde || undefined,

        fechaProximoContactoHasta:
          aplicados.fechaProximoContactoHasta || undefined,
      });

      setInteresados(data.items || []);
      setTotalRegistros(data.totalRegistros || 0);

      if (seleccionado && !data.items.some((x) => x.id === seleccionado.id)) {
        setSeleccionado(null);
      }
    } catch {
      Swal.fire("Error", "No se pudieron obtener los interesados.", "error");
    } finally {
      setCargando(false);
      setRecargarLista(false);
    }
  }, [aplicados, seleccionado, setRecargarLista, setSeleccionado]);

  useEffect(() => {
    void cargarInteresados();
  }, [cargarInteresados, recargarLista]);

  const totalPaginas = useMemo(
    () =>
      Math.max(
        1,
        Math.ceil(totalRegistros / Math.max(1, aplicados.registrosPorPagina)),
      ),
    [aplicados.registrosPorPagina, totalRegistros],
  );

  const aplicarFiltros = () => {
    setAplicados({
      ...borrador,
      numeroPagina: 1,
    });
  };

  const limpiarFiltros = () => {
    setBorrador(filtrosIniciales);
    setAplicados(filtrosIniciales);
  };

  const aplicarEstadoRapido = (
    estadoConsulta: string,
    soloSinRespuesta = false,
  ) => {
    const siguiente = {
      ...borrador,
      estadoConsulta,
      soloSinRespuesta,
      numeroPagina: 1,
    };

    setBorrador(siguiente);
    setAplicados(siguiente);
  };

  const cambiarPagina = (pagina: number) => {
    const segura = Math.min(totalPaginas, Math.max(1, pagina));

    setBorrador((actual) => ({
      ...actual,
      numeroPagina: segura,
    }));

    setAplicados((actual) => ({
      ...actual,
      numeroPagina: segura,
    }));
  };

  return (
    <aside className="w-full xl:w-[42%] 2xl:w-[38%] border-b xl:border-b-0 xl:border-r border-[#ecd58a] bg-white">
      <div className="p-4 border-b border-neutral-200 sticky top-0 z-10 bg-white backdrop-blur">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="text-lg font-bold text-neutral-900">
              Interesados y seguimiento
            </h2>
            <p className="text-xs text-neutral-600 mt-0.5">
              {totalRegistros} cliente
              {totalRegistros === 1 ? "" : "s"} encontrado
              {totalRegistros === 1 ? "" : "s"}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setMostrarFiltros((valor) => !valor)}
            className="h-9 w-9 rounded-lg border border-neutral-200 bg-white grid place-items-center text-neutral-700 hover:border-neutral-400 hover:text-neutral-900 transition"
            title="Filtros"
          >
            <SlidersHorizontal size={17} />
          </button>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            aplicarFiltros();
          }}
          className="flex gap-2"
        >
          <div className="relative flex-1">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-600"
            />

            <input
              value={borrador.nombre || ""}
              onChange={(event) =>
                setBorrador((actual) => ({
                  ...actual,
                  nombre: event.target.value,
                }))
              }
              placeholder="Nombre, teléfono, marca o modelo..."
              className="w-full h-10 pl-9 pr-3 rounded-lg bg-white border border-neutral-300 text-sm focus:outline-none focus:border-neutral-900"
            />
          </div>

          <button
            type="submit"
            className="h-10 px-4 rounded-lg bg-yellow-400 hover:bg-yellow-300 text-black font-bold text-sm"
          >
            Buscar
          </button>
        </form>

        <div
          className="tv-scroll-yellow flex gap-2 mt-3 overflow-x-auto pb-2"
          aria-label="Filtros rápidos por etapa comercial"
        >
          {(
            [
              {
                valor: "",
                etiqueta: "Todos",
                color: "yellow",
                sinRespuesta: false,
              },
              {
                valor: "",
                etiqueta: "Sin respuesta",
                color: "red",
                sinRespuesta: true,
              },
              {
                valor: "CONSULTANDO",
                etiqueta: "Consultando",
                color: "emerald",
                sinRespuesta: false,
              },
              {
                valor: "COTIZADO",
                etiqueta: "Cotizados",
                color: "sky",
                sinRespuesta: false,
              },
              {
                valor: "CREDITO_EN_PROCESO",
                etiqueta: "Crédito",
                color: "amber",
                sinRespuesta: false,
              },
              {
                valor: "CONTADO_EN_PROCESO",
                etiqueta: "Contado",
                color: "orange",
                sinRespuesta: false,
              },
              {
                valor: "PENDIENTE_ASESOR",
                etiqueta: "Pendiente asesor",
                color: "purple",
                sinRespuesta: false,
              },
              {
                valor: "DERIVADO_HUMANO",
                etiqueta: "Atención humana",
                color: "violet",
                sinRespuesta: false,
              },
              {
                valor: "ESPERANDO_MODELO",
                etiqueta: "Esperando modelo",
                color: "indigo",
                sinRespuesta: false,
              },
              {
                valor: "CONSULTA_PROMO",
                etiqueta: "Promociones",
                color: "cyan",
                sinRespuesta: false,
              },
              {
                valor: "CERRADO",
                etiqueta: "Cerrados",
                color: "rose",
                sinRespuesta: false,
              },
              {
                valor: "REGISTRADO",
                etiqueta: "Registrados",
                color: "slate",
                sinRespuesta: false,
              },
            ] as const
          ).map((item) => {
            const activo =
              aplicados.soloSinRespuesta === item.sinRespuesta &&
              aplicados.estadoConsulta === item.valor;
            const claseActiva: Record<string, string> = {
              yellow: "bg-yellow-400 border-yellow-400 text-black",
              red: "bg-red-400 border-red-400 text-neutral-900",
              emerald: "bg-emerald-400 border-emerald-400 text-neutral-900",
              sky: "bg-sky-400 border-sky-400 text-neutral-900",
              amber: "bg-amber-400 border-amber-400 text-neutral-900",
              orange: "bg-orange-400 border-orange-400 text-neutral-900",
              purple: "bg-purple-400 border-purple-400 text-neutral-900",
              violet: "bg-violet-400 border-violet-400 text-neutral-900",
              indigo: "bg-indigo-400 border-indigo-400 text-neutral-900",
              cyan: "bg-cyan-400 border-cyan-400 text-neutral-900",
              rose: "bg-rose-400 border-rose-400 text-neutral-900",
              slate: "bg-slate-300 border-neutral-200 text-neutral-900",
            };
            return (
              <button
                key={`${item.valor}-${item.sinRespuesta}`}
                type="button"
                aria-pressed={activo}
                onClick={() =>
                  aplicarEstadoRapido(item.valor, item.sinRespuesta)
                }
                className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-full border text-xs font-semibold transition-colors ${activo ? claseActiva[item.color] : "border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400 hover:text-neutral-900"}`}
              >
                {item.etiqueta}
              </button>
            );
          })}
        </div>
        <p className="mt-1 text-[10px] text-neutral-600">
          Las etapas reflejan el estado comercial registrado en el CRM; no son
          los estados de envío de WhatsApp.
        </p>

        {mostrarFiltros && (
          <div className="mt-3 p-3 rounded-xl border border-neutral-200 bg-white grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-neutral-600">Origen</span>
              <Lista
                value={borrador.origen || ""}
                onChange={(event) =>
                  setBorrador((actual) => ({
                    ...actual,
                    origen: event.target.value,
                  }))
                }
                className="w-full h-9 rounded bg-white border border-neutral-200 px-2"
              >
                <option value="">Todos</option>
                <option value="WHATSAPP">WhatsApp</option>
                <option value="MANUAL">Manual</option>
                <option value="MANUAL+WHATSAPP">Manual + WhatsApp</option>
              </Lista>
            </label>

            <label className="space-y-1">
              <span className="text-neutral-600">Estado del registro</span>
              <Lista
                value={borrador.estado || ""}
                onChange={(event) =>
                  setBorrador((actual) => ({
                    ...actual,
                    estado: event.target.value,
                  }))
                }
                className="w-full h-9 rounded bg-white border border-neutral-200 px-2"
              >
                <option value="">Todos</option>
                <option value="Activo">Activo</option>
                <option value="Inactivo">Inactivo</option>
              </Lista>
            </label>

            <label className="space-y-1">
              <span className="text-neutral-600">Registrado desde</span>
              <CampoFecha
                tipo="date"
                value={borrador.fechaRegistroDesde || ""}
                onChange={(event) =>
                  setBorrador((actual) => ({
                    ...actual,
                    fechaRegistroDesde: event.target.value,
                  }))
                }
                className="w-full h-9 rounded bg-white border border-neutral-200 px-2"
              />
            </label>

            <label className="space-y-1">
              <span className="text-neutral-600">Registrado hasta</span>
              <CampoFecha
                tipo="date"
                value={borrador.fechaRegistroHasta || ""}
                onChange={(event) =>
                  setBorrador((actual) => ({
                    ...actual,
                    fechaRegistroHasta: event.target.value,
                  }))
                }
                className="w-full h-9 rounded bg-white border border-neutral-200 px-2"
              />
            </label>

            <label className="flex items-center gap-2 sm:col-span-2">
              <input
                type="checkbox"
                checked={Boolean(borrador.soloSeguimiento)}
                onChange={(event) =>
                  setBorrador((actual) => ({
                    ...actual,
                    soloSeguimiento: event.target.checked,
                  }))
                }
                className="accent-neutral-900"
              />
              <span className="text-neutral-700">
                Solo los que requieren seguimiento
              </span>
            </label>

            <label className="flex items-center gap-2 sm:col-span-2">
              <input
                type="checkbox"
                checked={Boolean(borrador.soloSeguimientoVencido)}
                onChange={(event) =>
                  setBorrador((actual) => ({
                    ...actual,
                    soloSeguimientoVencido: event.target.checked,
                  }))
                }
                className="accent-neutral-900"
              />
              <span className="text-neutral-700">Solo seguimientos vencidos</span>
            </label>

            <div className="sm:col-span-2 flex gap-2 justify-end">
              <button
                type="button"
                onClick={limpiarFiltros}
                className="px-3 py-2 rounded-lg border border-neutral-200 text-neutral-700"
              >
                Limpiar
              </button>

              <button
                type="button"
                onClick={aplicarFiltros}
                className="px-3 py-2 rounded-lg bg-yellow-400 text-black font-bold"
              >
                Aplicar filtros
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="tv-scroll-yellow p-3 space-y-2 max-h-[calc(100vh-250px)] overflow-y-auto">
        {cargando ? (
          <div className="py-12 text-center text-neutral-600">
            Cargando interesados...
          </div>
        ) : interesados.length === 0 ? (
          <div className="py-12 text-center text-neutral-600">
            No encontramos interesados con estos filtros.
          </div>
        ) : (
          interesados.map((interesado) => {
            const seleccionadoAhora = seleccionado?.id === interesado.id;

            const consultaHoy = esConsultaDeHoy(interesado);

            const fechaActividad =
              interesado.fechaUltimoMensajeCliente ||
              interesado.fechaUltimaInteraccion ||
              interesado.fechaRegistro;

            return (
              <button
                type="button"
                key={interesado.id}
                onClick={() => setSeleccionado(interesado)}
                className={`relative w-full overflow-hidden text-left rounded-xl border px-3 py-2.5 transition-all ${
                  consultaHoy
                    ? seleccionadoAhora
                      ? "border-emerald-300 bg-emerald-50 shadow-sm"
                      : "border-emerald-200 bg-gradient-to-r from-emerald-50 via-white to-white hover:border-emerald-200"
                    : seleccionadoAhora
                      ? "border-neutral-300 bg-[#fff6d6]"
                      : "border-neutral-200 bg-white hover:border-neutral-200"
                }`}
              >
                {consultaHoy && (
                  <span className="absolute inset-y-0 left-0 w-1 bg-emerald-400/80" />
                )}

                <div className="flex items-start justify-between gap-2 pl-0.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="font-bold text-sm text-neutral-900 truncate">
                        {interesado.nombre || "Cliente WhatsApp"}
                      </div>

                      {consultaHoy && (
                        <span className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[9px] font-extrabold tracking-wide text-emerald-700">
                          HOY
                        </span>
                      )}
                    </div>

                    <div
                      className={`text-[11px] mt-0.5 ${
                        consultaHoy ? "text-emerald-800" : "text-neutral-600"
                      }`}
                    >
                      {interesado.telefono || "Número pendiente de resolver"}
                    </div>
                  </div>

                  <span
                    className={`shrink-0 px-2 py-1 rounded-full border text-[9px] font-bold uppercase ${estadoClass(
                      interesado,
                    )}`}
                  >
                    {interesado.estadoConsulta === "CERRADO"
                      ? "Cerrado"
                      : interesado.sinRespuesta
                        ? "Sin respuesta"
                        : estadoLabel(
                            interesado.estadoGestion ||
                              interesado.estadoConsulta,
                          )}
                  </span>
                </div>

                <div className="mt-2 flex items-end justify-between gap-3 pl-0.5">
                  <div className="min-w-0">
                    <div className="font-semibold text-[12px] text-[#7a5a00] truncate">
                      {interesado.marcaInteres || interesado.modeloInteres
                        ? `${interesado.marcaInteres || ""} ${
                            interesado.modeloInteres || ""
                          }`.trim()
                        : interesado.productoInteres ||
                          "Consulta sin modelo definido"}
                    </div>

                    {interesado.codigoReferencia && (
                      <div className="text-[10px] text-neutral-600 mt-0.5 truncate">
                        Ref. {interesado.codigoReferencia}
                      </div>
                    )}
                  </div>

                  <div className="shrink-0 text-right">
                    <div
                      className={`inline-flex items-center gap-1 text-[10px] ${
                        consultaHoy
                          ? "font-semibold text-emerald-700"
                          : "text-neutral-600"
                      }`}
                    >
                      <Clock3 size={11} />
                      {fechaHora(fechaActividad)}
                    </div>
                  </div>
                </div>

                {interesado.estadoConsulta === "CERRADO" &&
                  interesado.motivoSeguimiento && (
                    <div
                      className="mt-2 pl-0.5 text-[10px] text-rose-700 truncate"
                      title={interesado.motivoSeguimiento}
                    >
                      Motivo:{" "}
                      {interesado.motivoSeguimiento.replaceAll("_", " ")}
                    </div>
                  )}
                {interesado.requiereSeguimiento && (
                  <div className="mt-1.5 pl-0.5">
                    <span
                      className={`text-[10px] font-semibold ${
                        interesado.seguimientoVencido
                          ? "text-red-700"
                          : "text-[#7a5a00]"
                      }`}
                    >
                      Seguimiento{" "}
                      {interesado.seguimientoVencido
                        ? "vencido"
                        : fechaCorta(interesado.fechaProximoContacto)}
                    </span>
                  </div>
                )}
              </button>
            );
          })
        )}
      </div>

      <div className="p-3 border-t border-neutral-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-neutral-600">
          <span>Mostrar</span>

          <Lista
            value={aplicados.registrosPorPagina}
            onChange={(event) => {
              const cantidad = Number(event.target.value);

              setBorrador((actual) => ({
                ...actual,
                registrosPorPagina: cantidad,
                numeroPagina: 1,
              }));

              setAplicados((actual) => ({
                ...actual,
                registrosPorPagina: cantidad,
                numeroPagina: 1,
              }));
            }}
            className="bg-white border border-neutral-200 rounded px-2 py-1"
          >
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </Lista>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3">
          <span className="text-neutral-600">
            Página {aplicados.numeroPagina} de {totalPaginas}
          </span>

          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => cambiarPagina(aplicados.numeroPagina - 1)}
              disabled={aplicados.numeroPagina <= 1}
              className="h-8 w-8 rounded bg-white border border-neutral-200 grid place-items-center disabled:opacity-30"
            >
              <ChevronLeft size={15} />
            </button>

            <button
              type="button"
              onClick={() => cambiarPagina(aplicados.numeroPagina + 1)}
              disabled={aplicados.numeroPagina >= totalPaginas}
              className="h-8 w-8 rounded bg-white border border-neutral-200 grid place-items-center disabled:opacity-30"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default ListarInteresados;
