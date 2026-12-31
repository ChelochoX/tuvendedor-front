import React from "react";

import { abrirFecha, mostrarFecha, PISTA_FECHA, TipoFecha } from "./fecha";

type Props = Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  "onChange" | "value" | "type"
> & {
  tipo: TipoFecha;
  value: string;
  min?: string;
  max?: string;
  onChange: (evento: React.ChangeEvent<HTMLInputElement>) => void;
};

/**
 * Fecha, hora o fecha y hora con nuestro calendario. Entrega los mismos
 * textos que el campo del navegador: 2026-12-31, 08:30 o 2026-12-31T08:30.
 */
const CampoFecha: React.FC<Props> = ({
  tipo,
  value,
  min,
  max,
  onChange,
  className = "",
  name,
  ...resto
}) => {
  const valor = value || "";
  const texto = mostrarFecha(tipo, valor);

  const abrir = (ancla: HTMLButtonElement) =>
    abrirFecha({
      ancla,
      tipo,
      valor,
      minimo: min,
      maximo: max,
      alElegir: (nuevo) =>
        onChange({
          target: { value: nuevo, name: name || "" },
          currentTarget: { value: nuevo, name: name || "" },
        } as React.ChangeEvent<HTMLInputElement>),
    });

  return (
    <button
      {...resto}
      type="button"
      aria-haspopup="dialog"
      aria-expanded="false"
      data-valor={valor}
      data-tipo={tipo}
      className={`tvp-campo ${className}`}
      onClick={(evento) => abrir(evento.currentTarget)}
      onKeyDown={(evento) => {
        if (evento.key !== "ArrowDown") return;
        evento.preventDefault();
        abrir(evento.currentTarget);
      }}
    >
      <span className={`tvp-valor${texto ? "" : " tvp-pista"}`}>
        {texto || PISTA_FECHA[tipo]}
      </span>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {tipo === "time" ? (
          <>
            <circle cx="12" cy="12" r="8.5" />
            <path d="M12 7.5V12l3 2" />
          </>
        ) : (
          <>
            <rect x="4" y="5.5" width="16" height="14.5" rx="3" />
            <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
          </>
        )}
      </svg>
    </button>
  );
};

export default CampoFecha;
