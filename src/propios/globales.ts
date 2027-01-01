/**
 * Cosas del navegador que aparecen solas y acá se reemplazan para todo el
 * sitio: el cartelito de ayuda (title), los mensajes de "completá este campo",
 * las sugerencias de escritura y las listas dentro de los avisos.
 */
import "./propios.css";
import { crear } from "./capa";
import { abrirLista } from "./lista";

/* ---------- Globos: ayudas y mensajes de validación ---------- */

const mostrarGlobo = (ancla: Element, texto: string, clase = "") => {
  const globo = crear("div", `tvp-globo ${clase}`, texto);
  globo.setAttribute("role", clase ? "alert" : "tooltip");
  document.body.append(globo);
  if (typeof globo.showPopover === "function") {
    globo.setAttribute("popover", "manual");
    globo.showPopover();
  }
  const campo = ancla.getBoundingClientRect();
  const caja = globo.getBoundingClientRect();
  const arriba = campo.top - caja.height - 8;
  const abajo = campo.bottom + 8;
  const entraAbajo = abajo + caja.height < window.innerHeight - 8;
  const centro = clase
    ? campo.left
    : campo.left + campo.width / 2 - caja.width / 2;
  globo.style.top = `${(clase ? entraAbajo : arriba < 8) ? abajo : arriba}px`;
  globo.style.left = `${Math.max(
    8,
    Math.min(centro, window.innerWidth - caja.width - 8),
  )}px`;
  return globo;
};

let ayuda: HTMLElement | null = null;
let ayudaDe: Element | null = null;
let espera = 0;

const ocultarAyuda = () => {
  window.clearTimeout(espera);
  ayuda?.remove();
  ayuda = null;
  ayudaDe = null;
};

const prepararAyuda = (elemento: Element | null, demora: number) => {
  const dueno = elemento?.closest?.("[data-ayuda]") || null;
  if (dueno === ayudaDe) return;
  ocultarAyuda();
  const texto = dueno?.getAttribute("data-ayuda");
  // Si el texto ya se lee ahí mismo (una tarjeta, por ejemplo), no se repite.
  if (!dueno || !texto || dueno.textContent?.includes(texto)) return;
  ayudaDe = dueno;
  espera = window.setTimeout(() => {
    if (dueno.isConnected) ayuda = mostrarGlobo(dueno, texto);
  }, demora);
};

document.addEventListener("pointerover", (evento) => {
  if (evento.pointerType === "mouse")
    prepararAyuda(evento.target as Element, 350);
});
document.addEventListener("focusin", (evento) => {
  const elemento = evento.target as Element;
  if (elemento.matches(":focus-visible")) prepararAyuda(elemento, 0);
});
document.addEventListener("focusout", ocultarAyuda);
document.addEventListener("pointerdown", ocultarAyuda, true);
document.addEventListener("keydown", ocultarAyuda, true);
document.addEventListener("scroll", ocultarAyuda, true);

/** Pasa el `title` a nuestro globo, sin perder el nombre accesible. */
const tomarTitulo = (elemento: Element) => {
  if (elemento.tagName === "IFRAME") return;
  const texto = elemento.getAttribute("title");
  if (texto === null) return;
  elemento.removeAttribute("title");
  elemento.setAttribute("data-ayuda", texto);
  if (
    texto &&
    !elemento.textContent?.trim() &&
    (!elemento.hasAttribute("aria-label") ||
      elemento.hasAttribute("data-ayuda-nombre"))
  ) {
    elemento.setAttribute("aria-label", texto);
    elemento.setAttribute("data-ayuda-nombre", "");
  }
};

/* ---------- Validación ---------- */

const mensajeDe = (campo: HTMLInputElement) => {
  const v = campo.validity;
  if (v.customError) return campo.validationMessage;
  if (v.valueMissing) return "Completá este campo.";
  if (v.typeMismatch)
    return campo.type === "email"
      ? "Escribí un correo válido, por ejemplo nombre@correo.com."
      : "Escribí una dirección válida.";
  if (v.badInput) return "Escribí solo números.";
  if (v.rangeUnderflow) return `El valor mínimo es ${campo.min}.`;
  if (v.rangeOverflow) return `El valor máximo es ${campo.max}.`;
  if (v.stepMismatch) return "Ese valor no es válido. Probá con otro número.";
  if (v.tooShort) return `Escribí al menos ${campo.minLength} caracteres.`;
  if (v.tooLong) return `Escribí hasta ${campo.maxLength} caracteres.`;
  return "Revisá este dato.";
};

