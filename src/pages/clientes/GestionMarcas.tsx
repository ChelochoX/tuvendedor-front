import { useEffect, useState } from "react";
import marcasService from "api/marcasService";
import { Marca } from "types/marca";
import { useNavigate } from "react-router-dom";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import BotonTema from "../../components/tema/BotonTema";
import { avisar } from "../../propios/avisos";

const GestionMarcas: React.FC = () => {
  const navigate = useNavigate();
  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [nombre, setNombre] = useState("");
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const nombreValido = nombre.trim().length > 0;

  const cargarMarcas = async () => {
    setLoading(true);
    try {
      const data = await marcasService.obtenerMarcas(false);
      setMarcas(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarMarcas();
  }, []);

  const guardarMarca = async () => {
    if (!nombre.trim()) return;

    try {
      if (editandoId) {
        await marcasService.editarMarca({
          id: editandoId,
          nombre,
        });
      } else {
        await marcasService.crearMarca({ nombre });
      }

      setNombre("");
      setEditandoId(null);
      cargarMarcas();
    } catch (e) {
      void avisar("Error al guardar la marca");
    }
  };

  const toggleEstado = async (marca: Marca) => {
    if (marca.estado === "Activo") {
      await marcasService.desactivarMarca(marca.id);
    } else {
      await marcasService.activarMarca(marca.id);
    }
    cargarMarcas();
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-neutral-900">
          Gestión de Marcas
        </h1>

        <div className="flex items-center gap-3">
        <button
          onClick={() => navigate("/clientes/dashboard")}
          className="flex items-center gap-2 px-4 py-2 rounded-full
           border border-neutral-300 text-[#7a5a00]
           hover:bg-yellow-400 hover:text-black
           transition-all duration-200"
        >
          <ArrowBackIcon fontSize="small" />
          Volver al Dashboard
        </button>
        <BotonTema />
        </div>
      </div>

      {/* Formulario */}
      <div className="bg-white p-4 rounded-2xl border border-neutral-200 mb-6">
        <h2 className="text-[#7a5a00] font-semibold mb-3">
          {editandoId ? "Editar marca" : "Nueva marca"}
        </h2>

        <div className="flex flex-wrap gap-3 sm:gap-4">
          <input
            type="text"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Nombre de la marca"
            className="min-w-0 flex-1 basis-40 px-3 py-2 rounded-xl bg-white border border-neutral-300 text-neutral-900"
          />

          <button
            onClick={guardarMarca}
            disabled={!nombreValido}
            className={`px-5 py-2.5 rounded-full font-semibold transition-all
              ${
                !nombreValido
                  ? "bg-neutral-200 text-neutral-600 cursor-not-allowed"
                  : editandoId
                    ? "bg-neutral-900 hover:bg-neutral-700 text-white"
                    : "bg-yellow-400 hover:bg-yellow-500 text-black"
              }
            `}
          >
            {editandoId ? "Actualizar" : "Guardar"}
          </button>
        </div>
      </div>

      {/* Tabla */}
      <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">
        <table className="tv-tarjetas w-full text-left text-sm">
          <thead className="bg-neutral-100 text-[#7a5a00] uppercase tracking-wide">
            <tr>
              <th className="px-4 py-3">Nombre</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3 text-right">Acciones</th>
            </tr>
          </thead>

          <tbody className="bg-white divide-y divide-neutral-200">
            {loading ? (
              <tr>
                <td colSpan={3} className="px-4 py-6 text-center text-neutral-600">
                  Cargando marcas...
                </td>
              </tr>
            ) : marcas.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-4 py-6 text-center text-neutral-600">
                  No hay marcas registradas
                </td>
              </tr>
            ) : (
              marcas.map((m) => (
                <tr key={m.id} className="hover:bg-neutral-100 transition-colors">
                  <td data-col="Nombre" className="px-4 py-3 font-medium text-neutral-900">
                    {m.nombre}
                  </td>

                  <td data-col="Estado" className="px-4 py-3">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold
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
                        setNombre(m.nombre);
                        setEditandoId(m.id);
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

export default GestionMarcas;
