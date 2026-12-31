import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { ArrowUp } from "lucide-react";

/* Barras fijas que la flecha no debe tapar. */
const BARRAS = ".tv-tab, .tv-ficha-fija, [data-barra-fija]";
const SEPARACION = 16;

const alturaDeBarras = () =>
  Math.max(
    0,
    ...[...document.querySelectorAll(BARRAS)].map((barra) => {
      const { top, height } = barra.getBoundingClientRect();

      return height && top < window.innerHeight ? window.innerHeight - top : 0;
    }),
  );

/** Lo que se desplaza: la página o, en algunas pantallas, su panel central. */
const esPanelPrincipal = (e: Element) =>
  e.clientHeight > window.innerHeight * 0.6 &&
  e.clientWidth > window.innerWidth * 0.6 &&
  !e.closest('[role="dialog"], [aria-modal="true"], .fixed, .tv-menu, .tvp-capa');

/** Flecha que aparece al bajar y lleva al inicio de la página. */
const VolverArriba = () => {
  const { pathname, search } = useLocation();
  const [visible, setVisible] = useState(false);
  const [abajo, setAbajo] = useState(SEPARACION);
  const origen = useRef<Element | null>(null);

  useEffect(() => {
    let cuadro = 0;

    const revisar = (evento: Event) => {
      const destino = evento.target;
      const elemento =
        destino === document || destino === window || !(destino instanceof Element)
          ? document.documentElement
          : destino;

      if (
        elemento !== document.documentElement &&
        !esPanelPrincipal(elemento)
      ) {
        return;
      }

      cancelAnimationFrame(cuadro);
      cuadro = requestAnimationFrame(() => {
        origen.current = elemento;
        setVisible(elemento.scrollTop > window.innerHeight * 0.8);
        setAbajo(SEPARACION + alturaDeBarras());
      });
    };

    document.addEventListener("scroll", revisar, { capture: true, passive: true });
    window.addEventListener("resize", revisar);

    return () => {
      cancelAnimationFrame(cuadro);
      document.removeEventListener("scroll", revisar, { capture: true });
      window.removeEventListener("resize", revisar);
    };
  }, []);

  useEffect(() => setVisible(false), [pathname, search]);

  const subir = () => {
    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    (origen.current ?? document.documentElement).scrollTo({
      top: 0,
      behavior: quieto ? "auto" : "smooth",
    });
  };

  return (
    <button
      type="button"
      className="tvp-subir"
      data-visible={visible || undefined}
      style={{ bottom: `calc(${abajo}px + ${abajo > SEPARACION ? "0px" : "env(safe-area-inset-bottom, 0px)"})` }}
      onClick={subir}
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible}
      aria-label="Volver arriba"
    >
      <ArrowUp size={22} strokeWidth={2.4} aria-hidden="true" />
    </button>
  );
};

export default VolverArriba;
