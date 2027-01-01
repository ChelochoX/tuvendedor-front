import React, { useEffect, useState } from "react";

const AVATAR_POR_DEFECTO =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' fill='%23ffd02b'/%3E%3Ccircle cx='20' cy='15' r='7' fill='%231b1b1b'/%3E%3Cpath d='M6 40c0-10 6-15 14-15s14 5 14 15z' fill='%231b1b1b'/%3E%3C/svg%3E";

interface Props {
  url?: string;
  alt?: string;
  className?: string;
}

/** Foto del usuario. Si no tiene, o si la guardada no carga, muestra la silueta. */
const Avatar: React.FC<Props> = ({ url, alt = "", className }) => {
  const foto = url?.trim() || "";
  const [fallo, setFallo] = useState(false);

  useEffect(() => setFallo(false), [foto]);

  return (
    <img
      className={className}
      src={foto && !fallo ? foto : AVATAR_POR_DEFECTO}
      alt={alt}
      // Google rechaza a veces sus fotos cuando se piden desde otro sitio.
      referrerPolicy="no-referrer"
      onError={() => setFallo(true)}
    />
  );
};

export default Avatar;
