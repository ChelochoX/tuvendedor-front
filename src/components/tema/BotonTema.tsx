import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { cambiarTema, escucharTema, leerTema } from "../../utils/tema";

type Props = {
  className?: string;
  /** Muestra también el nombre, para usarlo dentro de un menú. */
  conTexto?: boolean;
  tamano?: number;
};

const REDONDO =
  "inline-grid h-10 w-10 shrink-0 place-items-center rounded-full border border-neutral-300 bg-white text-neutral-900 transition-colors hover:bg-neutral-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 print:hidden";

/** Sol o luna: cambia entre modo claro y oscuro. */
export default function BotonTema({
  className = REDONDO,
  conTexto = false,
  tamano = 19,
}: Props) {
  const oscuro = useSyncExternalStore(escucharTema, leerTema) === "oscuro";
  const nombre = oscuro ? "Modo claro" : "Modo oscuro";
  const Dibujo = oscuro ? Sun : Moon;

  return (
    <button
      type="button"
      className={className}
      onClick={() => cambiarTema(oscuro ? "claro" : "oscuro")}
      title={nombre}
      aria-label={conTexto ? undefined : nombre}
    >
      <Dibujo size={tamano} aria-hidden="true" />
      {conTexto && <span>{nombre}</span>}
    </button>
  );
}
