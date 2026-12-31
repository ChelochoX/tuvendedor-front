import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  BookOpen,
  CheckCircle2,
  Clock3,
  FileText,
  FolderSearch,
  Loader2,
  MessageCircle,
  PencilLine,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import BotonVolverPanel from "./components/BotonVolverPanel";
import {
  listarPrompts,
  publicarPrompt,
  restaurarPrompt,
  textoErrorPrompt,
  versionesPrompt,
  type PromptCatalogo,
  type PromptVersion,
} from "../../api/promptsPanambiService";
import CampoArchivo from "../../propios/CampoArchivo";
import Lista from "../../propios/Lista";
import { confirmar } from "../../propios/avisos";

type Filtro = "TODOS" | "EDITOR" | "LEGADO" | "PREDETERMINADO";
type Orden = "TITULO" | "CODIGO";
type Grupo = "INMOBILIARIA" | "TODOS" | "SOLICITUD" | "VENTAS" | "CLIENTES" | "MARKETPLACE" | "CREDITOS" | "SISTEMA";

const grupos: { id: Grupo; nombre: string; detalle: string }[] = [
  { id: "TODOS", nombre: "Todos", detalle: "Todas las plantillas" },
  { id: "SOLICITUD", nombre: "Solicitudes", detalle: "Datos del titular y documentos" },
  { id: "VENTAS", nombre: "Ventas de motos", detalle: "Modelos, precios y financiación" },
  { id: "CLIENTES", nombre: "Atención al cliente", detalle: "Saludos, consultas y seguimiento" },
  { id: "INMOBILIARIA", nombre: "Inmobiliaria", detalle: "Flujo comercial configurable" },
  { id: "MARKETPLACE", nombre: "Marketplace", detalle: "Productos y publicaciones" },
  { id: "CREDITOS", nombre: "Créditos", detalle: "Evaluación y condiciones" },
  { id: "SISTEMA", nombre: "Sistema y otros", detalle: "Instrucciones generales y especiales" },
];

const grupoDe = (item: PromptCatalogo): Grupo => {
  const c = item.codigo.toUpperCase();
  const categoria = (item.categoria || "").toUpperCase();
  if (c === "INMOBILIARIA_FLUJO") return "INMOBILIARIA";
  if (c.startsWith("SOLICITUD_") || c.startsWith("DOMICILIO_") ||
      c.startsWith("CEDULA_") || c.startsWith("LABORAL_") || c.startsWith("REF_FAMILIAR_") ||
      c.startsWith("REF_AMIGO") || categoria.includes("SOLICITUD")) return "SOLICITUD";
  if (c.startsWith("MOTO_") || c.startsWith("MOTOS_") || c.startsWith("CONTADO_") ||
      categoria.includes("MOTO")) return "VENTAS";
  if (c.startsWith("MARKETPLACE_") || categoria.includes("MARKETPLACE")) return "MARKETPLACE";
  if (c.startsWith("CREDITO_") || c.startsWith("GARANTE_") || categoria.includes("CREDITO")) return "CREDITOS";
  if (c.startsWith("RESPUESTA_") || c.startsWith("SALUDO_") || c.startsWith("DERIVACION_") ||
      c.startsWith("PAUSA_") || c.startsWith("DESISTIMIENTO_") || c.startsWith("BAJA_") ||
      c === "DICCIONARIO_SOCIAL" || categoria.includes("SOCIAL") || categoria.includes("ATENCION")) return "CLIENTES";
  return "SISTEMA";
};

const ejemplos: Record<string, { cliente: string; aclaracion: string }> = {
  DICCIONARIO_SOCIAL: {
    cliente: "Mba'éichapa che amigo / ¿Qué tal César? / Bien y vos",
    aclaracion:
      "Una expresión por línea: TIPO|expresión. Tipos válidos: SALUDO, RESPUESTA_SOCIAL, AGRADECIMIENTO, DESPEDIDA, ACLARACION. Publicar modifica el reconocimiento en nuevos mensajes SIN desplegar backend.",
  },
  RESPUESTA_SOCIAL: {
    cliente: "Bien, y vos?",
    aclaracion: "Solo cortesía: no vender productos sin solicitud.",
  },
  RESPUESTA_AGRADECIMIENTO: {
    cliente: "Aguyje",
    aclaracion: "Agradecimiento cordial sin recomendaciones.",
  },
  RESPUESTA_DESPEDIDA: {
    cliente: "Jajotopata",
    aclaracion: "Cerrar de forma amable.",
  },
  RESPUESTA_ACLARACION: {
    cliente: "No entendí",
    aclaracion: "Solicitar explicación concreta.",
  },
  MARKETPLACE_SALUDO: {
    cliente: "¿Qué opciones de terreno tenés por Areguá?",
    aclaracion:
      "Se utiliza después de encontrar coincidencias reales por rubro y zona. Si la plantilla incluye {opciones}, conservá esa variable.",
  },
  MARKETPLACE_CIERRE: {
    cliente: "Me interesa el segundo terreno",
    aclaracion:
      "Aparece al terminar de mostrar opciones reales. No modifica datos ni condiciones de las publicaciones.",
  },
  MARKETPLACE_SIN_RESULTADOS: {
    cliente: "¿Tenés terrenos en una zona sin publicaciones?",
    aclaracion:
      "El backend confirma que no existen coincidencias antes de utilizar este mensaje.",
  },
  CONVERSACION_GENERAL: {
    cliente: "Hola, ¿cómo me podés ayudar?",
    aclaracion:
      "Se envía a Ollama junto con las reglas de negocio y los datos verificables que aporta el sistema.",
  },
  SALUDO_CASUAL: {
    cliente: "Hola, ¿qué tal?",
    aclaracion:
      "Debe responder con amabilidad y sin ofrecer publicaciones no solicitadas.",
  },
  MOTO_VENTAS_BASE: {
    cliente: "¿Cuánto cuesta la Kenton?",
    aclaracion:
      "Estas instrucciones no alteran el precio, la disponibilidad ni las condiciones del catálogo.",
  },
};

