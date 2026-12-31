export interface MiPerfilUsuario {
  idUsuario: number;
  nombreUsuario: string;
  usuarioLogin: string;
  email: string;
  fotoPerfil: string;
  telefono: string;
  ciudad: string;
  direccion: string;
  esVendedor: boolean;
  nombreNegocio: string;
  ruc: string;
  rubro: string;
}

export type DatosEditablesPerfil = Pick<
  MiPerfilUsuario,
  | "nombreUsuario"
  | "telefono"
  | "ciudad"
  | "direccion"
  | "nombreNegocio"
  | "ruc"
  | "rubro"
>;

/** Archivo nuevo, "quitar" para dejarla vacía, o null si no cambió. */
export type CambioFoto = File | "quitar" | null;
