import { useEffect, useState } from "react";
import axiosInstance from "../../api/axiosInstance";
import BotonVolverPanel from "./components/BotonVolverPanel";
import "./SeguimientoInmobiliario.css";
import Lista from "../../propios/Lista";
import CampoFecha from "../../propios/CampoFecha";
import { confirmar } from "../../propios/avisos";

type Modo = "SIMULACION" | "PRUEBA" | "REAL";
type Unidad = "MINUTO" | "HORA" | "DIA";
type Regla = { activo: boolean; demoraValor: number; demoraUnidad: Unidad; mensaje: string; incluirOpciones: boolean };
type Config = { activo: boolean; modo: Modo; fechaDesde: string | null; desdeReal: string | null; incluirHistoricos?: boolean; incluirMenuAnterior?: boolean; horaInicio: string; horaFin: string; separacionMinutos: number; numerosPrueba: string; versionFlujo: number; etapas: string[]; frasesExcluir: string; reglas: Regla[] };
type Etapa = { id: string; titulo: string; accion: string; opciones: string[] };
type Envio = { id: number; idConversacion: number; idPublicacion: number; telefono: string; propiedad: string; etapa: string; orden: number; mensaje: string; estado: string; modo: string; fechaProgramada: string; fechaIntento: string; fechaEnvio: string | null; error: string | null };
type Estado = { esquemaDisponible: boolean; ahoraServidor: string; version: number; versionFlujo: number; config: Config; mensaje: string | null; etapas: Etapa[]; historial: Envio[] };
type Candidato = { idConversacion: number; idPublicacion: number; telefono: string; cliente: string; propiedad: string; etapa: string; orden: number; mensaje: string; programadoPara: string; estado: string };
type Simulacion = { version: number; ahoraServidor: string; enHorario: boolean; respetaSeparacion: boolean; candidatos: Candidato[] };
type Respuesta<T> = { success: boolean; message?: string; data: T };
const ruta = "/clientes/seguimiento-inmobiliario";
const nuevaRegla = (): Regla => ({ activo: true, demoraValor: 1, demoraUnidad: "DIA", mensaje: "", incluirOpciones: true });
const fecha = (s: string | null | undefined) => s ? s.slice(0, 16).replace("T", " ") : "—";
const errorTexto = (e: unknown) => {
  const err = e as { response?: { data?: { message?: string; Message?: string }; status?: number }; message?: string };
  if (err?.response?.status === 403) return "La configuración inmobiliaria requiere permisos de administrador.";
  return err?.response?.data?.message || err?.response?.data?.Message || err?.message || "No se pudo completar la operación.";
};
function extraer<T>(r: Respuesta<T>): T {
  if (!r.success) throw new Error(r.message || "Operación rechazada.");
  return r.data;
}