const etiquetaOrigen = (origen: PromptCatalogo["origen"]): string => {
  if (origen === "EDITOR") return "Publicado";
  if (origen === "LEGADO") return "Original";
  return "Predeterminado";
};

const claseEstado = (origen: PromptCatalogo["origen"]): string => {
  if (origen === "EDITOR")
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (origen === "LEGADO")
    return "border-sky-200 bg-sky-50 text-sky-700";
  return "border-[#ecd58a] bg-[#fff6d6] text-[#7a5a00]";
};

const fechaLocal = (texto: string): string => {
  if (!texto) return "Fecha no disponible";
  const iso = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(texto) ? texto : `${texto}Z`;
  const fecha = new Date(iso);
  return Number.isNaN(fecha.getTime()) ? texto : fecha.toLocaleString("es-PY");
};

const descripcionPlantilla = (item: PromptCatalogo): string =>
  item.descripcion?.trim() || `Instrucciones de ${item.titulo.toLowerCase()}.`;

const tipoPlantilla = (
  item: PromptCatalogo,
): "moto" | "marketplace" | "general" | "credito" | "otra" => {
  if (item.codigo.startsWith("CREDITO_")) return "credito";
  if (item.codigo.startsWith("MARKETPLACE_")) return "marketplace";
  if (item.codigo.startsWith("MOTO_")) return "moto";
  if (
    [
      "CONVERSACION_GENERAL",
      "SALUDO_CASUAL",
      "DICCIONARIO_SOCIAL",
      "RESPUESTA_SOCIAL",
      "RESPUESTA_AGRADECIMIENTO",
      "RESPUESTA_DESPEDIDA",
      "RESPUESTA_ACLARACION",
    ].includes(item.codigo)
  )
    return "general";
  return "otra";
};

