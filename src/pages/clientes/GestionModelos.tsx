import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";

import marcasService from "api/marcasService";
import modelosService from "api/modelosProductoService";

import { Marca } from "types/marca";
import {
  ModeloProducto,
  CrearModeloProductoRequest,
} from "types/modeloProducto";
import BotonTema from "../../components/tema/BotonTema";
import Lista from "../../propios/Lista";
import { avisar } from "../../propios/avisos";

const GestionModelos: React.FC = () => {
  const navigate = useNavigate();

  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [modelos, setModelos] = useState<ModeloProducto[]>([]);
  const [marcaSeleccionada, setMarcaSeleccionada] = useState<number | "">("");

  const [nombreModelo, setNombreModelo] = useState("");
  const [codigoReferencia, setCodigoReferencia] = useState("");
  const [rubro, setRubro] = useState("MOTO");

  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    cargarMarcas();
  }, []);

  useEffect(() => {
    if (marcaSeleccionada) cargarModelos();
    else setModelos([]);
  }, [marcaSeleccionada]);

  const cargarMarcas = async () => {
    const data = await marcasService.obtenerMarcas(true);
    setMarcas(data);
  };

  const cargarModelos = async () => {
    setLoading(true);
    try {
      const data = await modelosService.obtenerModelos(
        Number(marcaSeleccionada),
        false,
      );
      setModelos(data);
    } finally {
      setLoading(false);
    }
  };

  const guardarModelo = async () => {
    if (!marcaSeleccionada || !nombreModelo.trim()) return;

    try {
      if (editandoId) {
        await modelosService.editarModelo({
          id: editandoId,
          idMarca: Number(marcaSeleccionada),
          nombreModelo,
          codigoReferencia,
        });
      } else {
        const payload: CrearModeloProductoRequest = {
          idMarca: Number(marcaSeleccionada),
          nombreModelo,
          codigoReferencia,
          rubro,
        };
        await modelosService.crearModelo(payload);
      }

      setNombreModelo("");
      setCodigoReferencia("");
      setEditandoId(null);
      cargarModelos();
    } catch {
      void avisar("Error al guardar el modelo");
    }
  };

  const toggleEstado = async (m: ModeloProducto) => {
    if (m.estado === "Activo") await modelosService.desactivarModelo(m.id);
    else await modelosService.activarModelo(m.id);

    cargarModelos();
  };

  return (
    <div className="p-6">
      {/* HEADER */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-neutral-900">
          Gestión de Modelos
        </h1>

        <div className="flex items-center gap-3">
        <button
          onClick={() => navigate("/clientes/dashboard")}
          className="flex items-center gap-2 px-4 py-2 rounded-full
          border border-neutral-300 text-[#7a5a00]
          hover:bg-yellow-400 hover:text-black"
        >
          <ArrowBackIcon fontSize="small" />
          Volver al Dashboard
        </button>
        <BotonTema />
        </div>
      </div>

      {/* SELECT MARCA */}
      <div className="mb-6">
        <label className="text-sm text-neutral-700 block mb-1">Marca</label>
        <Lista
          value={marcaSeleccionada}
          onChange={(e) =>
            setMarcaSeleccionada(
              e.target.value === "" ? "" : Number(e.target.value),
            )
          }
          className="w-full md:w-80 bg-white text-neutral-900 px-4 py-2 rounded-lg
          border border-neutral-300 focus:ring-2 focus:ring-neutral-900"
        >
          <option value="">Seleccionar marca</option>
          {marcas.map((m) => (
            <option key={m.id} value={m.id}>
              {m.nombre}
            </option>
          ))}
        </Lista>
      </div>

      {/* FORM */}
      {marcaSeleccionada && (
        <div className="bg-white p-4 rounded-2xl border border-neutral-200 mb-6">
          <h2 className="text-[#7a5a00] font-semibold mb-3">
            {editandoId ? "Editar modelo" : "Nuevo modelo"}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              placeholder="Nombre del modelo"
              value={nombreModelo}
              onChange={(e) => setNombreModelo(e.target.value)}
              className="px-3 py-2 rounded-xl bg-white border border-neutral-300 text-neutral-900"
            />

            <input
              placeholder="Código referencia"
              value={codigoReferencia}
              onChange={(e) => setCodigoReferencia(e.target.value)}
              className="px-3 py-2 rounded-xl bg-white border border-neutral-300 text-neutral-900"
            />

            <button
              onClick={guardarModelo}
              className={`px-5 py-2.5 rounded-full font-semibold transition-all
                ${
                  editandoId
                    ? "bg-orange-400 hover:bg-orange-500 text-black"
                    : "bg-yellow-400 hover:bg-yellow-500 text-black"
                }
            `}
            >
              {editandoId ? "Actualizar" : "Guardar"}
            </button>
          </div>
        </div>
      )}

      {/* TABLA */}
      <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">
        <table className="tv-tarjetas w-full text-left text-sm">
          <thead className="bg-neutral-100 text-[#7a5a00]">
            <tr>
              <th className="px-4 py-3">Modelo</th>
              <th className="px-4 py-3">Código</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3 text-right">Acciones</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-neutral-200 text-neutral-900">
            {loading ? (
              <tr>
                <td colSpan={4} className="text-center py-6 text-neutral-600">
                  Cargando modelos...
                </td>
              </tr>
            ) : modelos.length === 0 ? (
              <tr>
                <td colSpan={4} className="text-center py-6 text-neutral-600">
                  No hay modelos para esta marca
                </td>
              </tr>
            ) : (
              modelos.map((m) => (
                <tr
                  key={m.id}
                  className="hover:bg-neutral-100 transition-colors"
                >
                  <td data-col="Modelo" className="px-4 py-3 font-medium text-neutral-900">
                    {m.nombreModelo}
                  </td>

                  <td data-col="Código" className="px-4 py-3 text-neutral-800">
                    {m.codigoReferencia}
                  </td>
                  <td data-col="Estado" className="px-4 py-3">
                    <span
                      className={`px-3 py-1 rounded-full text-xs
                      ${
                        m.estado === "Activo"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-red-50 text-red-700"
                      }`}
                    >
                      {m.estado}
                    </span>
                  </td>

                  <td data-col="Acciones" className="px-4 py-3 text-right">
                    <button
                      onClick={() => {
                        setEditandoId(m.id);
                        setNombreModelo(m.nombreModelo);
                        setCodigoReferencia(m.codigoReferencia);
                      }}
                      className="mr-2 rounded-full border border-neutral-300 px-3 py-1.5 text-xs font-semibold text-neutral-900 hover:border-neutral-900"
                    >
                      Editar
                    </button>

                    <button
                      onClick={() => toggleEstado(m)}
                      className="rounded-full px-3 py-1.5 text-xs font-semibold text-neutral-700 underline hover:text-neutral-900"
                    >
                      {m.estado === "Activo" ? "Desactivar" : "Activar"}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default GestionModelos;
