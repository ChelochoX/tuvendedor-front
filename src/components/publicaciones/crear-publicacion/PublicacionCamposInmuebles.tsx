import React from "react";
import { CrearPublicacionForm } from "../../../types/publicacion.types";
import Lista from "../../../propios/Lista";

interface Props {
  form: CrearPublicacionForm;
  onCampoInmueble: (
    campo: keyof CrearPublicacionForm["camposInmuebles"],
    valor: string,
  ) => void;
}

const PublicacionCamposInmuebles: React.FC<Props> = ({
  form,
  onCampoInmueble,
}) => {
  const inmueble = form.camposInmuebles;

  return (
    <section className="rounded-2xl border border-[#ecd58a] bg-[#fff6d6] p-4">
      <div className="mb-4">
        <h3 className="text-lg font-bold text-neutral-900">
          Detalles inmobiliarios
        </h3>
        <p className="text-sm text-neutral-600">
          Estos datos ayudan a presentar mejor la propiedad. Por ahora se usan
          para ordenar la carga; luego podemos guardarlos en una tabla propia.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Lista
          value={inmueble.tipoOperacion}
          onChange={(e) => onCampoInmueble("tipoOperacion", e.target.value)}
          className="rounded-xl border border-neutral-200 bg-white px-4 py-3 text-neutral-900 outline-none focus:border-neutral-900"
        >
          <option value="">Operación</option>
          <option value="Venta">Venta</option>
          <option value="Alquiler">Alquiler</option>
          <option value="Venta o alquiler">Venta o alquiler</option>
        </Lista>

        <Lista
          value={inmueble.tipoPropiedad}
          onChange={(e) => onCampoInmueble("tipoPropiedad", e.target.value)}
          className="rounded-xl border border-neutral-200 bg-white px-4 py-3 text-neutral-900 outline-none focus:border-neutral-900"
        >
          <option value="">Tipo de propiedad</option>
          <option value="Terreno">Terreno</option>
          <option value="Casa">Casa</option>
          <option value="Departamento">Departamento</option>
          <option value="Dúplex">Dúplex</option>
          <option value="Local comercial">Local comercial</option>
          <option value="Oficina">Oficina</option>
          <option value="Quinta">Quinta</option>
          <option value="Tinglado">Tinglado</option>
          <option value="Campo">Campo</option>
        </Lista>

        <input
          value={inmueble.barrio}
          onChange={(e) => onCampoInmueble("barrio", e.target.value)}
          className="rounded-xl border border-neutral-200 bg-white px-4 py-3 text-neutral-900 outline-none focus:border-neutral-900"
          placeholder="Barrio / zona"
        />

        <Lista
          value={inmueble.moneda}
          onChange={(e) => onCampoInmueble("moneda", e.target.value)}
          className="rounded-xl border border-neutral-200 bg-white px-4 py-3 text-neutral-900 outline-none focus:border-neutral-900"
        >
          <option value="PYG">Guaraníes</option>
          <option value="USD">Dólares</option>
        </Lista>

        <input
          value={inmueble.superficieTerreno}
          onChange={(e) => onCampoInmueble("superficieTerreno", e.target.value)}
          className="rounded-xl border border-neutral-200 bg-white px-4 py-3 text-neutral-900 outline-none focus:border-neutral-900"
          placeholder="Superficie terreno m²"
        />

        <input
          value={inmueble.superficieConstruida}
          onChange={(e) =>
            onCampoInmueble("superficieConstruida", e.target.value)
          }
          className="rounded-xl border border-neutral-200 bg-white px-4 py-3 text-neutral-900 outline-none focus:border-neutral-900"
          placeholder="Superficie construida m²"
        />

        <input
          value={inmueble.dormitorios}
          onChange={(e) => onCampoInmueble("dormitorios", e.target.value)}
          className="rounded-xl border border-neutral-200 bg-white px-4 py-3 text-neutral-900 outline-none focus:border-neutral-900"
          placeholder="Dormitorios"
        />

        <input
          value={inmueble.banos}
          onChange={(e) => onCampoInmueble("banos", e.target.value)}
          className="rounded-xl border border-neutral-200 bg-white px-4 py-3 text-neutral-900 outline-none focus:border-neutral-900"
          placeholder="Baños"
        />

        <input
          value={inmueble.cocheras}
          onChange={(e) => onCampoInmueble("cocheras", e.target.value)}
          className="rounded-xl border border-neutral-200 bg-white px-4 py-3 text-neutral-900 outline-none focus:border-neutral-900 md:col-span-2"
          placeholder="Cocheras"
        />
      </div>
    </section>
  );
};

export default PublicacionCamposInmuebles;
