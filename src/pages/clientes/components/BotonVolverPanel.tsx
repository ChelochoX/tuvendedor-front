import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

type Props = { className?: string };

/** Un mismo regreso al dashboard de clientes para los módulos comerciales. */
export default function BotonVolverPanel({ className = "" }: Props) {
  const navigate = useNavigate();

  return (
    <button
      type="button"
      title="Volver al panel de clientes"
      aria-label="Volver al panel de clientes"
      onClick={() => navigate("/clientes/dashboard")}
      className={`grid h-[37px] w-[37px] shrink-0 place-items-center rounded-[11px] border border-neutral-200 bg-[#fafafa] text-neutral-900 transition-colors hover:border-neutral-400 hover:bg-neutral-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 ${className}`}
    >
      <ArrowLeft size={18} aria-hidden="true" />
    </button>
  );
}
