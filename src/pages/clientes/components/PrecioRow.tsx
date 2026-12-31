// src/pages/clientes/components/PrecioRow.tsx
import { PrecioBlock } from "types/precioProducto";
import EditIcon from "@mui/icons-material/Edit";
import BlockIcon from "@mui/icons-material/Block";
import CheckIcon from "@mui/icons-material/Check";
import CampoFecha from "../../../propios/CampoFecha";

type Props = {
  tipo: "normal" | "promo";
  block: PrecioBlock;

  onChange: (field: keyof PrecioBlock, value: string) => void;
  onGuardar: () => void;

  onActivar?: () => void;
  onDesactivar?: () => void;
};

const ETIQUETAS: Record<string, string> = {
  precioPublico: "Público",
  precioDistribuidor: "Distribuidor",
  precioBase: "Base",
};

const money = (v: string) => (v ? Number(v).toLocaleString("es-PY") : "");

export const PrecioRow: React.FC<Props> = ({
  tipo,
  block,
  onChange,
  onGuardar,
  onActivar,
  onDesactivar,
}) => {
  return (
    <tr className="text-sm text-neutral-900 border-b border-neutral-200">
      <td data-col="Tipo" className="px-2 py-2 font-semibold capitalize">{tipo}</td>

      {["precioPublico", "precioDistribuidor", "precioBase"].map((f) => (
        <td
          key={f}
          data-col={ETIQUETAS[f]}
          className="px-2 py-1"
        >
          <input
            className="w-full bg-transparent border-b border-neutral-200 focus:border-neutral-900 outline-none"
            value={money(block[f as keyof PrecioBlock] as string)}
            onChange={(e) =>
              onChange(
                f as keyof PrecioBlock,
                e.target.value.replace(/\D/g, ""),
              )
            }
          />
        </td>
      ))}

      <td data-col="Entrega" className="px-2 py-1">
        <input
          className="w-full bg-transparent border-b border-neutral-200"
          value={money(block.entregaInicial)}
          onChange={(e) =>
            onChange("entregaInicial", e.target.value.replace(/\D/g, ""))
          }
        />
      </td>

      <td data-col="Cuota" className="px-2 py-1">
        <input
          className="w-full bg-transparent border-b border-neutral-200"
          value={money(block.importeCuota)}
          onChange={(e) =>
            onChange("importeCuota", e.target.value.replace(/\D/g, ""))
          }
        />
      </td>

      <td data-col="Interés" className="px-2 py-1">
        <input
          className="w-full bg-transparent border-b border-neutral-200 focus:border-neutral-900 outline-none"
          value={block.interes ?? ""}
          placeholder="0"
          onChange={(e) => {
            const value = e.target.value
              .replace(",", ".") // permitir coma
              .replace(/[^0-9.]/g, ""); // permitir solo números y punto

            onChange("interes", value.replace(",", "."));
          }}
        />
      </td>

      {/* FECHAS SOLO PARA PROMO */}
      {tipo === "promo" ? (
        <>
          <td data-col="Desde" className="px-2 py-1">
            <CampoFecha
              tipo="date"
              className="w-full bg-transparent border-b border-neutral-200"
              value={block.fechaDesde || ""}
              onChange={(e) => onChange("fechaDesde", e.target.value)}
            />
          </td>

          <td data-col="Hasta" className="px-2 py-1">
            <CampoFecha
              tipo="date"
              className="w-full bg-transparent border-b border-neutral-200"
              value={block.fechaHasta || ""}
              onChange={(e) => onChange("fechaHasta", e.target.value)}
            />
          </td>
        </>
      ) : (
        <>
          {/* columnas vacías para mantener alineación */}
          <td className="tv-celda-vacia" />
          <td className="tv-celda-vacia" />
        </>
      )}

      <td data-col="Plan" className="px-2 py-1">
        <input
          className="w-full bg-transparent border-b border-neutral-200 focus:border-neutral-900 outline-none"
          value={block.codigoPlan ?? ""}
          placeholder="Ej: C30C"
          onChange={(e) => onChange("codigoPlan", e.target.value.toUpperCase())}
        />
      </td>

      <td data-col="Estado" className="px-2 py-1">
        <span
          className={`px-2 py-0.5 rounded-full text-xs font-semibold
          ${
            block.estado === "Activo"
              ? "bg-emerald-50 text-emerald-800"
              : block.estado === "Inactivo"
                ? "bg-red-50 text-red-700"
                : "bg-neutral-100 text-neutral-700"
          }`}
        >
          {block.estado ?? "Nuevo"}
        </span>
      </td>

      <td data-col="Acciones" className="px-2 py-1 flex gap-2 justify-center">
        <button
          onClick={onGuardar}
          title={block.idListaPrecio ? "Editar precio" : "Guardar precio"}
          className={`w-8 h-8 flex items-center justify-center rounded-full
    ${
      block.idListaPrecio
        ? "bg-neutral-900 hover:bg-neutral-700 text-white"
        : "bg-yellow-400 hover:bg-yellow-500 text-black"
    }`}
        >
          {block.idListaPrecio ? (
            <EditIcon fontSize="small" />
          ) : (
            <CheckIcon fontSize="small" />
          )}
        </button>

        {block.estado === "Activo" && onDesactivar && (
          <button onClick={onDesactivar} title="Inactivar">
            <BlockIcon fontSize="small" />
          </button>
        )}

        {block.estado === "Inactivo" && onActivar && (
          <button onClick={onActivar} title="Activar">
            <CheckIcon fontSize="small" />
          </button>
        )}
      </td>
    </tr>
  );
};
