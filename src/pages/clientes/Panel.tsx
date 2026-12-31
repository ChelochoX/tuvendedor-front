// src/pages/clientes/Panel.tsx

import React from "react";
import { useLocation, useNavigate } from "react-router-dom";

import AssignmentTurnedInIcon from "@mui/icons-material/AssignmentTurnedIn";
import GroupsIcon from "@mui/icons-material/Groups";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import StoreIcon from "@mui/icons-material/Store";
import LocalOfferIcon from "@mui/icons-material/LocalOffer";
import CategoryIcon from "@mui/icons-material/Category";
import PercentIcon from "@mui/icons-material/Percent";
import AutoModeIcon from "@mui/icons-material/AutoMode";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import PsychologyIcon from "@mui/icons-material/Psychology";
import TravelExploreIcon from "@mui/icons-material/TravelExplore";
import { useUsuario } from "../../context/UsuarioContext";
import BotonTema from "../../components/tema/BotonTema";

const Panel: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { esAdmin } = useUsuario();

  const itemClass = (ruta: string) =>
    `flex items-center gap-3 px-4 py-2.5 rounded-xl text-left text-sm transition-colors ${
      location.pathname === ruta
        ? "bg-yellow-400 text-black font-semibold"
        : "text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900"
    }`;

  return (
    <div className="flex flex-col justify-between h-full relative">
      <div className="tv-panel-lista flex flex-col gap-1 overflow-y-auto pb-20 md:pb-0">
        <h2 className="text-neutral-900 font-bold text-lg px-4 mb-3">
          Gestión de clientes
        </h2>

        <button
          onClick={() => navigate("/clientes/dashboard")}
          className={itemClass("/clientes/dashboard")}
        >
          <AssignmentTurnedInIcon fontSize="small" />
          Solicitudes de venta
        </button>

        <button
          onClick={() => navigate("/clientes/cargar")}
          className={itemClass("/clientes/cargar")}
        >
          <GroupsIcon fontSize="small" />
          Interesados / seguimiento
        </button>

        {esAdmin && (
          <button
            onClick={() => navigate("/clientes/investigaciones")}
            className={itemClass("/clientes/investigaciones")}
          >
            <TravelExploreIcon fontSize="small" />
            Investigaciones de Drive
          </button>
        )}

        <button
          onClick={() => navigate("/clientes/seguimientos-automaticos")}
          className={itemClass("/clientes/seguimientos-automaticos")}
        >
          <AutoModeIcon fontSize="small" />
          Seguimientos automáticos
        </button>

        <button
          onClick={() => navigate("/clientes/canales-whatsapp")}
          className={itemClass("/clientes/canales-whatsapp")}
        >
          <WhatsAppIcon fontSize="small" />
          Canales de WhatsApp
        </button>

        <button
          onClick={() => navigate("/clientes/prompts-panambi")}
          className={itemClass("/clientes/prompts-panambi")}
        >
          <PsychologyIcon fontSize="small" />
          Prompts de Panambí
        </button>

        <h2 className="text-neutral-900 font-bold text-lg px-4 mt-6 mb-3">
          Gestión Producto
        </h2>

        <button
          onClick={() => navigate("/clientes/marcas")}
          className={itemClass("/clientes/marcas")}
        >
          <StoreIcon fontSize="small" />
          Marcas
        </button>

        <button
          onClick={() => navigate("/clientes/modelos")}
          className={itemClass("/clientes/modelos")}
        >
          <CategoryIcon fontSize="small" />
          Modelos
        </button>

        <button
          onClick={() => navigate("/clientes/precios")}
          className={itemClass("/clientes/precios")}
        >
          <LocalOfferIcon fontSize="small" />
          Precios
        </button>

        <button
          onClick={() => navigate("/clientes/descuentos-contado")}
          className={itemClass("/clientes/descuentos-contado")}
        >
          <PercentIcon fontSize="small" />
          Descuentos contado
        </button>

        <BotonTema className={itemClass("")} conTexto tamano={20} />
      </div>

      <div className="hidden md:block mt-4">
        <button
          onClick={() => navigate("/")}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-full font-semibold text-[#7a5a00] border border-neutral-300 hover:bg-yellow-400 hover:text-black transition-all duration-300"
        >
          <ArrowBackIcon fontSize="small" />
          Volver al Marketplace
        </button>
      </div>

      <div data-barra-fija className="md:hidden fixed bottom-4 left-4 right-4 flex justify-center z-30">
        <button
          onClick={() => navigate("/")}
          className="flex items-center justify-center gap-2 w-full bg-yellow-400 text-black font-semibold py-2 rounded-full shadow-md hover:bg-yellow-400 transition-all duration-200"
        >
          <ArrowBackIcon fontSize="small" />
          Volver al Marketplace
        </button>
      </div>
    </div>
  );
};

export default Panel;
