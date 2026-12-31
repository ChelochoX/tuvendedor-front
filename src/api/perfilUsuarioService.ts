import type { ApiResponse } from "../types/api";
import type {
  CambioFoto,
  DatosEditablesPerfil,
  MiPerfilUsuario,
} from "../types/perfilUsuario.types";
import instance from "./axiosInstance";

const RUTA = "/Usuarios/mi-perfil";

/** Los datos sin cargar llegan como null: acá quedan como texto vacío. */
const normalizar = (datos: Partial<MiPerfilUsuario>): MiPerfilUsuario => ({
  idUsuario: datos.idUsuario ?? 0,
  nombreUsuario: datos.nombreUsuario ?? "",
  usuarioLogin: datos.usuarioLogin ?? "",
  email: datos.email ?? "",
  fotoPerfil: datos.fotoPerfil ?? "",
  telefono: datos.telefono ?? "",
  ciudad: datos.ciudad ?? "",
  direccion: datos.direccion ?? "",
  esVendedor: datos.esVendedor ?? false,
  nombreNegocio: datos.nombreNegocio ?? "",
  ruc: datos.ruc ?? "",
  rubro: datos.rubro ?? "",
});

const leer = (respuesta: ApiResponse<MiPerfilUsuario>): MiPerfilUsuario => {
  if (!respuesta?.Success || !respuesta.Data) {
    throw new Error("La respuesta del perfil llegó vacía.");
  }

  return normalizar(respuesta.Data);
};

export const obtenerMiPerfilUsuario = async (): Promise<MiPerfilUsuario> =>
  leer((await instance.get<ApiResponse<MiPerfilUsuario>>(RUTA)).data);

export const actualizarMiPerfilUsuario = async (
  datos: DatosEditablesPerfil,
  foto: CambioFoto,
): Promise<MiPerfilUsuario> => {
  const cuerpo = new FormData();

  cuerpo.append("NombreUsuario", datos.nombreUsuario);
  cuerpo.append("Telefono", datos.telefono);
  cuerpo.append("Ciudad", datos.ciudad);
  cuerpo.append("Direccion", datos.direccion);
  cuerpo.append("NombreNegocio", datos.nombreNegocio);
  cuerpo.append("Ruc", datos.ruc);
  cuerpo.append("Rubro", datos.rubro);

  if (foto === "quitar") cuerpo.append("QuitarFoto", "true");
  else if (foto) cuerpo.append("Foto", foto);

  const respuesta = await instance.put<ApiResponse<MiPerfilUsuario>>(
    RUTA,
    cuerpo,
    { headers: { "Content-Type": "multipart/form-data" } },
  );

  return leer(respuesta.data);
};
