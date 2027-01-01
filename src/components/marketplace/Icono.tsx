const TRAZOS = {
  casa:
    '<path d="M3 11l9-7 9 7v9h-6v-6H9v6H3z"/>',
  moto:
    '<circle cx="5.5" cy="16" r="3.5"/><circle cx="18.5" cy="16" r="3.5"/><path d="M5.5 16l4-6h6l3 6M9.5 10L8 7.500H5.500M15.5 10L14 6h3M9 16h4.500l2-6"/>',
  auto:
    '<path d="M3 16v-4l2.5-1L8 6.500h6.500L18 11l3 1v4h-2M9 16h6M3 16h2"/><circle cx="7" cy="16.5" r="2"/><circle cx="17" cy="16.5" r="2"/><path d="M6 11h11"/>',
  terreno:
    '<path d="M12 14s4.5-4 4.5-7.200a4.5 4.5 0 0 0-9 0C7.5 10 12 14 12 14z"/><path d="M6.5 12L3 13.500V21l6-2.5 6 2.5 6-2.500V11l-3.5 1.5"/>',
  servicio:
    '<rect x="3" y="7.5" width="18" height="12.5" rx="2.5"/><path d="M8.5 7.500V5.500a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v2M3 13h18"/>',
  categorias:
    '<rect x="4" y="4" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2"/>',
  megafono:
    '<path d="M4 10v4h3l9 4.500v-13L7 10zM19 9.500a4 4 0 0 1 0 5M7.5 14l1.5 5"/>',
  mas:
    '<path d="M12 5v14M5 12h14"/>',
  menos:
    '<path d="M5 12h14"/>',
  usuario:
    '<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.500c1-4 4-5.5 7.5-5.500s6.5 1.5 7.5 5.5"/>',
  corazon:
    '<path d="M12 20.500S3.5 15.5 2.8 9.800C2.4 6.5 4.6 4.3 7.3 4.300c2 0 3.7 1.1 4.7 2.9 1-1.8 2.7-2.9 4.7-2.9 2.7 0 4.9 2.2 4.5 5.500C20.5 15.5 12 20.5 12 20.500z"/>',
  ojo:
    '<path d="M2.500 12s3.500-6.500 9.500-6.500S21.500 12 21.500 12s-3.500 6.500-9.500 6.500S2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/>',
  etiqueta:
    '<path d="M3.500 4.500h7.500l9.500 9.500-7 7L4 11.500z"/><circle cx="8" cy="9" r="1.300"/>',
  escudo:
    '<path d="M12 3.500l7.500 2.800v5.200c0 4.500-3 7.700-7.500 9.500-4.500-1.800-7.500-5-7.500-9.500V6.300zM8.500 12l2.500 2.500 4.500-5"/>',
  caja:
    '<path d="M4 8.500h16V20H4zM3 4.500h18v4H3zM9.500 12.500h5"/>',
  izquierda:
    '<path d="M15 5l-7 7 7 7"/>',
  derecha:
    '<path d="M9 5l7 7-7 7"/>',
  pausa:
    '<path d="M9 6v12M15 6v12"/>',
  reproducir:
    '<path d="M8 5.500v13l10-6.500z"/>',
  marcador: '<path d="M6.500 4h11a1 1 0 0 1 1 1v15.500L12 16l-6.500 4.500V5a1 1 0 0 1 1-1z"/>',
  compartir: '<path d="M12 15V3.500M7.500 7.500L12 3.200l4.500 4.300M5 12.500V19a1.500 1.500 0 0 0 1.500 1.500h11A1.500 1.500 0 0 0 19 19v-6.500"/>',
  whatsapp: '<path d="M3.500 20.500l1.300-4.600a8.500 8.500 0 1 1 3.300 3.200z"/><path fill="currentColor" stroke="none" d="M9.300 7.300c-.3-.6-.9-.6-1.300-.3-.7.500-1.100 1.300-1 2.300.4 3.400 4 6.900 7.500 7.300 1.100.1 2-.4 2.400-1.200.2-.5.1-.9-.3-1.200l-1.700-.9c-.4-.2-.7-.1-1 .2l-.6.7c-1.500-.6-2.700-1.800-3.300-3.200l.6-.6c.3-.3.4-.6.2-1z"/>',
  lupa: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  cerrar: '<path d="M6 6l12 12M18 6L6 18"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  lista: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
  vitrina: '<path d="M4 10v10h16V10M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM10 20v-5h4v5"/>',
  personas: '<circle cx="9" cy="8.5" r="3.5"/><path d="M2.500 20c.7-3.600 3.200-5.500 6.500-5.500s5.800 1.900 6.500 5.500M16 5.300a3.500 3.500 0 0 1 0 6.400M18 14.800c2 .8 3.200 2.500 3.600 5.200"/>',
  grafico: '<path d="M4 4v16h16M8.500 16v-4M13 16V8M17.500 16v-6"/>',
  estrella: '<path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900L12 16.900l-5.200 2.800 1-5.900-4.300-4.100 5.900-.8z"/>',
  imagen: '<rect x="3.500" y="4.500" width="17" height="15" rx="2.500"/><circle cx="9" cy="10" r="1.700"/><path d="M4 17l5-4 3.500 2.700L16 12l4.500 4"/>',
  salir: '<path d="M14 4H5v16h9M10 12h10M16.500 8.500L20 12l-3.500 3.500"/>',
} as const;

export type NombreIcono = keyof typeof TRAZOS;

interface Props {
  nombre: NombreIcono;
  tamano?: number;
  className?: string;
}

/** Íconos de línea del diseño público (trazos fijos, sin contenido externo). */
const Icono = ({ nombre, tamano = 24, className = "" }: Props) => (
  <svg
    className={`tv-ico ${className}`}
    width={tamano}
    height={tamano}
    viewBox="0 0 24 24"
    aria-hidden="true"
    dangerouslySetInnerHTML={{ __html: TRAZOS[nombre] }}
  />
);

export default Icono;