type OpcionInm = { texto: string; destino: string; alias: string };
type NodoInm = { id: string; titulo: string; mensaje: string; invalido: string; accion: string; siguiente: string; sinDato: string; opciones: OpcionInm[] };
type FlujoInm = { inicio: string; inactivo: string; nodos: NodoInm[] };
const accionesInm = [ ["MENU", "Mensaje y opciones"], ["PRECIO", "Informar precio"], ["MEDIDAS", "Informar medidas"], ["UBICACION", "Informar ubicación"], ["FOTOS", "Enlace a fotografías"], ["CAPTURAR", "Pedir día y horario"], ["HUMANO", "Derivar a asesor"], ["FIN", "Finalizar consulta"] ];
const EditorInm = ({ value, onChange, disabled }: { value: string; onChange: (s: string) => void; disabled: boolean }) => {
  const [seleccion, setSeleccion] = useState("");
  const [error, setError] = useState("");
  let flujo: FlujoInm = { inicio: "", inactivo: "", nodos: [] };
  try { if (value) { const x = JSON.parse(value); if (Array.isArray(x.nodos)) flujo = x; } } catch { /* la publicación se valida en servidor */ }
  const nodo = flujo.nodos.find(n => n.id === seleccion) ?? flujo.nodos[0];
  const guardar = (x: FlujoInm) => onChange(JSON.stringify(x));
  const cambiar = (x: Partial<NodoInm>) => { if (nodo) guardar({ ...flujo, nodos: flujo.nodos.map(n => n.id === nodo.id ? {...n, ...x} : n) }); };
  const clase = "w-full rounded-lg bg-white border border-neutral-200 p-2 text-sm text-neutral-900";
  const destino = (v: string, fn: (s:string)=>void) => <Lista className={clase} value={v} onChange={e=>fn(e.target.value)}><option value="">Seleccionar etapa</option>{flujo.nodos.map(n=><option key={n.id} value={n.id}>{n.titulo || n.id}</option>)}</Lista>;
  const mover = (i:number, d:number) => { const a = [...nodo.opciones]; [a[i], a[i+d]] = [a[i+d], a[i]]; cambiar({opciones:a}); };
  const opcion = (i:number, x:Partial<OpcionInm>) => cambiar({opciones:nodo.opciones.map((o,j)=>i===j?{...o,...x}:o)});
  return <fieldset disabled={disabled} className="space-y-3">
    <label className="block text-sm">Cargar configuración inicial (opcional)<CampoArchivo accept=".json,application/json" className="mt-2" onChange={async e=>{ const file=e.target.files?.[0]; if(!file)return; try { const x=JSON.parse(await file.text()); if(!Array.isArray(x.nodos)||typeof x.inicio!=="string"||typeof x.inactivo!=="string"||x.nodos.some((n:NodoInm)=>!Array.isArray(n.opciones)||typeof n.mensaje!=="string"||typeof n.id!=="string"))throw Error(); guardar(x); setSeleccion(x.inicio); setError(""); } catch {setError("Archivo de configuración inválido.");} e.target.value=""; }}/></label>
    {error && <p className="text-red-700">{error}</p>}
    <label className="block text-sm">Etapa inicial{destino(flujo.inicio,v=>guardar({...flujo,inicio:v}))}</label>
    <label className="block text-sm">Mensaje si la publicación ya no está activa<textarea className={clase} rows={2} value={flujo.inactivo} onChange={e=>guardar({...flujo,inactivo:e.target.value})}/></label>
    <div className="flex flex-wrap gap-2">{flujo.nodos.map(n=><button type="button" key={n.id} className={`rounded-lg border p-2 text-xs ${nodo?.id===n.id?"border-neutral-300 text-[#7a5a00]":"border-neutral-200"}`} onClick={()=>setSeleccion(n.id)}>{n.titulo||n.id}</button>)}<button type="button" className="border border-neutral-200 rounded-lg p-2 text-xs" onClick={()=>{let i=1;while(flujo.nodos.some(n=>n.id===`e${i}`))i++;const id=`e${i}`;guardar({...flujo,inicio:flujo.inicio||id,nodos:[...flujo.nodos,{id,titulo:"Nueva etapa",mensaje:"",invalido:"",accion:"MENU",siguiente:"",sinDato:"",opciones:[]}]});setSeleccion(id);}}>+ Agregar etapa</button></div>
    {nodo && <div className="space-y-3 border border-neutral-200 rounded-xl p-3">
      <label className="block text-sm">Nombre de etapa<input className={clase} value={nodo.titulo} onChange={e=>cambiar({titulo:e.target.value})}/></label>
      <label className="block text-sm">Qué hace esta etapa<Lista className={clase} value={nodo.accion} onChange={e=>cambiar({accion:e.target.value, opciones:["HUMANO","FIN"].includes(e.target.value)?[]:nodo.opciones})}>{accionesInm.map(([a,t])=><option key={a} value={a}>{t}</option>)}</Lista></label>
      <label className="block text-sm">Mensaje al cliente<textarea className={clase} rows={4} value={nodo.mensaje} onChange={e=>cambiar({mensaje:e.target.value})}/></label>
      <div className="flex flex-wrap gap-1">{["NOMBRE","PRECIO","MEDIDAS","UBICACION","URL","PREFERENCIA"].map(v=><button type="button" key={v} className="border border-neutral-200 rounded px-2 py-1 text-xs" onClick={()=>cambiar({mensaje:nodo.mensaje+" {"+v+"}"})}>+ {v}</button>)}</div>
      {["PRECIO","MEDIDAS","UBICACION","FOTOS"].includes(nodo.accion)&&<label className="block text-sm">Mensaje cuando falta el dato<textarea className={clase} value={nodo.sinDato} onChange={e=>cambiar({sinDato:e.target.value})}/></label>}
      {!["HUMANO","FIN"].includes(nodo.accion)&&<label className="block text-sm">Respuesta si no se reconoce la selección<textarea className={clase} value={nodo.invalido} onChange={e=>cambiar({invalido:e.target.value})}/></label>}
      {nodo.accion==="CAPTURAR"&&<label className="block text-sm">Después de recibir día u horario{destino(nodo.siguiente,v=>cambiar({siguiente:v}))}</label>}
      {!["HUMANO","FIN"].includes(nodo.accion)&&<div className="space-y-2">{nodo.opciones.map((o,i)=><div key={i} className="rounded border border-neutral-200 p-2 space-y-2"><div className="flex gap-3 items-center"><strong>Opción {i+1}</strong><button type="button" disabled={i===0} onClick={()=>mover(i,-1)}>↑</button><button type="button" disabled={i===nodo.opciones.length-1} onClick={()=>mover(i,1)}>↓</button><button type="button" className="text-red-700" onClick={()=>cambiar({opciones:nodo.opciones.filter((_,j)=>i!==j)})}>Eliminar</button></div><input className={clase} placeholder="Texto visible" value={o.texto} onChange={e=>opcion(i,{texto:e.target.value})}/><label className="block text-xs">Continuar en{destino(o.destino,v=>opcion(i,{destino:v}))}</label><label className="block text-xs">Frases equivalentes (una por línea, opcional)<textarea className={clase} rows={2} value={o.alias} onChange={e=>opcion(i,{alias:e.target.value})}/></label></div>)}<button type="button" disabled={nodo.opciones.length>=9} className="border rounded p-2 text-sm" onClick={()=>cambiar({opciones:[...nodo.opciones,{texto:"",destino:"",alias:""}]})}>+ Agregar opción</button></div>}
      <div className="bg-white rounded-lg p-3 text-sm whitespace-pre-wrap"><strong>Vista previa</strong>{"\n\n"}{nodo.mensaje}{nodo.opciones.map((o,i)=>`\n${i+1}. ${o.texto}`).join("")}</div>
      <button type="button" className="text-red-700 text-sm" onClick={async()=>{if(await confirmar("¿Eliminar esta etapa? Revisá los destinos que la utilizaban.")){guardar({...flujo,nodos:flujo.nodos.filter(n=>n.id!==nodo.id),inicio:flujo.inicio===nodo.id?"":flujo.inicio});setSeleccion("");}}}>Eliminar etapa</button>
    </div>}
  </fieldset>;
};

