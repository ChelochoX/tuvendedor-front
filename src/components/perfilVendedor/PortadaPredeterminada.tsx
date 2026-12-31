import React from "react";

// Portada clara de marca para vitrinas que todavía no cargaron su banner.
const PortadaPredeterminada: React.FC = () => {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#ffd02b]">
      <div className="absolute -left-16 -top-24 h-72 w-72 rounded-full bg-[#ffdf6b]" />
      <div className="absolute -bottom-40 left-[22%] h-80 w-80 rounded-full bg-[#ffe48a]" />
      <div className="absolute -right-10 -top-28 h-96 w-96 rounded-full bg-[#ffc400]" />
      <div className="absolute right-[18%] top-[38%] h-40 w-40 rounded-full bg-[#fff1b8]" />
    </div>
  );
};

export default PortadaPredeterminada;
