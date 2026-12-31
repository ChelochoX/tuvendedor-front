import React, { useState } from "react";

type Props = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "type" | "className"
> & {
  className?: string;
  inputRef?: React.Ref<HTMLInputElement>;
};

/** Botón propio para adjuntar. Solo la galería o el explorador es del sistema. */
const CampoArchivo: React.FC<Props> = ({
  className = "",
  inputRef,
  onChange,
  ...resto
}) => {
  const [nombre, setNombre] = useState("");

  return (
    <span className={`tvp-archivo ${className}`}>
      <span className="tvp-archivo-boton">Elegir archivo</span>
      <span className="tvp-archivo-nombre">
        {nombre || "Todavía no elegiste ninguno"}
      </span>
      <input
        {...resto}
        ref={inputRef}
        type="file"
        onChange={(evento) => {
          setNombre(evento.target.files?.[0]?.name || "");
          onChange?.(evento);
        }}
      />
    </span>
  );
};

export default CampoArchivo;