const PromptsPanambi: React.FC = () => {
  const [items, setItems] = useState<PromptCatalogo[]>([]);
  const [modalCodigo, setModalCodigo] = useState<string | null>(null);
  const [borrador, setBorrador] = useState("");
  const [historial, setHistorial] = useState<PromptVersion[]>([]);
  const [cargando, setCargando] = useState(true);
  const [cargandoHistorial, setCargandoHistorial] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [errorModal, setErrorModal] = useState("");
  const [aviso, setAviso] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("TODOS");
  const [grupo, setGrupo] = useState<Grupo>("TODOS");
  const [orden, setOrden] = useState<Orden>("TITULO");
  const dialogoRef = useRef<HTMLDivElement>(null);
  const enfoqueAnteriorRef = useRef<HTMLElement | null>(null);
  const solicitudHistorialRef = useRef(0);

  const actual = useMemo(
    () => items.find((item) => item.codigo === modalCodigo),
    [items, modalCodigo],
  );
  const modificado = !!actual && actual.contenido !== borrador;

  const cantidades = useMemo(
    () => ({
      TODOS: items.length,
      EDITOR: items.filter((i) => i.origen === "EDITOR").length,
      LEGADO: items.filter((i) => i.origen === "LEGADO").length,
      PREDETERMINADO: items.filter((i) => i.origen === "PREDETERMINADO").length,
    }),
    [items],
  );

  const visibles = useMemo(() => {
    const criterio = busqueda.trim().toLocaleLowerCase("es-PY");
    return items
      .filter((item) => {
        if (filtro !== "TODOS" && item.origen !== filtro) return false;
        if (grupo !== "TODOS" && grupoDe(item) !== grupo) return false;
        return (
          !criterio ||
          [item.titulo, item.codigo, item.descripcion].some((texto) =>
            (texto || "").toLocaleLowerCase("es-PY").includes(criterio),
          )
        );
      })
      .sort((a, b) =>
        orden === "CODIGO"
          ? a.codigo.localeCompare(b.codigo, "es")
          : a.titulo.localeCompare(b.titulo, "es"),
      );
  }, [items, busqueda, filtro, grupo, orden]);

  const cargar = async (codigoActivo?: string | null) => {
    setCargando(true);
    setError("");
    try {
      const datos = await listarPrompts();
      setItems(datos);
      if (codigoActivo) {
        const encontrado = datos.find((item) => item.codigo === codigoActivo);
        if (encontrado) setBorrador(encontrado.contenido);
      }
    } catch (e) {
      setError(textoErrorPrompt(e));
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    void cargar();
  }, []);

  const cerrar = async (): Promise<void> => {
    if (guardando) return;
    if (
      modificado &&
      !await confirmar("Tenés cambios sin publicar. ¿Descartarlos y cerrar?")
    )
      return;
    solicitudHistorialRef.current += 1;
    setModalCodigo(null);
    setHistorial([]);
    setErrorModal("");
  };

  const abrir = async (item: PromptCatalogo): Promise<void> => {
    if (guardando) return;
    if (
      modificado &&
      !await confirmar("Tenés cambios sin publicar. ¿Descartarlos?")
    )
      return;
    enfoqueAnteriorRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    setModalCodigo(item.codigo);
    setBorrador(item.contenido);
    setHistorial([]);
    setErrorModal("");
    setCargandoHistorial(true);
    const solicitud = ++solicitudHistorialRef.current;
    try {
      const versiones = await versionesPrompt(item.codigo);
      if (solicitud === solicitudHistorialRef.current) setHistorial(versiones);
    } catch (e) {
      if (solicitud === solicitudHistorialRef.current)
        setErrorModal(textoErrorPrompt(e));
    } finally {
      if (solicitud === solicitudHistorialRef.current)
        setCargandoHistorial(false);
    }
  };

  useEffect(() => {
    if (!modalCodigo) return;
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogoRef.current?.focus();
    return () => {
      document.body.style.overflow = overflowAnterior;
      enfoqueAnteriorRef.current?.focus();
    };
  }, [modalCodigo]);

  // Escape cierra el modal; se solicita confirmación si hay un texto sin publicar.
  useEffect(() => {
    if (!modalCodigo) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        void cerrar();
      }
      // Evitar que el foco abandone accidentalmente el diálogo con Tab.
      if (event.key === "Tab" && dialogoRef.current) {
        const elementos = Array.from(
          dialogoRef.current.querySelectorAll<HTMLElement>(
            "button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), a[href]",
          ),
        ).filter((el) => el.getClientRects().length > 0);
        if (!elementos.length) return;
        const primero = elementos[0];
        const ultimo = elementos[elementos.length - 1];
        if (
          event.shiftKey &&
          (document.activeElement === primero ||
            document.activeElement === dialogoRef.current)
        ) {
          event.preventDefault();
          ultimo.focus();
        } else if (!event.shiftKey && document.activeElement === ultimo) {
          event.preventDefault();
          primero.focus();
        }
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [modalCodigo, modificado, guardando]);

  const refrescar = async (): Promise<void> => {
    if (guardando) return;
    if (
      modificado &&
      !await confirmar("Tenés cambios sin publicar. ¿Descartarlos y actualizar?")
    )
      return;
    setAviso("");
    setErrorModal("");
    await cargar(modalCodigo);
    if (modalCodigo) {
      const solicitud = ++solicitudHistorialRef.current;
      setCargandoHistorial(true);
      try {
        const versiones = await versionesPrompt(modalCodigo);
        if (solicitud === solicitudHistorialRef.current)
          setHistorial(versiones);
      } catch (e) {
        if (solicitud === solicitudHistorialRef.current)
          setErrorModal(textoErrorPrompt(e));
      } finally {
        if (solicitud === solicitudHistorialRef.current)
          setCargandoHistorial(false);
      }
    }
  };

  const publicar = async (): Promise<void> => {
    if (!actual || !modificado || !borrador.trim() || guardando) return;
    if (
      !await confirmar(
        `¿Publicar los cambios de «${actual.titulo}»? Se utilizarán en los próximos mensajes.`,
      )
    )
      return;
    const codigo = actual.codigo;
    setGuardando(true);
    setErrorModal("");
    setAviso("");
    try {
      await publicarPrompt(codigo, borrador, actual.version);
      const datos = await listarPrompts();
      setItems(datos);
      setBorrador(
        datos.find((i) => i.codigo === codigo)?.contenido ?? borrador,
      );
      setHistorial(await versionesPrompt(codigo));
      setAviso(
        `Se publicó «${actual.titulo}». Los siguientes mensajes utilizarán la versión nueva.`,
      );
    } catch (e) {
      setErrorModal(textoErrorPrompt(e));
    } finally {
      setGuardando(false);
    }
  };

  const restaurar = async (version: number): Promise<void> => {
    if (!actual || guardando) return;
    if (
      modificado &&
      !await confirmar(
        "Tenés cambios sin publicar. ¿Descartarlos para restaurar una versión anterior?",
      )
    )
      return;
    if (
      !await confirmar(
        `¿Restaurar la versión ${version} de «${actual.titulo}»? Se publicará como una nueva versión.`,
      )
    )
      return;
    const codigo = actual.codigo;
    setGuardando(true);
    setErrorModal("");
    setAviso("");
    try {
      await restaurarPrompt(codigo, version, actual.version);
      const datos = await listarPrompts();
      setItems(datos);
      setBorrador(datos.find((i) => i.codigo === codigo)?.contenido ?? "");
      setHistorial(await versionesPrompt(codigo));
      setAviso(`Se restauró la versión ${version} de «${actual.titulo}».`);
    } catch (e) {
      setErrorModal(textoErrorPrompt(e));
    } finally {
      setGuardando(false);
    }
  };

  const filtros: { id: Filtro; texto: string; punto: string }[] = [
    { id: "TODOS", texto: "Todas", punto: "bg-yellow-400" },
    { id: "EDITOR", texto: "Publicadas", punto: "bg-emerald-400" },
    { id: "LEGADO", texto: "Originales", punto: "bg-sky-400" },
    { id: "PREDETERMINADO", texto: "Predeterminadas", punto: "bg-amber-400" },
  ];

  return (
    <main className="min-h-screen bg-[#f7f7f7] text-neutral-900 px-4 py-6 sm:px-7">
      <div className="mx-auto max-w-[1480px] space-y-5">
        <header className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex min-w-0 items-start gap-3">
            <BotonVolverPanel className="mt-0.5" />
            <div className="min-w-0">
              <h1 className="text-2xl font-bold flex gap-3 items-center">
                <Sparkles size={26} className="text-[#7a5a00]" /> Prompts de
                Panambí
              </h1>
              <p className="text-sm text-neutral-600 mt-1">
                Editá instrucciones comerciales y publicalas sin modificar el
                backend ni volver a desplegar.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void refrescar()}
            disabled={cargando || guardando}
            className="flex gap-2 items-center border border-neutral-200 rounded-lg px-4 py-2 text-sm hover:bg-neutral-100 disabled:opacity-40"
          >
            <RefreshCw size={15} className={cargando ? "animate-spin" : ""} />{" "}
            Actualizar
          </button>
        </header>

        <div className="rounded-xl border border-[#ecd58a] bg-[#fff6d6] text-sm p-4 flex gap-3 items-start">
          <ShieldAlert className="text-[#7a5a00] shrink-0 mt-0.5" size={18} />
          <div>
            <strong className="text-[#7a5a00]">Reglas protegidas:</strong> los
            prompts no pueden modificar datos reales del catálogo, anular
            atención humana ni evitar las reglas de rechazo. Los filtros
            comerciales se validan desde el backend.
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="border border-red-200 bg-red-50 text-red-800 p-3 rounded-lg"
          >
            {error}
          </div>
        )}
        {aviso && (
          <div
            role="status"
            className="border border-emerald-200 bg-emerald-50 text-emerald-700 p-3 rounded-lg flex gap-2 items-center"
          >
            <CheckCircle2 size={17} />
            {aviso}
          </div>
        )}

        <section aria-label="Plantillas disponibles" className="space-y-4">
          <nav aria-label="Grupos de prompts" className="flex gap-2 overflow-x-auto pb-2" role="tablist">
            {grupos.map((opcion) => {
              const cantidad = opcion.id === "TODOS" ? items.length : items.filter((i) => grupoDe(i) === opcion.id).length;
              return (
                <button key={opcion.id} type="button" role="tab"
                  aria-selected={grupo === opcion.id} title={opcion.detalle}
                  onClick={() => setGrupo(opcion.id)}
                  className={`shrink-0 rounded-xl border px-4 py-3 text-left transition-colors ${grupo === opcion.id
                    ? "border-neutral-300 bg-[#fff6d6] text-[#7a5a00]"
                    : "border-neutral-200 bg-white text-neutral-700 hover:border-neutral-200"}`}>
                  <span className="block text-sm font-semibold">{opcion.nombre} ({cantidad})</span>
                  <span className="block text-[11px] opacity-70 mt-0.5">{opcion.detalle}</span>
                </button>
              );
            })}
          </nav>
          <div className="flex flex-col xl:flex-row xl:items-center gap-3 xl:justify-between">
            <label className="relative block w-full xl:max-w-[370px]">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-600"
              />
              <span className="sr-only">Buscar plantillas</span>
              <input
                type="search"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar plantillas por nombre o código…"
                className="w-full rounded-xl border border-neutral-200 bg-white py-2.5 pl-10 pr-4 text-sm text-neutral-900 placeholder-neutral-500 focus:outline-none focus:border-neutral-900"
              />
            </label>
            <div className="flex items-center gap-2 flex-wrap">
              {filtros.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => setFiltro(item.id)}
                  aria-pressed={filtro === item.id}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold border transition-colors ${filtro === item.id ? "border-neutral-300 bg-[#fff6d6] text-[#7a5a00]" : "border-neutral-200 bg-white text-neutral-700 hover:border-neutral-200"}`}
                >
                  {item.id !== "TODOS" && (
                    <span
                      aria-hidden="true"
                      className={`h-2 w-2 rounded-full ${item.punto}`}
                    />
                  )}
                  {item.texto} ({cantidades[item.id]})
                </button>
              ))}
              <label className="sr-only" htmlFor="orden-prompts">
                Ordenar plantillas
              </label>
              <Lista
                id="orden-prompts"
                value={orden}
                onChange={(e) => setOrden(e.target.value as Orden)}
                className="bg-white border border-neutral-200 rounded-lg text-xs text-neutral-800 py-2 px-3 focus:outline-none focus:border-neutral-900"
              >
                <option value="TITULO">Nombre A–Z</option>
                <option value="CODIGO">Código A–Z</option>
              </Lista>
            </div>
          </div>

          {cargando && (
            <div className="flex items-center gap-2 p-5 text-neutral-600 text-sm">
              <Loader2 className="animate-spin" size={18} /> Cargando
              plantillas…
            </div>
          )}
          {!cargando && visibles.length === 0 && (
            <div className="rounded-xl border border-neutral-200 bg-white p-10 text-center space-y-2">
              <FolderSearch className="text-neutral-600 mx-auto" size={30} />
              <p className="font-medium">
                No hay plantillas que coincidan con la búsqueda.
              </p>
              <button
                type="button"
                onClick={() => {
                  setBusqueda("");
                  setFiltro("TODOS");
                  setGrupo("TODOS");
                }}
                className="text-[#7a5a00] text-sm underline"
              >
                Ver todas las plantillas
              </button>
            </div>
          )}
          {!cargando && visibles.length > 0 && (
            <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {visibles.map((item) => {
                const rubro = tipoPlantilla(item);
                const Icono =
                  rubro === "general"
                    ? MessageCircle
                    : rubro === "marketplace"
                      ? FolderSearch
                      : rubro === "credito"
                        ? FileText
                        : BookOpen;
                return (
                  <button
                    key={item.codigo}
                    type="button"
                    onClick={() => void abrir(item)}
                    className="group text-left flex flex-col gap-3 min-h-[148px] rounded-xl bg-white border border-neutral-200 p-4 hover:border-neutral-400 hover:bg-neutral-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-neutral-900 transition-all"
                  >
                    <div className="flex items-start gap-3">
                      <span className="shrink-0 flex items-center justify-center w-10 h-10 rounded-full border border-sky-200 bg-sky-50 text-sky-700 group-hover:text-neutral-900 group-hover:bg-[#fff6d6] group-hover:border-neutral-400">
                        <Icono size={19} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-neutral-900 leading-5 break-words">
                          {item.titulo}
                        </span>
                        <span className="block text-[11px] text-neutral-600 mt-1 break-all">
                          {item.codigo}
                        </span>
                      </span>
                      <PencilLine
                        size={15}
                        className="text-neutral-600 shrink-0 group-hover:text-neutral-900"
                      />
                    </div>
                    <p className="text-xs text-neutral-600 leading-5 line-clamp-2 flex-1">
                      {descripcionPlantilla(item)}
                    </p>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${claseEstado(item.origen)}`}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        {etiquetaOrigen(item.origen)}
                      </span>
                      {item.version > 0 && (
                        <span className="text-[11px] text-neutral-600">
                          Versión {item.version}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
          {!cargando && items.length > 0 && (
            <p className="text-xs text-neutral-600">
              Mostrando {visibles.length} de {items.length} plantillas.
              Seleccioná una tarjeta para abrir su editor.
            </p>
          )}
        </section>

        <aside className="rounded-xl border border-neutral-200 bg-white p-4 flex gap-3 items-start">
          <BookOpen size={21} className="text-[#7a5a00] shrink-0" />
          <div>
            <h2 className="font-semibold text-sm">Acerca de los prompts</h2>
            <p className="text-xs text-neutral-600 mt-1 leading-5">
              Cada plantilla determina una parte del estilo de conversación de
              Panambí. Los datos, rechazos y reglas comerciales siguen
              controlados por el backend.
            </p>
          </div>
        </aside>
      </div>

      {modalCodigo &&
        actual &&
        createPortal(
          <div
            className="fixed inset-0 z-[200] bg-white backdrop-blur-[3px] flex items-center justify-center px-2 py-3 sm:p-5"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) cerrar();
            }}
          >
            <div
              ref={dialogoRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="titulo-modal-prompt"
              tabIndex={-1}
              className="flex flex-col w-full max-w-4xl max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2.5rem)] overflow-hidden outline-none rounded-2xl bg-white border border-neutral-200 shadow-xl"
            >
              <header className="shrink-0 px-4 sm:px-6 py-4 flex items-start gap-3 border-b border-neutral-200">
                <span className="flex items-center justify-center w-11 h-11 rounded-xl bg-[#fff6d6] border border-[#ecd58a] text-[#7a5a00] shrink-0">
                  <MessageCircle size={22} />
                </span>
                <div className="min-w-0 flex-1">
                  <h2
                    id="titulo-modal-prompt"
                    className="text-lg sm:text-xl font-bold break-words"
                  >
                    {actual.titulo}
                  </h2>
                  <p className="text-xs sm:text-sm text-neutral-600 mt-1">
                    {descripcionPlantilla(actual)}
                  </p>
                  <div className="flex items-center gap-2 flex-wrap mt-2">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold ${claseEstado(actual.origen)}`}
                    >
                      {etiquetaOrigen(actual.origen)} ·{" "}
                      {actual.version
                        ? `Versión ${actual.version}`
                        : "Versión original"}
                    </span>
                    {modificado && (
                      <span className="rounded-full border border-[#ecd58a] bg-[#fff6d6] text-[#7a5a00] text-[11px] font-semibold px-2.5 py-1">
                        Cambios sin publicar
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={cerrar}
                  disabled={guardando}
                  aria-label="Cerrar editor"
                  className="p-2 rounded-lg hover:bg-neutral-100 text-neutral-700 disabled:opacity-40"
                >
                  <X size={21} />
                </button>
              </header>

              <div className="overflow-y-auto flex-1 min-h-0 p-4 sm:p-6 space-y-4 overscroll-contain">
                {errorModal && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
                  >
                    {errorModal}
                  </div>
                )}
                <section className="rounded-xl border border-neutral-200 bg-white p-3 sm:p-4 space-y-3">
                  <div className="flex gap-2 items-center justify-between flex-wrap">
                    <label
                      htmlFor="prompt-editor"
                      className="inline-flex gap-2 items-center text-sm font-semibold"
                    >
                      <PencilLine size={17} className="text-[#7a5a00]" />{" "}
                      Instrucciones y redacción
                    </label>
                    <span className="text-[11px] text-neutral-600 tabular-nums">
                      {borrador.length.toLocaleString("es-PY")} / 12.000
                      caracteres
                    </span>
                  </div>
                  {actual.codigo === "INMOBILIARIA_FLUJO" ? <EditorInm value={borrador} onChange={setBorrador} disabled={guardando}/> : <textarea
                    id="prompt-editor"
                    value={borrador}
                    onChange={(e) => setBorrador(e.target.value)}
                    maxLength={12000}
                    disabled={guardando}
                    spellCheck
                    rows={11}
                    className="block w-full min-h-[220px] sm:min-h-[260px] rounded-lg bg-white border border-neutral-300 p-3 sm:p-4 font-mono text-[13px] leading-6 text-neutral-900 focus:outline-none focus:border-neutral-900 resize-y disabled:opacity-60"
                  />}
                  <p className="text-[11px] text-neutral-600">
                    Los cambios no se aplican hasta presionar «Publicar
                    cambios».
                  </p>
                </section>
                <section className="rounded-xl border border-neutral-200 bg-white p-3 sm:p-4 space-y-2">
                  <h3 className="text-sm font-semibold inline-flex gap-2 items-center">
                    <BookOpen className="text-[#7a5a00]" size={17} /> Contexto
                    de ejemplo
                  </h3>
                  <div className="rounded-lg border border-neutral-200 bg-white px-3 py-3 text-sm text-neutral-800">
                    {ejemplos[actual.codigo]?.cliente ??
                      "Consulta comercial sobre una publicación de TuVendedor"}
                  </div>
                  <p className="text-xs leading-5 text-neutral-600">
                    {ejemplos[actual.codigo]?.aclaracion ??
                      "Este prompt se combina con la información confirmada por el backend."}
                  </p>
                  <p className="text-[11px] text-neutral-600">
                    Este ejemplo es orientativo: no llama a Ollama ni envía
                    mensajes de WhatsApp.
                  </p>
                </section>
                <section className="rounded-xl border border-neutral-200 bg-white p-3 sm:p-4 space-y-3">
                  <h3 className="inline-flex gap-2 items-center text-sm font-semibold">
                    <Clock3 size={18} className="text-[#7a5a00]" /> Historial y
                    recuperación
                  </h3>
                  {cargandoHistorial && (
                    <p className="text-neutral-600 text-xs flex gap-2 items-center">
                      <Loader2 size={14} className="animate-spin" /> Cargando
                      historial…
                    </p>
                  )}
                  {!cargandoHistorial && historial.length === 0 && (
                    <p className="text-neutral-600 text-xs">
                      Esta plantilla todavía no tiene versiones publicadas desde
                      el panel.
                    </p>
                  )}
                  {!cargandoHistorial &&
                    historial.map((version) => (
                      <div
                        key={version.id}
                        className="rounded-lg border border-neutral-200 bg-white px-3 py-3 flex items-center justify-between gap-3 flex-wrap"
                      >
                        <div>
                          <p className="text-sm font-semibold">
                            Versión {version.version} · {version.estado}
                          </p>
                          <p className="text-[11px] text-neutral-600 mt-1">
                            {fechaLocal(version.fechaCreacionUtc)} · Usuario{" "}
                            {version.idUsuario ?? "—"}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={guardando || version.estado === "PUBLICADO"}
                          onClick={() => void restaurar(version.version)}
                          className="inline-flex gap-1.5 items-center text-xs text-[#7a5a00] px-3 py-2 border border-[#ecd58a] rounded-lg hover:bg-[#fff6d6] disabled:opacity-35 disabled:cursor-not-allowed"
                        >
                          <RotateCcw size={14} /> Restaurar
                        </button>
                      </div>
                    ))}
                </section>
              </div>

              <footer className="shrink-0 border-t border-neutral-200 px-4 sm:px-6 py-3 sm:py-4 bg-white flex gap-3 items-center justify-between flex-wrap">
                <button
                  type="button"
                  onClick={cerrar}
                  disabled={guardando}
                  className="px-4 py-2.5 rounded-lg border border-neutral-200 text-neutral-800 hover:bg-neutral-100 disabled:opacity-40 text-sm"
                >
                  {modificado ? "Descartar y cerrar" : "Cerrar"}
                </button>
                <button
                  type="button"
                  onClick={() => void publicar()}
                  disabled={!modificado || !borrador.trim() || guardando}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-yellow-400 hover:bg-yellow-300 text-[#17160f] font-bold text-sm disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {guardando ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Save size={16} />
                  )}
                  {guardando ? "Publicando…" : "Publicar cambios"}
                </button>
              </footer>
            </div>
          </div>,
          document.body,
        )}
    </main>
  );
};

export default PromptsPanambi;
