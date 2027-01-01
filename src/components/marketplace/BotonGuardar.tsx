import Swal from "sweetalert2";

import { alternarGuardado, useGuardados } from "../../utils/guardados";
import Icono from "./Icono";

/** Marcador: guarda la publicación en este dispositivo. */
const BotonGuardar = ({ id }: { id: number }) => {
  const guardada = useGuardados().includes(id);
  const nombre = guardada ? "Quitar de guardados" : "Guardar publicación";

  const alternar = () => {
    const quedo = alternarGuardado(id);

    void Swal.fire({
      toast: true,
      position: "top",
      icon: "success",
      title: quedo ? "Guardada en este dispositivo" : "Quitada de guardados",
      showConfirmButton: false,
      timer: 1800,
    });
  };

  return (
    <button
      type="button"
      className="tv-marcador"
      onClick={alternar}
      aria-pressed={guardada}
      aria-label={nombre}
      title={nombre}
    >
      <Icono nombre="marcador" tamano={22} />
    </button>
  );
};

export default BotonGuardar;
