// src/pages/clientes/FormularioInteresado.tsx

import React, { useEffect, useMemo, useRef, useState } from "react";

import Swal from "sweetalert2";

import {
  CalendarClock,
  Bot,
  Handshake,
  ShieldCheck,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Edit3,
  ExternalLink,
  MessageCircleMore,
  Phone,
  RefreshCw,
  Save,
  UserRoundPlus,
} from "lucide-react";

import {
  actualizarInteresado,
  cambiarModoAtencionWhatsapp,
  obtenerModoAtencionWhatsapp,
  ModoAtencionWhatsapp,
  actualizarSeguimientoInteresado,
  obtenerDetalleInteresado,
  obtenerMensajeErrorClientes,
  registrarInteresado,
} from "../../api/clientesService";

import {
  Interesado,
  InteresadoDetalle,
  InteresadoRequest,
  Seguimiento,
} from "../../types/clientes";

import { formatearFechaHoraServidorParaguay } from "../../utils/fechaServidor";
import CampoArchivo from "../../propios/CampoArchivo";
import CampoFecha from "../../propios/CampoFecha";

interface Props {
  seleccionado: Interesado | null;
  setSeleccionado: (i: Interesado | null) => void;
  setRecargarLista: (v: boolean) => void;
  seguimientos: Seguimiento[];
  setSeguimientos: (v: Seguimiento[]) => void;
}

