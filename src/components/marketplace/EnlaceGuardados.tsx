import { Link } from "react-router-dom";

import { RUTA_GUARDADOS, useGuardados } from "../../utils/guardados";
import Icono from "./Icono";

/** Acceso a los guardados en la cabecera. Aparece cuando hay alguno. */
const EnlaceGuardados = () => {
  const cantidad = useGuardados().length;

  if (!cantidad) return null;

  return (
    <Link
      className="tv-tema tv-guardados"
      to={RUTA_GUARDADOS}
      aria-label={`Ver guardados (${cantidad})`}
      title="Ver guardados"
    >
      <Icono nombre="marcador" tamano={21} />
      <b aria-hidden="true">{cantidad > 99 ? "99+" : cantidad}</b>
    </Link>
  );
};

export default EnlaceGuardados;
