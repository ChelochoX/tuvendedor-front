import React from "react";

import { ADMIN_WHATSAPP } from "../../config/comercialConfig";
import { construirLinkWhatsapp } from "../../utils/whatsapp";

interface PromocionBannersCTAProps {
  titulo?: string;
  detalle?: string;
}

const MENSAJE_WHATSAPP =
  "Hola, quiero información sobre los espacios publicitarios y banners de Tu Vendedor.";

/** Invitación a anunciar. Ocupa el lugar del banner cuando no hay uno vendido. */
const PromocionBannersCTA: React.FC<PromocionBannersCTAProps> = ({
  titulo = "Tu negocio puede estar acá, en la portada",
  detalle = "Espacios de banners disponibles en Tu Vendedor",
}) => (
  <section
    className="tv-publicidad"
    aria-label="Promoción de banners publicitarios"
  >
    <div>
      <small>{detalle}</small>
      <b>{titulo}</b>
    </div>

    <a
      className="tv-btn"
      href={construirLinkWhatsapp(ADMIN_WHATSAPP, MENSAJE_WHATSAPP) || "#"}
      target="_blank"
      rel="noreferrer"
    >
      Consultar espacios
    </a>
  </section>
);

export default PromocionBannersCTA;
