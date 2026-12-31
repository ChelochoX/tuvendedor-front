import React from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Globe2,
  Link2,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Store,
  Zap,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { ADMIN_WHATSAPP } from "../../config/comercialConfig";
import { abrirWhatsapp } from "../../utils/whatsapp";
import { intentarRegistrarSolicitudPremium } from "../../api/serviciosPremiumService";
import { TIPOS_SERVICIO_PREMIUM } from "../../types/servicioPremium.types";
import BotonTema from "../../components/tema/BotonTema";

interface VitrinaPremiumLandingProps {
  idVendedor?: number;
  nombreNegocio?: string;
  requiereRegularizacion?: boolean;
}

const VitrinaPremiumLanding: React.FC<VitrinaPremiumLandingProps> = ({
  idVendedor,
  nombreNegocio,
  requiereRegularizacion = false,
}) => {
  const navigate = useNavigate();

  const solicitarActivacion = async () => {
    /*
     * Si nunca tuvo vitrina Premium,
     * registramos una nueva solicitud.
     *
     * Si ya tenía una vitrina pero está
     * inactiva/suspendida, NO generamos
     * otra solicitud duplicada.
     */
    if (!requiereRegularizacion) {
      await intentarRegistrarSolicitudPremium({
        tipoServicio: TIPOS_SERVICIO_PREMIUM.VITRINA_PROFESIONAL,

        observacion:
          "Solicitud enviada desde la pantalla comercial de vitrina profesional.",
      });
    }

    const mensaje = requiereRegularizacion
      ? `Hola 👋 Quiero regularizar y reactivar la vitrina pública profesional de mi negocio en Tu Vendedor.

      Negocio: ${nombreNegocio || "Sin especificar"}
      Código de vendedor: ${idVendedor || "Sin especificar"}

      Quisiera poner el servicio al día y volver a habilitar mi página.`
      : `Hola 👋 Quiero activar la vitrina pública profesional de mi negocio en Tu Vendedor.

      Negocio: ${nombreNegocio || "Sin especificar"}
      Código de vendedor: ${idVendedor || "Sin especificar"}

      Quisiera conocer el precio y las formas de pago.`;

    abrirWhatsapp(ADMIN_WHATSAPP, mensaje);
  };

  const beneficios = [
    {
      icon: Globe2,
      titulo: "Página pública",
      texto: "Tu negocio con enlace propio para compartir.",
    },
    {
      icon: Store,
      titulo: "Catálogo comercial",
      texto: "Mostrá tus productos en una vitrina ordenada.",
    },
    {
      icon: MessageCircle,
      titulo: "WhatsApp directo",
      texto: "Los clientes pueden consultarte al instante.",
    },
    {
      icon: Link2,
      titulo: "Link personalizado",
      texto: "Ideal para redes sociales, estados y campañas.",
    },
    {
      icon: Sparkles,
      titulo: "Imagen profesional",
      texto: "Portada, logo, datos comerciales y presencia de marca.",
    },
    {
      icon: ShieldCheck,
      titulo: "Más confianza",
      texto: "Tu perfil se ve más serio y fácil de contactar.",
    },
  ];

  return (
    <div className="min-h-screen bg-[#f7f7f7] px-3 py-4 text-neutral-900 sm:px-6 sm:py-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-[#fafafa] px-4 py-2 text-xs font-black text-neutral-900 transition hover:border-neutral-400 hover:bg-yellow-400 hover:text-black sm:text-sm"
        >
          <ArrowLeft size={16} />
          Volver al marketplace
        </button>
        <BotonTema />
        </div>

        <section className="overflow-hidden rounded-[26px] border border-[#ecd58a] bg-white shadow-sm">
          <div className="relative overflow-hidden">
            <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#fff6d6] blur-3xl" />
            <div className="absolute -bottom-28 -left-24 h-72 w-72 rounded-full bg-emerald-50 blur-3xl" />

            <div className="relative z-10 grid gap-6 px-4 py-6 sm:px-8 sm:py-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-[#ecd58a] bg-[#fff6d6] px-3 py-1.5 text-[11px] font-black uppercase tracking-wide text-[#7a5a00]">
                  <Zap size={14} />
                  Servicio Premium
                </div>

                <h1 className="mt-4 max-w-2xl text-[28px] font-black leading-[1.05] tracking-[-0.05em] text-neutral-900 sm:text-5xl">
                  {requiereRegularizacion
                    ? "Tu vitrina profesional está "
                    : "Convertí tu negocio en una "}

                  <span className="text-[#7a5a00]">
                    {requiereRegularizacion
                      ? "temporalmente inactiva"
                      : "vitrina profesional"}
                  </span>
                </h1>

                <p className="mt-4 max-w-xl text-sm leading-6 text-neutral-700 sm:text-base sm:leading-7">
                  {requiereRegularizacion
                    ? "Tu catálogo y configuración siguen guardados. Regularizá el servicio para volver a publicar tu página sin perder nada."
                    : "Mostrá todos tus productos en un solo lugar, compartí tu propio enlace y recibí consultas directamente por WhatsApp."}
                </p>

                <div className="mt-5 rounded-3xl border border-[#ecd58a] bg-[#fff6d6] p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-yellow-400 text-black">
                      <Sparkles size={21} />
                    </div>

                    <div>
                      <h2 className="text-sm font-black text-neutral-900 sm:text-base">
                        Activación posterior al pago
                      </h2>

                      <p className="mt-1 text-xs leading-5 text-neutral-700 sm:text-sm">
                        Solicitá el servicio por WhatsApp. Te enviaremos los
                        planes disponibles, formas de pago y pasos para activar
                        tu vitrina.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {beneficios.map((beneficio) => {
                    const Icon = beneficio.icon;

                    return (
                      <div
                        key={beneficio.titulo}
                        className="rounded-2xl border border-neutral-200 bg-[#fafafa] p-3.5"
                      >
                        <div className="flex items-start gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#ecd58a] bg-[#fff6d6] text-[#7a5a00]">
                            <Icon size={18} />
                          </div>

                          <div>
                            <h3 className="text-sm font-black text-neutral-900">
                              {beneficio.titulo}
                            </h3>

                            <p className="mt-1 text-xs leading-5 text-neutral-600">
                              {beneficio.texto}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={solicitarActivacion}
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#166a3c] px-5 py-3.5 text-sm font-black text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#0f5530] sm:w-auto sm:px-7 sm:text-base"
                >
                  <MessageCircle size={20} />
                  {requiereRegularizacion
                    ? "Regularizar por WhatsApp"
                    : "Consultar por WhatsApp"}
                </button>

                <p className="mt-3 text-center text-xs text-neutral-600 sm:text-left">
                  Sin compromiso. Te pasamos precio, duración y forma de
                  activación.
                </p>
              </div>

              <div className="rounded-[26px] border border-neutral-200 bg-white p-3 shadow-sm sm:p-5">
                <div className="overflow-hidden rounded-[22px] border border-[#ecd58a] bg-white">
                  <div className="relative h-36 bg-gradient-to-r from-white via-white to-white sm:h-44">
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(250,204,21,0.18),transparent_36%)]" />

                    <div className="absolute left-4 top-4 rounded-full border border-[#ecd58a] bg-[#fff3c4] px-3 py-1 text-[10px] font-black uppercase tracking-wide text-[#7a5a00]">
                      Vista previa
                    </div>
                  </div>

                  <div className="p-4">
                    <div className="-mt-12 flex h-20 w-20 items-center justify-center rounded-3xl border-2 border-neutral-300 bg-white text-lg font-black text-neutral-900 shadow-sm">
                      {nombreNegocio
                        ? nombreNegocio
                            .trim()
                            .split(/\s+/)
                            .slice(0, 2)
                            .map((parte) => parte[0])
                            .join("")
                            .toUpperCase()
                        : "TV"}
                    </div>

                    <h2 className="mt-4 text-xl font-black text-neutral-900">
                      {nombreNegocio || "Tu negocio"}
                    </h2>

                    <p className="mt-1 text-sm text-neutral-600">
                      Catálogo profesional dentro de Tu Vendedor
                    </p>

                    <div className="mt-4 grid grid-cols-3 gap-2">
                      {[1, 2, 3].map((item) => (
                        <div
                          key={item}
                          className="overflow-hidden rounded-2xl border border-neutral-200 bg-[#fafafa]"
                        >
                          <div className="h-16 bg-gradient-to-br from-white to-white" />
                          <div className="space-y-1.5 p-2">
                            <div className="h-2 rounded-full bg-neutral-100" />
                            <div className="h-2 w-2/3 rounded-full bg-[#fff6d6]" />
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <div className="rounded-2xl border border-neutral-200 bg-[#fafafa] p-3">
                        <div className="flex items-center gap-2 text-xs font-bold text-neutral-700">
                          <CheckCircle2 size={15} className="text-[#7a5a00]" />
                          Productos
                        </div>
                        <p className="mt-1 text-lg font-black text-neutral-900">
                          24+
                        </p>
                      </div>

                      <div className="rounded-2xl border border-neutral-200 bg-[#fafafa] p-3">
                        <div className="flex items-center gap-2 text-xs font-bold text-neutral-700">
                          <MessageCircle size={15} className="text-emerald-700" />
                          Consultas
                        </div>
                        <p className="mt-1 break-words text-[clamp(14px,4.4vw,18px)] font-black text-neutral-900">
                          WhatsApp
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 rounded-full bg-[#166a3c] px-4 py-3 text-center text-sm font-black text-white shadow-sm">
                      Contactar por WhatsApp
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default VitrinaPremiumLanding;
