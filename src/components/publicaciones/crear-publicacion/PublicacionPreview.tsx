import ControlesVideo from "../../../propios/ControlesVideo";
import React from "react";
import { CreditCard } from "lucide-react";
import {
  CrearPublicacionForm,
  ImagenExistenteEditable,
} from "../../../types/publicacion.types";

interface PreviewArchivo {
  archivo: File;
  url: string;
  esVideo: boolean;
}

interface Props {
  form: CrearPublicacionForm;
  previews: PreviewArchivo[];
  imagenesExistentes?: ImagenExistenteEditable[];
}

const formatearPrecioPreview = (
  precio?: string | number | null,
  moneda?: string | null,
): string => {
  if (precio === null || precio === undefined || precio === "") {
    return moneda?.toUpperCase() === "USD" ? "USD 0" : "Gs. 0";
  }

  const textoPrecio = String(precio).trim();

  if (!textoPrecio) {
    return moneda?.toUpperCase() === "USD" ? "USD 0" : "Gs. 0";
  }

  const monedaNormalizada = moneda?.trim().toUpperCase() || "PYG";

  if (monedaNormalizada === "USD") {
    return `USD ${textoPrecio}`;
  }

  return `Gs. ${textoPrecio}`;
};

const PublicacionPreview: React.FC<Props> = ({
  form,
  previews,
  imagenesExistentes = [],
}) => {
  const principal = previews[0];

  const imagenExistentePrincipal = imagenesExistentes[0];

  const imagenExistenteUrl =
    imagenExistentePrincipal?.thumbUrl ||
    imagenExistentePrincipal?.mainUrl ||
    "";

  const monedaSeleccionada =
    form.moneda?.trim().toUpperCase() ||
    form.camposInmuebles?.moneda?.trim().toUpperCase() ||
    "PYG";

  return (
    <section className="flex h-full min-h-[420px] flex-col rounded-3xl border border-neutral-200 bg-white p-4">
      <h3 className="mb-4 text-lg font-black text-neutral-900">Vista previa</h3>

      <div className="overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-sm">
        <div className="relative h-56 bg-neutral-100">
          {principal ? (
            principal.esVideo ? (
              <>
              <video
                src={principal.url}
                className="h-full w-full object-cover"
                playsInline
              />
              <ControlesVideo key={principal.url} />
              </>
            ) : (
              <img
                src={principal.url}
                alt="Preview"
                className="h-full w-full object-cover"
              />
            )
          ) : imagenExistenteUrl ? (
            <img
              src={imagenExistenteUrl}
              alt="Imagen actual"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-neutral-600">
              Previsualización del producto
            </div>
          )}
        </div>

        <div className="p-4">
          <h4 className="line-clamp-1 text-lg font-extrabold text-neutral-900">
            {form.titulo || "Título de la publicación"}
          </h4>

          <p className="mt-2 line-clamp-2 text-sm text-neutral-600">
            {form.descripcion || "Descripción breve de la publicación."}
          </p>

          <p className="mt-3 text-xs font-semibold text-neutral-600">
            {form.ubicacion || "Ubicación"}
          </p>

          <p className="mt-4 text-xl font-black text-neutral-900">
            {formatearPrecioPreview(form.precio, monedaSeleccionada)}
          </p>

          {form.mostrarBotonesCompra && form.planCredito.length > 0 && (
            <div className="mt-4 rounded-2xl border border-[#ecd58a] bg-[#fff6d6] p-3">
              <p className="mb-2 flex items-center gap-2 text-xs font-black uppercase tracking-wide text-[#7a5a00]">
                <CreditCard size={15} />
                Planes disponibles
              </p>

              <div className="space-y-2">
                {form.planCredito.map((plan, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-sm"
                  >
                    <span className="text-neutral-700">
                      {plan.cuotas || "0"} cuotas
                    </span>

                    <span className="font-black text-neutral-900">
                      {formatearPrecioPreview(
                        plan.valorCuota || "0",
                        monedaSeleccionada,
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-neutral-200 bg-[#fafafa] p-4 text-xs leading-relaxed text-neutral-600">
        Esta vista es una aproximación de cómo se verá la publicación.
      </div>
    </section>
  );
};

export default PublicacionPreview;