const estadoLabel = (estado?: string | null) => {
  switch (estado) {
    case "CONSULTANDO":
      return "Consultando";
    case "ESPERANDO_MODELO":
      return "Esperando modelo";
    case "CONSULTA_PROMO":
      return "Consultó promoción";
    case "COTIZADO":
      return "Cotizado";
    case "PENDIENTE_ASESOR":
      return "Pendiente de asesor";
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

const fechaHora = (fecha?: string | null) => {
  if (!fecha) {
    return "—";
  }

  const valor = new Date(fecha);

  if (Number.isNaN(valor.getTime())) {
    return "—";
  }

  return valor.toLocaleString("es-PY", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const fechaHoraServidor = (fecha?: string | null) =>
  formatearFechaHoraServidorParaguay(fecha);

const aInputFechaHora = (fecha?: string | null) => {
  if (!fecha) {
    return "";
  }

  const valor = new Date(fecha);

  if (Number.isNaN(valor.getTime())) {
    return "";
  }

  const local = new Date(valor.getTime() - valor.getTimezoneOffset() * 60_000);

  return local.toISOString().slice(0, 16);
};

const aFechaSimple = (fecha?: string | null) => {
  if (!fecha) {
    return "";
  }

  return fecha.slice(0, 10);
};

const formularioVacio = (): InteresadoRequest => ({
  nombre: "",
  telefono: "",
  email: "",
  ciudad: "",
  productoInteres: "",
  fechaProximoContacto: "",
  descripcion: "",
  aportaIPS: false,
  cantidadAportes: 0,
  archivoConversacion: null,
  estado: "Activo",
});

const FormularioInteresado: React.FC<Props> = ({
  seleccionado,
  setSeleccionado,
  setRecargarLista,
  seguimientos,
  setSeguimientos,
}) => {
  const [detalle, setDetalle] = useState<InteresadoDetalle | null>(null);

  const [cargandoDetalle, setCargandoDetalle] = useState(false);

  const [guardando, setGuardando] = useState(false);
  const [modoAtencion, setModoAtencion] = useState<ModoAtencionWhatsapp | null>(
    null,
  );
  const [cambiandoAtencion, setCambiandoAtencion] = useState(false);

  const [formInteresado, setFormInteresado] =
    useState<Partial<Interesado>>(formularioVacio());

  const [fechaSeguimiento, setFechaSeguimiento] = useState("");

  const [motivoSeguimiento, setMotivoSeguimiento] = useState("");

  const [comentarioSeguimiento, setComentarioSeguimiento] = useState("");

  const [requiereSeguimiento, setRequiereSeguimiento] = useState(true);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const cargarDetalle = async (idInteresado: number) => {
    setCargandoDetalle(true);

    try {
      const [data, modo] = await Promise.all([
        obtenerDetalleInteresado(idInteresado),
        obtenerModoAtencionWhatsapp(idInteresado).catch(() => null),
      ]);
      setModoAtencion(modo?.modo ?? null);

      setDetalle(data);
      setSeguimientos(data.seguimientos || []);

      setFormInteresado({
        ...data.interesado,

        estado: data.interesado.estado || "Activo",

        fechaProximoContacto: aFechaSimple(
          data.interesado.fechaProximoContacto,
        ),
      });

      setFechaSeguimiento(
        aInputFechaHora(data.interesado.fechaProximoContacto),
      );

      setMotivoSeguimiento(data.interesado.motivoSeguimiento || "");

      setRequiereSeguimiento(data.interesado.requiereSeguimiento ?? true);
    } catch (error) {
      Swal.fire(
        "No se pudo cargar",
        obtenerMensajeErrorClientes(
          error,
          "No se pudo obtener el detalle del cliente.",
        ),
        "error",
      );
    } finally {
      setCargandoDetalle(false);
    }
  };

  useEffect(() => {
    if (seleccionado) {
      void cargarDetalle(seleccionado.id);
      return;
    }

    setDetalle(null);
    setModoAtencion(null);
    setSeguimientos([]);
    setFormInteresado(formularioVacio());
    setFechaSeguimiento("");
    setMotivoSeguimiento("");
    setComentarioSeguimiento("");
    setRequiereSeguimiento(true);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, [seleccionado]);

  const limpiarFormulario = () => {
    setSeleccionado(null);
  };

  const nombreModeloActual = useMemo(() => {
    const interesado = detalle?.interesado || seleccionado;

    if (!interesado) {
      return "—";
    }

    const modelo = [interesado.marcaInteres, interesado.modeloInteres]
      .filter(Boolean)
      .join(" ")
      .trim();

    return modelo || interesado.productoInteres || "Sin modelo definido";
  }, [detalle, seleccionado]);

  const guardarInteresado = async () => {
    if (!formInteresado.nombre?.trim()) {
      Swal.fire("Atención", "Indicá el nombre del interesado.", "warning");
      return;
    }

    if (formInteresado.aportaIPS && !formInteresado.cantidadAportes) {
      Swal.fire("Atención", "Indicá la cantidad de aportes de IPS.", "warning");
      return;
    }

    setGuardando(true);

    try {
      if (seleccionado) {
        await actualizarInteresado({
          ...seleccionado,
          ...formInteresado,
          id: seleccionado.id,
          nombre: formInteresado.nombre.trim(),
          aportaIPS: Boolean(formInteresado.aportaIPS),
          cantidadAportes: Number(formInteresado.cantidadAportes || 0),
          estado: formInteresado.estado || "Activo",
          requiereSeguimiento: seleccionado.requiereSeguimiento,
          cantidadInteracciones: seleccionado.cantidadInteracciones || 0,
          sinRespuesta: seleccionado.sinRespuesta,
          seguimientoVencido: seleccionado.seguimientoVencido,
        } as Interesado);

        await cargarDetalle(seleccionado.id);

        Swal.fire({
          icon: "success",
          title: "Datos actualizados",
          timer: 1500,
          showConfirmButton: false,
        });
      } else {
        await registrarInteresado({
          ...formularioVacio(),
          ...formInteresado,
          nombre: formInteresado.nombre.trim(),
          aportaIPS: Boolean(formInteresado.aportaIPS),
          cantidadAportes: Number(formInteresado.cantidadAportes || 0),
          estado: formInteresado.estado || "Activo",
        } as InteresadoRequest);

        Swal.fire({
          icon: "success",
          title: "Interesado registrado",
          timer: 1500,
          showConfirmButton: false,
        });

        limpiarFormulario();
      }

      setRecargarLista(true);
    } catch (error) {
      Swal.fire(
        "No se pudo guardar",
        obtenerMensajeErrorClientes(error),
        "error",
      );
    } finally {
      setGuardando(false);
    }
  };

  const guardarSeguimiento = async () => {
    if (!seleccionado) {
      return;
    }

    setGuardando(true);

    try {
      await actualizarSeguimientoInteresado(seleccionado.id, {
        fechaProximoContacto: fechaSeguimiento || null,

        requiereSeguimiento,

        motivoSeguimiento: motivoSeguimiento.trim() || null,

        estadoConsulta:
          detalle?.interesado.estadoConsulta ||
          seleccionado.estadoConsulta ||
          null,

        comentario: comentarioSeguimiento.trim() || null,
      });

      await cargarDetalle(seleccionado.id);

      setComentarioSeguimiento("");
      setRecargarLista(true);

      Swal.fire({
        icon: "success",
        title: "Seguimiento guardado",
        text: requiereSeguimiento
          ? "La oportunidad quedó programada para seguimiento."
          : "El cliente quedó sin seguimiento pendiente.",
        timer: 1700,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire(
        "No se pudo actualizar",
        obtenerMensajeErrorClientes(error),
        "error",
      );
    } finally {
      setGuardando(false);
    }
  };

  const cambiarAtencion = async (modo: ModoAtencionWhatsapp) => {
    if (!seleccionado || cambiandoAtencion) return;
    const activarHumano = modo === "HUMANO";
    const confirmacion = await Swal.fire({
      icon: "question",
      title: activarHumano ? "¿Tomar atención humana?" : "¿Devolver a Panambí?",
      text: activarHumano
        ? "Panambí dejará de responder en este chat y se cancelarán sus seguimientos automáticos pendientes. Podrás conversar personalmente desde WhatsApp."
        : "Panambí podrá responder nuevas consultas en este chat. Los seguimientos cancelados no se reactivarán automáticamente.",
      showCancelButton: true,
      confirmButtonText: activarHumano
        ? "Sí, atender personalmente"
        : "Sí, reanudar IA",
      cancelButtonText: "Volver",
      confirmButtonColor: activarHumano ? "#facc15" : "#14b8a6",
    });
    if (!confirmacion.isConfirmed) return;
    setCambiandoAtencion(true);
    try {
      const actualizado = await cambiarModoAtencionWhatsapp(
        seleccionado.id,
        modo,
      );
      setModoAtencion(actualizado.modo);
      setRecargarLista(true);
      await cargarDetalle(seleccionado.id);
      await Swal.fire({
        icon: "success",
        title: activarHumano ? "Atención humana activada" : "Panambí reanudado",
        text: activarHumano
          ? "El bot guardará silencio en este chat hasta que lo devuelvas a IA."
          : "El chat vuelve a IA; no se reactivaron seguimientos anteriores.",
        timer: 2400,
        showConfirmButton: false,
      });
    } catch (error) {
      await Swal.fire(
        "No se pudo cambiar el modo",
        obtenerMensajeErrorClientes(error),
        "error",
      );
    } finally {
      setCambiandoAtencion(false);
    }
  };

  if (seleccionado && cargandoDetalle && !detalle) {
    return (
      <main className="flex-1 min-w-0 p-6 grid place-items-center bg-white">
        <div className="text-neutral-600 flex items-center gap-2">
          <RefreshCw size={18} className="animate-spin" />
          Cargando información del cliente...
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 min-w-0 overflow-y-auto bg-white">
      <div className="p-4 md:p-5 space-y-4">
        {!seleccionado ? (
          <>
            <div className="rounded-2xl border border-neutral-200 bg-white p-5">
              <div className="flex items-center gap-3 mb-5">
                <div className="h-10 w-10 rounded-xl bg-[#fff6d6] text-[#7a5a00] grid place-items-center">
                  <UserRoundPlus size={20} />
                </div>

                <div>
                  <h3 className="font-bold text-lg">
                    Registrar nuevo interesado
                  </h3>
                  <p className="text-sm text-neutral-600">
                    Esta carga manual convive con los clientes que Panambí
                    registra automáticamente desde WhatsApp.
                  </p>
                </div>
              </div>

              <FormularioDatos
                form={formInteresado}
                setForm={setFormInteresado}
                fileInputRef={fileInputRef}
              />

              <button
                type="button"
                onClick={guardarInteresado}
                disabled={guardando}
                className="mt-4 w-full h-11 rounded-lg bg-yellow-400 hover:bg-yellow-300 text-black font-bold disabled:opacity-50 inline-flex items-center justify-center gap-2"
              >
                <Save size={17} />
                Registrar interesado
              </button>
            </div>

            <div className="rounded-2xl border border-neutral-200 bg-white p-5 text-sm text-neutral-600">
              <strong className="text-neutral-900">
                Los clientes de WhatsApp aparecen solos.
              </strong>{" "}
              Seleccioná uno desde la lista de la izquierda para ver qué moto
              consultó, el último mensaje, el historial de conversación y
              programar el próximo seguimiento.
            </div>
          </>
        ) : (
          <>
            <section className="rounded-2xl border border-neutral-200 bg-white overflow-hidden">
              <div className="p-4 md:p-5 border-b border-neutral-200 flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl md:text-2xl font-bold truncate">
                      {detalle?.interesado.nombre || seleccionado.nombre}
                    </h2>

                    <EstadoBadge
                      interesado={detalle?.interesado || seleccionado}
                    />
                  </div>

                  <div className="text-[#7a5a00] font-semibold mt-1">
                    {nombreModeloActual}
                  </div>

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-600 mt-2">
                    <span>
                      Origen:{" "}
                      {detalle?.interesado.origen || seleccionado.origen || "—"}
                    </span>

                    <span>
                      Última interacción:{" "}
                      {fechaHoraServidor(
                        detalle?.interesado.fechaUltimaInteraccion ||
                          seleccionado.fechaUltimaInteraccion,
                      )}
                    </span>

                    {(detalle?.interesado.codigoReferencia ||
                      seleccionado.codigoReferencia) && (
                      <span>
                        Ref.{" "}
                        {detalle?.interesado.codigoReferencia ||
                          seleccionado.codigoReferencia}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {(detalle?.interesado.telefono || seleccionado.telefono) && (
                    <a
                      href={`https://wa.me/${String(
                        detalle?.interesado.telefono || seleccionado.telefono,
                      ).replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-2 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 text-sm font-semibold inline-flex items-center gap-2"
                    >
                      <Phone size={16} />
                      WhatsApp
                      <ExternalLink size={13} />
                    </a>
                  )}

                  {(detalle?.interesado.idConversacion ||
                    seleccionado.idConversacion) && (
                    <button
                      type="button"
                      onClick={() =>
                        void cambiarAtencion(
                          modoAtencion === "HUMANO" ? "IA" : "HUMANO",
                        )
                      }
                      disabled={cambiandoAtencion || modoAtencion === null}
                      title={
                        modoAtencion === "HUMANO"
                          ? "Reanudar respuestas de Panambí"
                          : "Silenciar Panambí en esta conversación"
                      }
                      className={`px-3 py-2 rounded-lg border text-sm font-extrabold inline-flex items-center gap-2 transition-colors disabled:opacity-50 ${
                        modoAtencion === "HUMANO"
                          ? "border-teal-200 bg-teal-50 text-teal-700 hover:bg-teal-100"
                          : "border-[#ecd58a] bg-[#fff6d6] text-[#7a5a00] hover:bg-[#fff6d6]"
                      }`}
                    >
                      {modoAtencion === "HUMANO" ? (
                        <Bot size={16} />
                      ) : (
                        <Handshake size={16} />
                      )}
                      {cambiandoAtencion
                        ? "Cambiando…"
                        : modoAtencion === "HUMANO"
                          ? "Devolver a Panambí"
                          : "Tomar atención humana"}
                    </button>
                  )}

                  <a
                    href="#editar-datos-cliente"
                    className="px-3 py-2 rounded-lg border border-[#ecd58a] bg-[#fff6d6] text-[#7a5a00] text-sm font-semibold inline-flex items-center gap-2"
                  >
                    <Edit3 size={16} />
                    Editar datos
                  </a>

                  <button
                    type="button"
                    onClick={limpiarFormulario}
                    className="px-3 py-2 rounded-lg border border-neutral-200 text-neutral-700 text-sm"
                  >
                    Nuevo cliente
                  </button>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-px bg-neutral-100">
                <InfoMini
                  label="Teléfono / ID"
                  value={
                    detalle?.interesado.telefono ||
                    seleccionado.telefono ||
                    detalle?.interesado.identificadorExterno ||
                    seleccionado.identificadorExterno ||
                    "—"
                  }
                />

                <InfoMini
                  label="Etapa"
                  value={estadoLabel(
                    (detalle?.interesado.estadoConsulta ||
                      seleccionado.estadoConsulta) === "CERRADO"
                      ? "CERRADO"
                      : detalle?.interesado.estadoGestion ||
                          detalle?.interesado.estadoConsulta ||
                          seleccionado.estadoGestion ||
                          seleccionado.estadoConsulta,
                  )}
                />

                <InfoMini
                  label="Próximo contacto"
                  value={fechaHora(
                    detalle?.interesado.fechaProximoContacto ||
                      seleccionado.fechaProximoContacto,
                  )}
                />

                <InfoMini
                  label="Interacciones"
                  value={String(
                    detalle?.interesado.cantidadInteracciones ??
                      seleccionado.cantidadInteracciones ??
                      0,
                  )}
                />
              </div>
            </section>

            <section className="rounded-2xl border border-sky-200 bg-gradient-to-r from-sky-50 via-white to-white p-4 md:p-5">
              <div className="flex items-start gap-3">
                <MessageCircleMore
                  size={18}
                  className="text-sky-700 mt-0.5 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-neutral-900">
                    Decisión comercial registrada
                  </h3>
                  <p className="text-xs text-neutral-600 mt-1">
                    Esta información se conserva en el CRM y es distinta del
                    estado técnico de los envíos automáticos.
                  </p>
                  <div className="grid sm:grid-cols-2 gap-3 mt-4">
                    <div className="rounded-xl bg-white border border-neutral-200 px-3 py-3">
                      <span className="block text-[11px] text-neutral-600">
                        Estado de la oportunidad
                      </span>
                      <strong className="block mt-1 text-sm text-sky-800">
                        {estadoLabel(
                          (detalle?.interesado.estadoConsulta ||
                            seleccionado.estadoConsulta) === "CERRADO"
                            ? "CERRADO"
                            : detalle?.interesado.estadoConsulta ||
                                seleccionado.estadoConsulta,
                        )}
                      </strong>
                    </div>
                    <div className="rounded-xl bg-white border border-neutral-200 px-3 py-3">
                      <span className="block text-[11px] text-neutral-600">
                        Seguimiento CRM
                      </span>
                      <strong
                        className={`block mt-1 text-sm ${detalle?.interesado.requiereSeguimiento ? "text-emerald-700" : "text-neutral-700"}`}
                      >
                        {detalle?.interesado.requiereSeguimiento
                          ? "Habilitado"
                          : "No habilitado"}
                      </strong>
                    </div>
                  </div>
                  {(detalle?.interesado.motivoSeguimiento ||
                    seleccionado.motivoSeguimiento) && (
                    <div className="mt-3 rounded-xl border border-[#ecd58a] bg-[#fff6d6] px-3 py-3">
                      <span className="block text-[11px] text-[#7a5a00]">
                        Motivo / decisión guardada
                      </span>
                      <strong className="block mt-1 text-sm font-semibold text-neutral-900 break-words">
                        {(
                          detalle?.interesado.motivoSeguimiento ||
                          seleccionado.motivoSeguimiento ||
                          ""
                        ).replaceAll("_", " ")}
                      </strong>
                    </div>
                  )}
                  {(detalle?.interesado.estadoConsulta ||
                    seleccionado.estadoConsulta) === "CERRADO" && (
                    <div className="mt-3 text-xs text-rose-700">
                      Oportunidad cerrada. No debe reactivarse un seguimiento
                      automático por una negativa del cliente.
                    </div>
                  )}
                </div>
              </div>
            </section>

            {(detalle?.interesado.idConversacion ||
              seleccionado.idConversacion) && (
              <div
                className={`rounded-xl border px-4 py-3 flex gap-3 items-start text-sm ${
                  modoAtencion === "HUMANO"
                    ? "bg-[#fff6d6] border-[#ecd58a] text-[#7a5a00]"
                    : modoAtencion === "IA"
                      ? "bg-sky-50 border-sky-200 text-sky-800"
                      : "bg-red-50 border-red-200 text-red-800"
                }`}
              >
                {modoAtencion === "HUMANO" ? (
                  <ShieldCheck size={19} className="shrink-0" />
                ) : (
                  <Bot size={19} className="shrink-0" />
                )}
                <div>
                  <strong>
                    {modoAtencion === "HUMANO"
                      ? "Atención humana · Panambí en silencio"
                      : modoAtencion === "IA"
                        ? "Atención automática · Panambí habilitado"
                        : "No se pudo verificar el modo actual"}
                  </strong>
                  <p className="text-xs opacity-80 mt-1">
                    {modoAtencion === "HUMANO"
                      ? "Podés responder personalmente desde WhatsApp. Este chat no volverá solo a IA por tiempo o por mensajes del cliente. Los seguimientos pendientes se cancelaron."
                      : modoAtencion === "IA"
                        ? "El bot puede responder consultas nuevas; las reglas de seguimientos siguen su propia configuración."
                        : "Actualizá la pantalla y verificá que el backend esté desplegado antes de cambiar la atención."}
                  </p>
                </div>
              </div>
            )}

            <section className="rounded-2xl border border-[#ecd58a] bg-[#fff6d6] p-4 md:p-5">
              <div className="flex items-center gap-2 mb-4">
                <CalendarClock size={18} className="text-[#7a5a00]" />

                <div>
                  <h3 className="font-bold">Próximo seguimiento</h3>
                  <p className="text-xs text-neutral-600">
                    Programá cuándo volver a contactar al cliente y dejá una
                    nota para el vendedor.
                  </p>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-xs text-neutral-600">Fecha y hora</span>

                  <CampoFecha
                    tipo="datetime-local"
                    value={fechaSeguimiento}
                    onChange={(event) =>
                      setFechaSeguimiento(event.target.value)
                    }
                    className="w-full h-10 rounded-lg bg-white border border-neutral-300 px-3 text-sm focus:outline-none focus:border-neutral-900"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-xs text-neutral-600">Motivo</span>

                  <input
                    value={motivoSeguimiento}
                    onChange={(event) =>
                      setMotivoSeguimiento(event.target.value)
                    }
                    placeholder="Ej.: Volver a consultar si consiguió garante"
                    className="w-full h-10 rounded-lg bg-white border border-neutral-300 px-3 text-sm focus:outline-none focus:border-neutral-900"
                  />
                </label>

                <label className="md:col-span-2 space-y-1">
                  <span className="text-xs text-neutral-600">
                    Nota de seguimiento
                  </span>

                  <textarea
                    rows={3}
                    value={comentarioSeguimiento}
                    onChange={(event) =>
                      setComentarioSeguimiento(event.target.value)
                    }
                    placeholder="Ej.: Hablé con el cliente. Me pidió que lo contacte el jueves por la tarde."
                    className="w-full rounded-lg bg-white border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:border-neutral-900"
                  />
                </label>
              </div>

              <div className="mt-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-sm text-neutral-700">
                  <input
                    type="checkbox"
                    checked={requiereSeguimiento}
                    onChange={(event) =>
                      setRequiereSeguimiento(event.target.checked)
                    }
                    className="accent-neutral-900"
                  />
                  Mantener pendiente de seguimiento
                </label>

                <button
                  type="button"
                  onClick={guardarSeguimiento}
                  disabled={guardando}
                  className="px-4 py-2.5 rounded-lg bg-yellow-400 hover:bg-yellow-300 text-black font-bold disabled:opacity-50 inline-flex items-center justify-center gap-2"
                >
                  <CheckCircle2 size={17} />
                  Guardar seguimiento
                </button>
              </div>
            </section>

            <div className="grid 2xl:grid-cols-2 gap-4">
              <section className="rounded-2xl border border-neutral-200 bg-white p-4">
                <div className="flex items-center gap-2 mb-4">
                  <ClipboardList size={18} className="text-sky-700" />
                  <h3 className="font-bold">Modelos consultados</h3>
                </div>

                {detalle?.consultasMoto?.length ? (
                  <div className="space-y-3">
                    {detalle.consultasMoto.map((consulta) => (
                      <div
                        key={consulta.id}
                        className="rounded-xl border border-neutral-200 bg-white p-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="font-bold text-[#7a5a00]">
                              {[consulta.marca, consulta.modelo]
                                .filter(Boolean)
                                .join(" ") || "Modelo no definido"}
                            </div>

                            {consulta.codigoReferencia && (
                              <div className="text-[11px] text-neutral-600 mt-0.5">
                                Ref. {consulta.codigoReferencia}
                              </div>
                            )}
                          </div>

                          <span className="text-[10px] px-2 py-1 rounded-full border border-neutral-200 text-neutral-600">
                            {estadoLabel(consulta.estadoConsulta)}
                          </span>
                        </div>

                        <div className="text-xs text-neutral-600 mt-2">
                          {consulta.tipoConsulta?.replaceAll("_", " ") ||
                            "Consulta"}{" "}
                          · {fechaHoraServidor(consulta.fechaUltimaConsulta)}
                        </div>

                        {consulta.ultimoMensajeCliente && (
                          <div className="mt-2 text-sm text-neutral-700">
                            <span className="text-neutral-600">Cliente:</span>{" "}
                            {consulta.ultimoMensajeCliente}
                          </div>
                        )}

                        {consulta.ultimaRespuesta && (
                          <div className="mt-1 text-sm text-neutral-600">
                            <span>Panambí:</span> {consulta.ultimaRespuesta}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <Vacio texto="Todavía no hay modelos vinculados a este interesado." />
                )}
              </section>

              <section className="rounded-2xl border border-neutral-200 bg-white p-4">
                <div className="flex items-center gap-2 mb-4">
                  <MessageCircleMore size={18} className="text-emerald-700" />
                  <h3 className="font-bold">Última conversación</h3>
                </div>

                {detalle?.ultimosMensajes?.length ? (
                  <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
                    {detalle.ultimosMensajes.map((mensaje, indice) => {
                      const esCliente =
                        mensaje.emisor?.toUpperCase() === "CLIENTE";

                      return (
                        <div
                          key={`${mensaje.fecha}-${indice}`}
                          className={`flex ${
                            esCliente ? "justify-end" : "justify-start"
                          }`}
                        >
                          <div
                            className={`max-w-[90%] rounded-xl px-3 py-2 text-sm ${
                              esCliente
                                ? "bg-emerald-50 border border-emerald-200 text-neutral-900"
                                : "bg-white border border-neutral-200 text-neutral-700"
                            }`}
                          >
                            <div className="text-[10px] uppercase tracking-wide opacity-60 mb-1">
                              {esCliente ? "Cliente" : "Panambí"}
                            </div>

                            <div className="whitespace-pre-wrap break-words">
                              {mensaje.mensaje}
                            </div>

                            <div className="text-[10px] opacity-50 mt-1 text-right">
                              {fechaHoraServidor(mensaje.fecha)}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <Vacio texto="No hay conversación disponible para este registro." />
                )}
              </section>
            </div>

            <section className="rounded-2xl border border-neutral-200 bg-white p-4">
              <div className="flex items-center gap-2 mb-4">
                <Clock3 size={18} className="text-[#7a5a00]" />
                <h3 className="font-bold">Historial de seguimiento</h3>
              </div>

              {seguimientos.length ? (
                <div className="space-y-3">
                  {seguimientos.map((item) => (
                    <div key={item.id} className="flex gap-3">
                      <div className="mt-1.5 h-2.5 w-2.5 rounded-full bg-yellow-400 shrink-0" />

                      <div>
                        <p className="text-sm text-neutral-700">
                          {item.comentario}
                        </p>

                        <div className="text-xs text-neutral-600 mt-1">
                          {fechaHoraServidor(item.fecha)}
                          {item.usuario ? ` · ${item.usuario}` : ""}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <Vacio texto="Todavía no hay seguimientos manuales registrados." />
              )}
            </section>

            <section
              id="editar-datos-cliente"
              className="rounded-2xl border border-neutral-200 bg-white p-4 scroll-mt-4"
            >
              <details open>
                <summary className="cursor-pointer list-none flex items-center gap-2 font-bold">
                  <Edit3 size={17} className="text-neutral-600" />
                  Editar datos del cliente
                  <span className="text-xs font-normal text-neutral-600">
                    (opcional)
                  </span>
                </summary>

                <div className="mt-4">
                  <FormularioDatos
                    form={formInteresado}
                    setForm={setFormInteresado}
                    fileInputRef={fileInputRef}
                  />

                  <button
                    type="button"
                    onClick={guardarInteresado}
                    disabled={guardando}
                    className="mt-4 w-full h-11 rounded-lg border border-[#ecd58a] bg-[#fff6d6] hover:bg-[#fff6d6] text-[#7a5a00] font-bold disabled:opacity-50 inline-flex items-center justify-center gap-2"
                  >
                    <Save size={17} />
                    Actualizar datos
                  </button>
                </div>
              </details>
            </section>
          </>
        )}
      </div>
    </main>
  );
};

interface FormularioDatosProps {
  form: Partial<Interesado>;
  setForm: React.Dispatch<React.SetStateAction<Partial<Interesado>>>;
  fileInputRef: React.RefObject<HTMLInputElement>;
}

const FormularioDatos: React.FC<FormularioDatosProps> = ({
  form,
  setForm,
  fileInputRef,
}) => (
  <div className="grid sm:grid-cols-2 gap-3">
    <Campo
      label="Nombre"
      value={form.nombre || ""}
      onChange={(value) =>
        setForm((actual) => ({
          ...actual,
          nombre: value,
        }))
      }
    />

    <Campo
      label="Teléfono"
      value={form.telefono || ""}
      onChange={(value) =>
        setForm((actual) => ({
          ...actual,
          telefono: value,
        }))
      }
    />

    <Campo
      label="Email"
      type="email"
      value={form.email || ""}
      onChange={(value) =>
        setForm((actual) => ({
          ...actual,
          email: value,
        }))
      }
    />

    <Campo
      label="Ciudad"
      value={form.ciudad || ""}
      onChange={(value) =>
        setForm((actual) => ({
          ...actual,
          ciudad: value,
        }))
      }
    />

    <Campo
      label="Producto de interés"
      value={form.productoInteres || ""}
      onChange={(value) =>
        setForm((actual) => ({
          ...actual,
          productoInteres: value,
        }))
      }
    />

    <Campo
      label="Fecha próximo contacto"
      fecha
      value={form.fechaProximoContacto || ""}
      onChange={(value) =>
        setForm((actual) => ({
          ...actual,
          fechaProximoContacto: value,
        }))
      }
    />

    <div className="sm:col-span-2 flex flex-wrap items-center gap-4 rounded-xl border border-neutral-200 bg-white p-3">
      <label className="inline-flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={Boolean(form.aportaIPS)}
          onChange={(event) =>
            setForm((actual) => ({
              ...actual,
              aportaIPS: event.target.checked,
              cantidadAportes: event.target.checked
                ? actual.cantidadAportes || 0
                : 0,
            }))
          }
          className="accent-neutral-900"
        />
        Aporta IPS
      </label>

      {form.aportaIPS && (
        <label className="inline-flex items-center gap-2 text-sm">
          <span className="text-neutral-600">Aportes:</span>

          <input
            type="number"
            min={0}
            value={form.cantidadAportes ?? 0}
            onChange={(event) =>
              setForm((actual) => ({
                ...actual,
                cantidadAportes: Number(event.target.value) || 0,
              }))
            }
            className="w-24 h-9 rounded bg-white border border-neutral-200 px-2"
          />
        </label>
      )}

      <label className="inline-flex items-center gap-2 text-sm ml-auto">
        <span className="text-neutral-600">Registro activo</span>

        <input
          type="checkbox"
          checked={form.estado !== "Inactivo"}
          onChange={(event) =>
            setForm((actual) => ({
              ...actual,
              estado: event.target.checked ? "Activo" : "Inactivo",
            }))
          }
          className="accent-neutral-900"
        />
      </label>
    </div>

    <div className="sm:col-span-2">
      <label className="text-xs text-neutral-600">Archivo de conversación</label>

      <CampoArchivo
        inputRef={fileInputRef}
        accept=".pdf,image/*"
        onChange={(event) =>
          setForm((actual) => ({
            ...actual,
            archivoConversacion: event.target.files?.[0] || null,
          }))
        }
        className="mt-1"
      />

      {form.archivoUrl && (
        <a
          href={form.archivoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-flex items-center gap-1 text-sm text-[#7a5a00]"
        >
          Ver archivo existente
          <ExternalLink size={13} />
        </a>
      )}
    </div>

    <label className="sm:col-span-2 space-y-1">
      <span className="text-xs text-neutral-600">Descripción</span>

      <textarea
        rows={3}
        value={form.descripcion || ""}
        onChange={(event) =>
          setForm((actual) => ({
            ...actual,
            descripcion: event.target.value,
          }))
        }
        className="w-full rounded-lg bg-white border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:border-neutral-900"
      />
    </label>
  </div>
);

interface CampoProps {
  label: string;
  value: string;
  type?: string;
  fecha?: boolean;
  onChange: (value: string) => void;
}

const Campo: React.FC<CampoProps> = ({
  label,
  value,
  type = "text",
  fecha = false,
  onChange,
}) => (
  <label className="space-y-1">
    <span className="text-xs text-neutral-600">{label}</span>

    {fecha ? (
      <CampoFecha
        tipo="date"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full h-10 rounded-lg bg-white border border-neutral-300 px-3 text-sm focus:outline-none focus:border-neutral-900"
      />
    ) : (
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full h-10 rounded-lg bg-white border border-neutral-300 px-3 text-sm focus:outline-none focus:border-neutral-900"
      />
    )}
  </label>
);

const InfoMini: React.FC<{
  label: string;
  value: string;
}> = ({ label, value }) => (
  <div className="bg-white p-3">
    <div className="text-[10px] uppercase tracking-wide text-neutral-600">
      {label}
    </div>
    <div className="text-sm font-semibold mt-1 break-words">{value}</div>
  </div>
);

const EstadoBadge: React.FC<{
  interesado: Interesado;
}> = ({ interesado }) => {
  const esSinRespuesta =
    interesado.sinRespuesta && interesado.estadoConsulta !== "CERRADO";

  const texto =
    interesado.estadoConsulta === "CERRADO"
      ? "Cerrado"
      : esSinRespuesta
        ? "Sin respuesta"
        : estadoLabel(interesado.estadoGestion || interesado.estadoConsulta);

  const clase =
    interesado.estadoConsulta === "CERRADO"
      ? "border-rose-200 bg-rose-50 text-rose-700"
      : esSinRespuesta
        ? "border-red-200 bg-red-50 text-red-700"
        : interesado.seguimientoVencido
          ? "border-orange-200 bg-orange-50 text-orange-700"
          : "border-emerald-200 bg-emerald-50 text-emerald-700";

  return (
    <span
      className={`px-2.5 py-1 rounded-full border text-[11px] font-bold ${clase}`}
    >
      {texto}
    </span>
  );
};

const Vacio: React.FC<{
  texto: string;
}> = ({ texto }) => (
  <div className="py-8 text-center text-sm text-neutral-600">{texto}</div>
);

export default FormularioInteresado;
