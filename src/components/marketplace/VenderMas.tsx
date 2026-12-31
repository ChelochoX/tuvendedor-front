import React from "react";

import { useUsuario } from "../../context/UsuarioContext";

interface Props {
  onAnunciar: () => void;
}

/**
 * Servicios pagos ya existentes. Quien puede publicar va a "Mis publicaciones",
 * donde están los botones para destacar; el resto inicia sesión.
 */
const VenderMas: React.FC<Props> = ({ onAnunciar }) => {
  const { puedePublicar, usuario } = useUsuario();

  const irADestacar = () => {
    if (puedePublicar) {
      window.dispatchEvent(new Event("ver-mis-publicaciones"));
      window.scrollTo({ top: 0 });
    } else if (usuario) {
      onAnunciar();
    } else {
      window.dispatchEvent(new Event("abrir-login"));
    }
  };

  const planes = [
    {
      titulo: "Publicación destacada",
      detalle: "Primeros lugares del listado",
      precio: "Desde Gs. 10.000",
      accion: irADestacar,
    },
    {
      titulo: "Publicación especial",
      detalle: "Entrás al carrusel de temporada",
      precio: "Desde Gs. 20.000",
      accion: irADestacar,
    },
    {
      titulo: "Banner en la portada",
      detalle: "Para tu negocio",
      precio: "A consultar",
      accion: onAnunciar,
    },
  ];

  return (
    <section className="tv-ancho tv-sec">
      <div className="tv-vender">
        <div>
          <h2>Vendé más rápido en TuVendedor</h2>
          <p>
            Publicá con fotos y recibí las consultas en tu WhatsApp. Si querés
            más visibilidad, destacá tu publicación.
          </p>
        </div>

        <div className="tv-vender-planes">
          {planes.map((plan) => (
            <button key={plan.titulo} type="button" onClick={plan.accion}>
              <div>
                <b>{plan.titulo}</b>
                <span>{plan.detalle}</span>
              </div>
              <strong>{plan.precio}</strong>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};

export default VenderMas;
