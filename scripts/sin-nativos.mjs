/**
 * Frena la compilación si alguien vuelve a usar un componente del navegador
 * (lista, calendario, aviso, controles de video). Corre en cada `vite build`.
 * También se puede correr solo: node scripts/sin-nativos.mjs
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = fileURLToPath(new URL("../src", import.meta.url));

const REGLAS = [
  [/<select\b(?!\s+data-lista\b)/g, "usá <Lista> de src/propios"],
  [
    /\btype\s*[=:]\s*\{?["'`](?:date|time|datetime-local|month|week|color|range)["'`]/g,
    "usá <CampoFecha> de src/propios",
  ],
  [/<datalist\b/g, "usá <Lista> de src/propios"],
  [
    /\bwindow\.(?:alert|confirm|prompt)\s*\(|(?<![\w.])(?:alert|confirm|prompt)\s*\(/g,
    "usá confirmar() o avisar() de src/propios/avisos",
  ],
  [/<video\b[^>]*\scontrols\b/g, "usá <ControlesVideo> de src/propios"],
  [/\.showPicker\s*\(/g, "usá los componentes de src/propios"],
  [
    /<input\b(?=[^>]*type="file")(?![^>]*className="hidden")/g,
    "usá <CampoArchivo> de src/propios",
  ],
  [
    /scrollbar-(?:width|color)\s*:(?!\s*none)|\[scrollbar-(?:width|color):|::-webkit-scrollbar\]/g,
    "las barras se definen solo en src/propios/propios.css",
  ],
];

const archivos = (carpeta) =>
  readdirSync(carpeta, { withFileTypes: true }).flatMap((entrada) => {
    const ruta = join(carpeta, entrada.name);
    if (entrada.isDirectory())
      return entrada.name === "propios" ? [] : archivos(ruta);
    return /\.(tsx?|jsx?|css)$/.test(entrada.name) ? [ruta] : [];
  });

export const buscarNativos = () =>
  archivos(RAIZ).flatMap((ruta) => {
    const texto = readFileSync(ruta, "utf8");
    return REGLAS.flatMap(([regla, consejo]) =>
      [...texto.matchAll(regla)].map((hallado) => {
        const linea = texto.slice(0, hallado.index).split("\n").length;
        return `${relative(process.cwd(), ruta)}:${linea}  ${hallado[0].trim()}  (${consejo})`;
      }),
    );
  });

/** Complemento de Vite. */
export const sinNativos = () => ({
  name: "sin-nativos",
  apply: "build",
  buildStart() {
    const hallados = buscarNativos();
    if (hallados.length)
      this.error(`Componentes del navegador:\n${hallados.join("\n")}`);
  },
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const hallados = buscarNativos();
  console.log(
    hallados.length ? hallados.join("\n") : "Sin componentes del navegador.",
  );
  process.exitCode = hallados.length ? 1 : 0;
}
