/**
 * Modo oscuro.
 *
 * Recorre todo el CSS (Tailwind y hojas propias) y, junto a cada regla con un
 * color claro, agrega la misma regla con su equivalente oscuro. Esa copia solo
 * vale cuando <html data-tema="oscuro">. El modo claro no cambia, y las clases
 * que se agreguen más adelante quedan cubiertas solas.
 *
 * :where() no suma prioridad, así que las reglas se pisan en el mismo orden
 * que en el modo claro. Para dejar un selector afuera: comentario
 * "oscuro: no" dentro de la regla.
 */
const SELECTOR = ':where(html[data-tema="oscuro"]) ';

const COLOR =
  /#[\da-f]{3,8}\b|rgba?\([^()]*(?:\([^()]*\)[^()]*)*\)|\bwhite\b/gi;

const leer = (texto) => {
  if (/^white$/i.test(texto)) return { r: 255, g: 255, b: 255, a: "" };

  if (texto[0] === "#") {
    let h = texto.slice(1);
    if (h.length < 6) h = [...h].map((c) => c + c).join("");
    const n = (i) => parseInt(h.slice(i, i + 2), 16);

    return {
      r: n(0),
      g: n(2),
      b: n(4),
      a: h.length === 8 ? String(+(n(6) / 255).toFixed(3)) : "",
    };
  }

  const m =
    /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)\s*(?:[,/]\s*(.+?)\s*)?\)$/i.exec(
      texto,
    );

  return m && { r: +m[1], g: +m[2], b: +m[3], a: m[4] || "" };
};

const aHsl = ({ r, g, b }) => {
  const [x, y, z] = [r / 255, g / 255, b / 255];
  const max = Math.max(x, y, z);
  const min = Math.min(x, y, z);
  const l = (max + min) / 2;
  const d = max - min;

  if (!d) return { h: 0, s: 0, l, c: 0 };

  const h =
    max === x ? ((y - z) / d + 6) % 6 : max === y ? (z - x) / d + 2 : (x - y) / d + 4;

  return { h: h * 60, s: d / (1 - Math.abs(2 * l - 1)), l, c: d };
};

const aRgb = (h, s, l) => {
  const f = (n) => {
    const k = (n + h / 30) % 12;

    return Math.round(
      255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))),
    );
  };

  return [f(0), f(8), f(4)];
};

/* Cada función devuelve el color oscuro, o null si el color ya sirve. */
const fondo = ({ h, s, l, c }) => {
  // Botones negros: un gris que se despega del fondo.
  if (c < 0.02 && l > 0.08 && l < 0.2) return [62, 64, 70];
  if (l < 0.84) return null;
  if (c < 0.03) {
    // Blanco es la superficie; los grises claros quedan un poco por debajo o
    // por encima, para que se sigan distinguiendo.
    if (l > 0.995) return [30, 31, 34];
    if (l > 0.965) return [22, 23, 25];
    if (l > 0.93) return [43, 44, 48];
    return [58, 60, 65];
  }
  // Rellenos muy vivos (amarillo de marca) quedan igual.
  if (l < 0.9 && c > 0.25) return null;

  return aRgb(h, Math.min(s, 0.42), 0.15 + (1 - l) * 0.5);
};

const texto = ({ h, s, l, c }) => {
  if (l > 0.62) return null;
  if (c < 0.12) {
    if (l < 0.085) return null; // Negro puro: texto sobre amarillo.
    if (l < 0.2) return [242, 242, 243];
    if (l < 0.36) return [213, 214, 218];
    return [176, 178, 184];
  }

  return aRgb(h, Math.min(s, 0.85), 0.72);
};

const borde = ({ h, s, l, c }) => {
  if (c < 0.05) {
    if (l > 0.94) return [43, 44, 48];
    if (l > 0.86) return [56, 58, 63];
    if (l > 0.7) return [84, 86, 93];
    if (l < 0.3 && l > 0) return [214, 215, 219];
    return null;
  }
  if (l > 0.66 && !(c > 0.6)) return aRgb(h, Math.min(s, 0.45), 0.3);

  return null;
};

const tipoDe = (prop) => {
  if (/^--tw-(gradient|ring-offset)/.test(prop)) return fondo;
  if (/^--tw-ring-color$/.test(prop)) return borde;
  if (/^background/.test(prop)) return fondo;
  if (/^(color|fill|stroke|caret-color|-webkit-text-fill-color)$/.test(prop))
    return texto;
  if (/^(border|outline|column-rule|scrollbar)/.test(prop) && !/radius/.test(prop))
    return borde;

  return null;
};

const convertir = (valor, tipo) =>
  valor.replace(COLOR, (original) => {
    const color = leer(original);
    if (!color) return original;
    // Los velos casi transparentes se dejan como están.
    if (color.a && !/var\(/.test(color.a) && parseFloat(color.a) < 0.35)
      return original;

    const nuevo = tipo(aHsl(color));
    if (!nuevo) return original;

    return color.a
      ? `rgb(${nuevo.join(" ")} / ${color.a})`
      : `rgb(${nuevo.join(" ")})`;
  });

const plugin = () => ({
  postcssPlugin: "tuvendedor-oscuro",
  OnceExit(raiz) {
    raiz.walkRules((regla) => {
      if (/data-tema/.test(regla.selector)) return;
      if (regla.parent.type === "atrule" && /keyframes/.test(regla.parent.name))
        return;
      if (regla.some((n) => n.type === "comment" && /oscuro: no/.test(n.text)))
        return;

      // Un botón que conserva su color vivo conserva también su texto oscuro.
      const vivo = regla.some(
        (n) =>
          n.type === "decl" &&
          /^background(-color)?$/.test(n.prop) &&
          (n.value.match(COLOR) || []).some((valor) => {
            const color = leer(valor);
            if (!color || (parseFloat(color.a) || 1) < 0.35) return false;
            const { l, c } = aHsl(color);
            return l > 0.4 && c > 0.3 && !fondo(aHsl(color));
          }),
      );
      const cambios = [];

      regla.each((nodo) => {
        if (nodo.type !== "decl") return;
        const tipo = tipoDe(nodo.prop);
        if (!tipo || (vivo && tipo === texto)) return;
        const valor = convertir(nodo.value, tipo);
        if (valor !== nodo.value) cambios.push(nodo.clone({ value: valor }));
      });

      if (!cambios.length) return;

      const copia = regla.clone({
        nodes: [],
        selectors: regla.selectors.map((s) =>
          /^(html|:root)\b/.test(s)
            ? s.replace(/^(html|:root)/, '$1:where([data-tema="oscuro"])')
            : SELECTOR + s,
        ),
      });
      copia.append(cambios);
      regla.after(copia);
    });
  },
});
plugin.postcss = true;

module.exports = plugin;
