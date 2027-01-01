import Swal from "sweetalert2";

const ESTILO = {
  buttonsStyling: false,
  // La ventana de atrás no recibe las teclas (por ejemplo, Escape).
  keydownListenerCapture: true,
  customClass: {
    popup: "tvp-aviso",
    confirmButton: "tvp-boton tvp-principal",
    cancelButton: "tvp-boton",
  },
};

/** La pregunta va de título y el resto, abajo. No cambia ninguna palabra. */
const separar = (mensaje: string) => {
  const pregunta = /¿[^?]+\?/.exec(mensaje)?.[0];
  if (!pregunta) return { title: mensaje };
  const resto = mensaje.replace(pregunta, "").trim();
  return { title: pregunta, text: resto || undefined };
};

/** Pide confirmación con nuestro diseño. Devuelve true si aceptan. */
export const confirmar = async (mensaje: string): Promise<boolean> => {
  const respuesta = await Swal.fire({
    ...ESTILO,
    ...separar(mensaje),
    icon: "question",
    showCancelButton: true,
    confirmButtonText: "Aceptar",
    cancelButtonText: "Cancelar",
    reverseButtons: true,
  });

  return respuesta.isConfirmed;
};

/** Muestra un aviso con nuestro diseño. */
export const avisar = async (mensaje: string): Promise<void> => {
  await Swal.fire({
    ...ESTILO,
    title: mensaje,
    icon: "info",
    confirmButtonText: "Aceptar",
  });
};

/** Avisa, con nuestro diseño, que algo salió bien. */
export const avisarListo = async (texto: string): Promise<void> => {
  await Swal.fire({
    ...ESTILO,
    title: "¡Listo!",
    text: texto,
    icon: "success",
    confirmButtonText: "Aceptar",
  });
};
