import React from "react";

/* Mismas palabras que se resaltan en las tarjetas de gestión. */
const PALABRAS_PROMO = [
  "promo",
  "promoción",
  "descuento",
  "rebaja",
  "oferta",
  "black friday",
  "black",
  "viernes negro",
  "navidad",
  "sale",
  "hot sale",
  "2x1",
  "3x2"
];

const PATRON = new RegExp(
  `(${[...PALABRAS_PROMO].sort((a, b) => b.length - a.length).join("|")})`,
  "gi",
);

/** Título completo de la publicación, con las palabras de promo resaltadas. */
const TituloPublicacion: React.FC<{ texto?: string }> = ({ texto = "" }) => (
  <>
    {texto
      .split(PATRON)
      .map((parte, i) =>
        i % 2 === 1 ? <mark key={i}>{parte}</mark> : parte,
      )}
  </>
);

export default TituloPublicacion;
