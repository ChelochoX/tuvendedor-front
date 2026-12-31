// src/pages/clientes/components/PreciosTable.tsx
import { PrecioBlock, PrecioModelo } from "types/precioProducto";
import { PrecioRow } from "./PrecioRow";
import { AddPromoRow } from "./AddPromoRow";

type Props = {
  precios: PrecioModelo;

  onChange: (
    tipo: "normal" | "promo",
    field: keyof PrecioBlock,
    value: string,
  ) => void;

  onGuardar: (tipo: "normal" | "promo") => void;
  onAgregarPromo: () => void;

  onActivar: (id: number) => void;
  onDesactivar: (id: number) => void;
};

export const PreciosTable: React.FC<Props> = ({
  precios,
  onChange,
  onGuardar,
  onAgregarPromo,
  onActivar,
  onDesactivar,
}) => {
  return (
    <div className="overflow-x-auto border border-neutral-200 rounded-xl">
      <table className="tv-tarjetas tv-tarjetas-2 min-w-[1000px] w-full">
        <thead className="bg-[#fafafa] text-left text-xs text-neutral-600 [&_th]:px-2 [&_th]:py-3 [&_th]:font-semibold">
          <tr>
            <th>Tipo</th>
            <th>Público</th>
            <th>Distrib.</th>
            <th>Base</th>
            <th>Entrega</th>
            <th>Cuota</th>
            <th>Interés</th>
            <th>Desde</th>
            <th>Hasta</th>
            <th>Plan</th>
            <th>Estado</th>
            <th>Acciones</th>
          </tr>
        </thead>

        <tbody>
          <PrecioRow
            tipo="normal"
            block={precios.normal}
            onChange={(f, v) => onChange("normal", f, v)}
            onGuardar={() => onGuardar("normal")}
            onActivar={() =>
              precios.normal.idListaPrecio &&
              onActivar(precios.normal.idListaPrecio)
            }
            onDesactivar={() =>
              precios.normal.idListaPrecio &&
              onDesactivar(precios.normal.idListaPrecio)
            }
          />

          {precios.promo ? (
            <PrecioRow
              tipo="promo"
              block={precios.promo}
              onChange={(f, v) => onChange("promo", f, v)}
              onGuardar={() => onGuardar("promo")}
              onActivar={() =>
                precios.promo?.idListaPrecio &&
                onActivar(precios.promo.idListaPrecio)
              }
              onDesactivar={() =>
                precios.promo?.idListaPrecio &&
                onDesactivar(precios.promo.idListaPrecio)
              }
            />
          ) : (
            <AddPromoRow onAgregarPromo={onAgregarPromo} />
          )}
        </tbody>
      </table>
    </div>
  );
};
