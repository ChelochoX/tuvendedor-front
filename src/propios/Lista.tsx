import React from "react";

import { abrirLista, OpcionLista } from "./lista";

type Props = Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  "onChange" | "value" | "type"
> & {
  value: string | number;
  onChange: (evento: React.ChangeEvent<HTMLSelectElement>) => void;
  /** Las mismas <option> de siempre. `data-icono` agrega un dibujo adelante. */
  children: React.ReactNode;
};

const aTexto = (nodo: React.ReactNode): string =>
  Array.isArray(nodo)
    ? nodo.map(aTexto).join("")
    : typeof nodo === "string" || typeof nodo === "number"
      ? String(nodo)
      : "";

const leerOpciones = (hijos: React.ReactNode): OpcionLista[] =>
  React.Children.toArray(hijos).flatMap((hijo) => {
    if (!React.isValidElement<any>(hijo)) return [];
    if (hijo.type !== "option") return leerOpciones(hijo.props.children);
    const texto = aTexto(hijo.props.children).replace(/\s+/g, " ").trim();

    return {
      valor: String(hijo.props.value ?? texto),
      texto,
      icono: hijo.props["data-icono"],
      inactiva: Boolean(hijo.props.disabled),
    };
  });

/**
 * Lista desplegable con nuestro diseño. Se usa igual que la del navegador:
 * recibe las mismas opciones y avisa con el mismo `event.target.value`.
 */
const Lista: React.FC<Props> = ({
  value,
  onChange,
  children,
  className = "",
  name,
  ...resto
}) => {
  const opciones = leerOpciones(children);
  const valor = String(value ?? "");
  const actual =
    opciones.find((opcion) => opcion.valor === valor) ||
    opciones.find((opcion) => !opcion.inactiva);

  const abrir = (ancla: HTMLButtonElement) =>
    abrirLista({
      ancla,
      opciones,
      valor,
      alElegir: (nuevo) =>
        onChange({
          target: { value: nuevo, name: name || "" },
          currentTarget: { value: nuevo, name: name || "" },
        } as React.ChangeEvent<HTMLSelectElement>),
    });

  return (
    <button
      {...resto}
      type="button"
      role="combobox"
      aria-haspopup="listbox"
      aria-expanded="false"
      data-valor={valor}
      className={`tvp-campo ${className}`}
      onClick={(evento) => abrir(evento.currentTarget)}
      onKeyDown={(evento) => {
        if (evento.key !== "ArrowDown" && evento.key !== "ArrowUp") return;
        evento.preventDefault();
        abrir(evento.currentTarget);
      }}
    >
      <span className={`tvp-valor${actual?.valor === "" ? " tvp-pista" : ""}`}>
        {actual?.texto || "\u00a0"}
      </span>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 9l6 6 6-6" />
      </svg>
    </button>
  );
};

export default Lista;