export default function SeguimientoInmobiliario() {
  const [estado, setEstado] = useState<Estado | null>(null);
  const [config, setConfig] = useState<Config | null>(null);
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [confirmado, setConfirmado] = useState(false);
  const [simulacion, setSimulacion] = useState<Simulacion | null>(null);
  const [tab, setTab] = useState<"config" | "simulacion" | "historial">("config");
  const [vistaEtapa, setVistaEtapa] = useState("");
  const [vistaRegla, setVistaRegla] = useState(0);
  const aceptarEstado = (data: Estado) => {
    setEstado(data); setConfig(data.config); setConfirmado(false); setSimulacion(null);
    setVistaEtapa(data.etapas.find(e => data.config.etapas.includes(e.id))?.id || data.etapas[0]?.id || "");
    setVistaRegla(0);
  };
  const cargar = async () => {
    setOcupado(true);
    try { const { data } = await axiosInstance.get<Respuesta<Estado>>(ruta); aceptarEstado(extraer(data)); }
    catch (e) { setAviso({ ok: false, texto: errorTexto(e) }); }
    finally { setOcupado(false); }
  };
  useEffect(() => { void cargar(); }, []);
  const cambios = !!estado && !!config && JSON.stringify(estado.config) !== JSON.stringify(config);
  const modificar = (cambios: Partial<Config>) => {
    setConfig(c => c ? { ...c, ...cambios } : c); setConfirmado(false); setSimulacion(null);
  };
  const cambiarRegla = (i: number, cambio: Partial<Regla>) => {
    if (!config) return;
    modificar({ reglas: config.reglas.map((r, j) => i === j ? { ...r, ...cambio } : r) });
  };
  const mover = (i: number, delta: number) => {
    if (!config) return;
    const reglas = [...config.reglas];
    [reglas[i], reglas[i + delta]] = [reglas[i + delta], reglas[i]];
    modificar({ reglas });
  };
  const sincronizarEtapas = () => {
    if (!estado || !config) return;
    modificar({ versionFlujo: estado.versionFlujo, etapas: config.etapas.filter(id => estado.etapas.some(e => e.id === id)) });
  };
  const guardar = async () => {
    if (!estado || !config) return;
    setOcupado(true); setAviso(null);
    try {
      const { data } = await axiosInstance.put<Respuesta<Estado>>(ruta, { config, versionEsperada: estado.version, confirmarEnvios: confirmado });
      aceptarEstado(extraer(data)); setAviso({ ok: true, texto: data.message || "Configuración guardada correctamente." });
    } catch (e) { setAviso({ ok: false, texto: errorTexto(e) }); }
    finally { setOcupado(false); }
  };
  const apagar = async () => {
    if (!estado) return;
    setOcupado(true); setAviso(null);
    try {
      const { data } = await axiosInstance.post<Respuesta<Estado>>(`${ruta}/apagar`, { versionEsperada: estado.version });
      aceptarEstado(extraer(data)); setAviso({ ok: true, texto: data.message || "Automatizador desactivado." });
    } catch (e) { setAviso({ ok: false, texto: errorTexto(e) }); }
    finally { setOcupado(false); }
  };
  const simular = async () => {
    setOcupado(true); setAviso(null);
    try {
      const { data } = await axiosInstance.post<Respuesta<Simulacion>>(`${ruta}/simular`);
      setSimulacion(extraer(data)); setTab("simulacion"); setAviso({ ok: true, texto: data.message || "Simulación completada. No se enviaron mensajes." });
    } catch (e) { setAviso({ ok: false, texto: errorTexto(e) }); }
    finally { setOcupado(false); }
  };
  const actualizar = async () => {
    if (cambios && !await confirmar("¿Descartar los cambios sin guardar y actualizar?")) return;
    void cargar();
  };
  const vista = estado?.etapas.find(e => e.id === vistaEtapa);
  const reglaVista = config?.reglas[vistaRegla];
  const textoVista = reglaVista?.mensaje.replaceAll("{propiedad}", "Terreno de ejemplo").replaceAll("{ubicacion}", "Areguá").replaceAll("{cliente}", "María").replaceAll("{url}", "[enlace de la publicación]") || "";
  const requiereConfirmacion = !!config?.activo && config.modo !== "SIMULACION";
  return <div className="sw-page si-page">
    <header className="sw-global-header"><div className="sw-global-content"><BotonVolverPanel /><div><span className="sw-brand">TU VENDEDOR · PANAMBÍ</span><h1>Seguimientos inmobiliarios</h1></div></div></header>
    <main className="sw-shell">
      <div className="si-head"><div><h2>Automatizador inmobiliario</h2><p>Configuración independiente del seguimiento de motos.</p></div><button className="sw-btn sw-outline" type="button" onClick={() => void actualizar()} disabled={ocupado}>Actualizar</button></div>
      {aviso && <div className={`sw-alert sw-${aviso.ok ? "success" : "error"}`} role="status">{aviso.texto}</div>}
      {!estado || !config ? <section className="sw-panel">{ocupado ? "Cargando…" : "No se pudo cargar la configuración."}</section> : <>
        <section className={`sw-panel si-status ${estado.config.activo ? "si-on" : ""}`}>
          <div><strong>{estado.config.activo ? `Motor guardado: ${estado.config.modo}` : "Motor desactivado"}</strong><p>Configuración v{estado.version} · Flujo publicado v{estado.versionFlujo} · {cambios ? "Cambios sin guardar" : "Sin cambios pendientes"}</p></div>
          <button className="sw-btn sw-outline" type="button" onClick={() => void apagar()} disabled={ocupado || !estado.esquemaDisponible || !estado.config.activo}>Apagar ahora</button>
        </section>
        {estado.mensaje && <div className="sw-alert sw-error" role="alert">{estado.mensaje}</div>}
        {!estado.esquemaDisponible ? <section className="sw-panel">El administrador técnico debe aplicar la migración de estructura antes de configurar el automatizador. No se modificó el motor de motos.</section> : <>
          <div className="si-tabs" role="tablist" aria-label="Seguimiento inmobiliario">
            {([ ["config", "Configuración"], ["simulacion", "Cola / simulación"], ["historial", "Historial"] ] as const).map(([id, nombre]) => <button type="button" role="tab" aria-selected={tab === id} className={tab === id ? "si-active" : ""} key={id} onClick={() => setTab(id)}>{nombre}</button>)}
          </div>
          {tab === "config" && <>
            <section className="sw-panel si-panel">
              <h3>1. Control de envíos</h3>
              <div className="si-fields">
                <label className="si-check"><input type="checkbox" checked={config.activo} onChange={e => modificar({ activo: e.target.checked })} /> Habilitar automatizador</label>
                <label className="sw-field"><span>Modo de trabajo</span><Lista value={config.modo} onChange={e => modificar({ modo: e.target.value as Modo })}><option value="SIMULACION">Simulación · sin envíos</option><option value="PRUEBA">Prueba · solo números autorizados</option><option value="REAL">Real · interesados elegibles</option></Lista></label>
                <label className="sw-field"><span>Elegibilidad desde (hora SQL Server)</span><CampoFecha tipo="datetime-local" value={config.fechaDesde?.slice(0, 16) || ""} onChange={e => modificar({ fechaDesde: e.target.value || null })} /><small>Hora actual del servidor: {fecha(estado.ahoraServidor)}. {config.modo === "REAL" && !config.incluirHistoricos ? " Sin históricos: la fecha no podrá ser anterior a la activación." : " Se considerarán consultas desde la fecha seleccionada."}</small></label>
                <label className="sw-field"><span>Hora de inicio (Paraguay)</span><CampoFecha tipo="time" value={config.horaInicio} onChange={e => modificar({ horaInicio: e.target.value })} /></label>
                <label className="sw-field"><span>Hora de fin (Paraguay)</span><CampoFecha tipo="time" value={config.horaFin} onChange={e => modificar({ horaFin: e.target.value })} /></label>
                <label className="sw-field"><span>Separación entre envíos (minutos)</span><input type="number" min={1} max={1440} value={config.separacionMinutos} onChange={e => modificar({ separacionMinutos: Number(e.target.value) })} /></label>
              </div>
              {config.modo === "REAL" && <label className="si-check si-warning"><input type="checkbox" checked={!!config.incluirHistoricos} onChange={e => modificar({ incluirHistoricos: e.target.checked })} /> Incluir conversaciones anteriores a la activación, desde la fecha seleccionada.</label>}
              {(config.modo !== "REAL" || config.incluirHistoricos) && <label className="si-check si-warning"><input type="checkbox" checked={!!config.incluirMenuAnterior} onChange={e => modificar({ incluirMenuAnterior: e.target.checked })} /> Recuperar interesados atendidos con el menú inmobiliario anterior.</label>}
              {(config.modo !== "REAL" || config.incluirHistoricos) && !!config.incluirMenuAnterior && <p>Habilitá Bienvenida (etapa inicial del flujo). Los seguimientos del menú anterior se envían sin opciones numeradas para no cambiar el significado de las respuestas. Podés incluir la variable {"{url}"} en tus mensajes para que el cliente retome la consulta desde la publicación.</p>}
              {config.modo === "PRUEBA" && <label className="sw-field"><span>Celulares autorizados (uno por línea)</span><textarea rows={3} placeholder="5959XXXXXXXX" value={config.numerosPrueba} onChange={e => modificar({ numerosPrueba: e.target.value })} /><small>Solo se contactarán esos números si tienen una consulta inmobiliaria vigente. Usá números que autorizaron expresamente la prueba.</small></label>}
              {requiereConfirmacion && <label className="si-check si-warning"><input type="checkbox" checked={confirmado} onChange={e => setConfirmado(e.target.checked)} /> {config.modo === "PRUEBA" ? "Confirmo que estos números autorizaron la prueba y recibirán mensajes reales." : (config.incluirHistoricos ? "Confirmo que autorizo envíos reales a interesados elegibles, incluidos los anteriores a la activación desde la fecha seleccionada." : "Confirmo que autorizo envíos automáticos reales a nuevos interesados elegibles.")}</label>}
            </section>
            <section className="sw-panel si-panel">
              <h3>2. ¿En qué etapas hacer seguimiento?</h3>
              <p>Elegí solo las etapas comerciales en las que corresponde retomar una consulta sin respuesta. No selecciones la etapa de indecisión o rechazo.</p>
              {config.versionFlujo !== estado.versionFlujo && <div className="si-warning">El flujo publicado cambió. Los envíos quedan bloqueados hasta sincronizar y guardar. <button className="sw-btn sw-outline" type="button" onClick={sincronizarEtapas}>Sincronizar etapas</button></div>}
              <div className="si-stages">{estado.etapas.map(e => <label className={`si-stage ${config.etapas.includes(e.id) ? "si-selected" : ""}`} key={e.id}><input type="checkbox" checked={config.etapas.includes(e.id)} onChange={ev => modificar({ versionFlujo: estado.versionFlujo, etapas: ev.target.checked ? [...config.etapas.filter(id => estado.etapas.some(x => x.id === id)), e.id] : config.etapas.filter(id => id !== e.id && estado.etapas.some(x => x.id === id)) })} /><div><strong>{e.titulo}</strong><small>{e.opciones.map((o, i) => `${i + 1}. ${o}`).join(" · ")}</small></div></label>)}</div>
              {!estado.etapas.length && <p>No hay etapas elegibles en el flujo inmobiliario publicado.</p>}
              <label className="sw-field"><span>Frases adicionales para suspender seguimientos (una por línea)</span><textarea rows={3} value={config.frasesExcluir} onChange={e => modificar({ frasesExcluir: e.target.value })} /><small>Además de las bajas, pausas y rechazos explícitos que ya reconoce Panambí. Si una frase coincide, no se envía.</small></label>
            </section>
            <section className="sw-panel si-panel">
              <div className="si-section-head"><h3>3. Mensajes y tiempos</h3><button type="button" className="sw-btn sw-outline si-add" disabled={config.reglas.length >= 10} onClick={() => modificar({ reglas: [...config.reglas, nuevaRegla()] })}>+ Agregar seguimiento</button></div><p>Escribí los mensajes en esta pantalla. El primer plazo comienza con la última respuesta de Panambí; los siguientes, después del envío anterior.</p>
              <p>Las opciones se toman automáticamente de la etapa exacta que recibió el cliente del flujo nuevo. En conversaciones del menú anterior no se agregan opciones. Podés modificarlas en Prompts de Panambí → Inmobiliaria; no escribas una numeración manual.</p>
              {config.reglas.length === 0 && <div className="si-empty">Todavía no hay seguimientos configurados. Agregá un seguimiento para comenzar.</div>}
              <div className="si-rules">{config.reglas.map((r, i) => <div className="si-rule" key={i}>
                <div className="si-rule-head"><strong>Seguimiento {i + 1}</strong><label className="si-check"><input type="checkbox" checked={r.activo} onChange={e => cambiarRegla(i, { activo: e.target.checked })} /> Activo</label><div className="si-inline"><button type="button" className="sw-btn sw-outline" disabled={i === 0} onClick={() => mover(i, -1)} aria-label={`Subir seguimiento ${i + 1}`}>↑</button><button type="button" className="sw-btn sw-outline" disabled={i === config.reglas.length - 1} onClick={() => mover(i, 1)} aria-label={`Bajar seguimiento ${i + 1}`}>↓</button><button type="button" className="sw-btn sw-outline" onClick={() => modificar({ reglas: config.reglas.filter((_, j) => j !== i) })}>Quitar</button></div></div>
                <div className="si-fields"><label className="sw-field"><span>Demora</span><input type="number" min={1} max={43200} value={r.demoraValor} onChange={e => cambiarRegla(i, { demoraValor: Number(e.target.value) })} /></label><label className="sw-field"><span>Unidad</span><Lista value={r.demoraUnidad} onChange={e => cambiarRegla(i, { demoraUnidad: e.target.value as Unidad })}><option value="MINUTO">Minutos</option><option value="HORA">Horas</option><option value="DIA">Días</option></Lista></label></div>
                <label className="sw-field"><span>Mensaje ({r.mensaje.length}/850)</span><textarea rows={4} maxLength={850} value={r.mensaje} onChange={e => cambiarRegla(i, { mensaje: e.target.value })} /></label>
                <div className="si-inline">{["propiedad", "ubicacion", "url", "cliente"].map(v => <button type="button" className="sw-btn sw-outline" key={v} onClick={() => cambiarRegla(i, { mensaje: r.mensaje + `{${v}}` })}>{`{${v}}`}</button>)}</div>
                <label className="si-check"><input type="checkbox" checked={r.incluirOpciones} onChange={e => cambiarRegla(i, { incluirOpciones: e.target.checked })} /> Incluir las opciones de la etapa actual</label>
              </div>)}</div>
              {config.reglas.length > 0 && <div className="si-preview"><h4>Vista previa (datos ficticios)</h4><div className="si-fields"><label className="sw-field"><span>Seguimiento</span><Lista value={vistaRegla} onChange={e => setVistaRegla(Number(e.target.value))}>{config.reglas.map((_, i) => <option key={i} value={i}>Seguimiento {i + 1}</option>)}</Lista></label><label className="sw-field"><span>Etapa</span><Lista value={vistaEtapa} onChange={e => setVistaEtapa(e.target.value)}>{estado.etapas.map(e => <option key={e.id} value={e.id}>{e.titulo}</option>)}</Lista></label></div><div className="si-bubble">{textoVista}{reglaVista?.incluirOpciones && vista ? `\n\n${vista.opciones.map((o, i) => `${i + 1}. ${o}`).join("\n")}` : ""}</div></div>}
            </section>
            <section className="sw-panel si-save"><div><strong>{cambios ? "Cambios pendientes" : "Configuración guardada"}</strong><p>Modificar reglas no reinicia secuencias ya contactadas.</p></div><div className="si-inline"><button type="button" className="sw-btn sw-outline" onClick={() => void simular()} disabled={ocupado || cambios || estado.version === 0}>Simular configuración guardada</button><button type="button" className="sw-btn si-primary" onClick={() => void guardar()} disabled={ocupado || (!cambios && estado.version > 0) || (requiereConfirmacion && !confirmado)}>{ocupado ? "Procesando…" : "Guardar configuración"}</button></div></section>
          </>}
          {tab === "simulacion" && <section className="sw-panel si-panel"><div className="si-head"><div><h3>Cola estimada de seguimientos</h3><p>Solo lectura. No crea envíos ni modifica conversaciones. Muestra el próximo paso por interesado.</p></div><button type="button" className="sw-btn si-primary" disabled={ocupado || cambios || estado.version === 0} onClick={() => void simular()}>Ejecutar simulación</button></div>
            {cambios && <p>Guardá la configuración antes de simular.</p>}
            {simulacion && <><p>Configuración v{simulacion.version} · {simulacion.candidatos.length} candidatos · {simulacion.enHorario ? "En horario" : "Fuera de horario"}</p><div className="si-table"><table className="tv-tarjetas"><thead><tr><th>Propiedad / teléfono</th><th>Etapa / paso</th><th>Programado</th><th>Estado</th><th>Mensaje</th></tr></thead><tbody>{simulacion.candidatos.map(c => <tr key={c.idConversacion}><td data-col="Propiedad / teléfono">{c.propiedad}<br/><small>{c.telefono}</small></td><td data-col="Etapa / paso">{c.etapa} · {c.orden}</td><td data-col="Programado">{fecha(c.programadoPara)}</td><td data-col="Estado">{c.estado}</td><td data-col="Mensaje" className="si-message">{c.mensaje}</td></tr>)}</tbody></table></div>{simulacion.candidatos.length === 0 && <p>No se encontraron candidatos elegibles con la configuración guardada.</p>}</>}
          </section>}
          {tab === "historial" && <section className="sw-panel si-panel"><div className="si-head"><div><h3>Historial inmobiliario</h3><p>Últimos 200 intentos reales o de prueba. Los envíos inciertos no se reintentan automáticamente.</p></div><button className="sw-btn sw-outline" type="button" onClick={() => void actualizar()} disabled={ocupado}>Actualizar historial</button></div><div className="si-table"><table className="tv-tarjetas"><thead><tr><th>Propiedad / teléfono</th><th>Modo / paso</th><th>Intento</th><th>Estado</th><th>Mensaje / observación</th></tr></thead><tbody>{estado.historial.map(e => <tr key={e.id}><td data-col="Propiedad / teléfono">{e.propiedad}<br/><small>{e.telefono}</small></td><td data-col="Modo / paso">{e.modo} · {e.orden}</td><td data-col="Intento">{fecha(e.fechaIntento)}</td><td data-col="Estado">{e.estado}</td><td data-col="Mensaje / observación" className="si-message">{e.mensaje}{e.error && <p className="si-error">{e.error}</p>}</td></tr>)}</tbody></table></div>{estado.historial.length === 0 && <p>No hay intentos registrados.</p>}</section>}
        </>}
      </>}
    </main>
  </div>;
}