let errorVisible = false;

document.addEventListener(
  "invalid",
  (evento) => {
    // El formulario sigue frenado igual que antes; solo cambia el mensaje.
    evento.preventDefault();
    if (errorVisible) return;
    errorVisible = true;
    const campo = evento.target as HTMLInputElement;
    // Sin animación: el mensaje se cierra al desplazar la página.
    campo.scrollIntoView({ block: "center", behavior: "instant" });
    campo.focus({ preventScroll: true });
    ocultarAyuda();

    const globo = mostrarGlobo(campo, mensajeDe(campo), "tvp-globo-error");
    const quitar = () => {
      window.clearTimeout(reloj);
      globo.remove();
      errorVisible = false;
      campo.removeEventListener("input", quitar);
      campo.removeEventListener("blur", quitar);
      document.removeEventListener("scroll", quitar, true);
    };
    const reloj = window.setTimeout(quitar, 6000);
    window.setTimeout(() => {
      if (!globo.isConnected) return;
      campo.addEventListener("input", quitar);
      campo.addEventListener("blur", quitar);
      document.addEventListener("scroll", quitar, true);
    }, 100);
  },
  true,
);

/* ---------- Sugerencias de escritura del navegador ---------- */

const quitarSugerencias = (campo: HTMLInputElement) => {
  // En el ingreso se mantienen: ahí sirven para completar la clave guardada.
  if (
    campo.hasAttribute("autocomplete") ||
    campo.type === "password" ||
    campo.form?.querySelector('[type="password"]')
  )
    return;
  campo.setAttribute("autocomplete", "off");
};

/* ---------- Listas dentro de los avisos ---------- */

const reemplazarLista = (select: HTMLSelectElement) => {
  if (select.dataset.lista === "lista") return;
  select.dataset.lista = "lista";

  const boton = crear("button", `tvp-campo ${select.className}`);
  boton.style.cssText = select.style.cssText;
  boton.setAttribute("role", "combobox");
  boton.setAttribute("aria-haspopup", "listbox");
  boton.setAttribute("aria-expanded", "false");
  boton.innerHTML =
    '<span class="tvp-valor"></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

  const pintar = () => {
    boton.firstElementChild!.textContent =
      select.selectedOptions[0]?.textContent?.replace(/\s+/g, " ").trim() || "";
    boton.disabled = select.disabled;
  };
  const abrir = () =>
    abrirLista({
      ancla: boton,
      valor: select.value,
      opciones: [...select.options].map((opcion) => ({
        valor: opcion.value,
        texto: opcion.textContent?.replace(/\s+/g, " ").trim() || "",
        inactiva: opcion.disabled,
      })),
      alElegir: (valor) => {
        select.value = valor;
        select.dispatchEvent(new Event("input", { bubbles: true }));
        select.dispatchEvent(new Event("change", { bubbles: true }));
      },
    });

  boton.addEventListener("click", abrir);
  boton.addEventListener("keydown", (evento) => {
    if (evento.key !== "ArrowDown" && evento.key !== "ArrowUp") return;
    evento.preventDefault();
    abrir();
  });
  select.addEventListener("change", pintar);
  select.after(boton);
  pintar();
};

/* ---------- Vigilancia de lo que se va agregando a la página ---------- */

const revisar = (elemento: Element) => {
  const cada = (selector: string, accion: (e: any) => void) => {
    if (elemento.matches(selector)) accion(elemento);
    elemento.querySelectorAll(selector).forEach(accion);
  };
  cada("[title]", tomarTitulo);
  cada("input", quitarSugerencias);
  cada("select[data-lista]", reemplazarLista);
};

new MutationObserver((cambios) => {
  cambios.forEach((cambio) => {
    if (cambio.type === "attributes") tomarTitulo(cambio.target as Element);
    else
      cambio.addedNodes.forEach((nodo) => {
        if (nodo instanceof Element) revisar(nodo);
      });
  });
  if (ayudaDe && !ayudaDe.isConnected) ocultarAyuda();
}).observe(document.documentElement, {
  subtree: true,
  childList: true,
  attributes: true,
  attributeFilter: ["title"],
});

revisar(document.documentElement);
