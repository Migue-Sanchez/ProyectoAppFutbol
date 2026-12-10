import { generarEscudoSvgDataUrl } from "../services/clubMediaApi";

interface InfoPais {
  codigo: string;
  renderBandera: () => React.ReactNode;
}

function normalizarClavePais(pais?: string): string {
  return (pais ?? "")
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, "_");
}

const BANDERAS_SVG: Record<string, InfoPais> = {
  espana: {
    codigo: "ESP",
    renderBandera: () => (
      <svg
        viewBox="0 0 24 16"
        className="w-5 h-3.5 rounded-[2px] border border-black/15 shrink-0"
        aria-hidden="true"
      >
        <rect width="24" height="4" y="0" fill="#AA151B" />
        <rect width="24" height="8" y="4" fill="#F1BF00" />
        <rect width="24" height="4" y="12" fill="#AA151B" />
      </svg>
    ),
  },
  spain: {
    codigo: "ESP",
    renderBandera: () => (
      <svg
        viewBox="0 0 24 16"
        className="w-5 h-3.5 rounded-[2px] border border-black/15 shrink-0"
        aria-hidden="true"
      >
        <rect width="24" height="4" y="0" fill="#AA151B" />
        <rect width="24" height="8" y="4" fill="#F1BF00" />
        <rect width="24" height="4" y="12" fill="#AA151B" />
      </svg>
    ),
  },
  inglaterra: {
    codigo: "ENG",
    renderBandera: () => (
      <svg
        viewBox="0 0 24 16"
        className="w-5 h-3.5 rounded-[2px] border border-black/15 shrink-0"
        aria-hidden="true"
      >
        <rect width="24" height="16" fill="#FFFFFF" />
        <rect x="10" y="0" width="4" height="16" fill="#CE1124" />
        <rect x="0" y="6" width="24" height="4" fill="#CE1124" />
      </svg>
    ),
  },
  england: {
    codigo: "ENG",
    renderBandera: () => (
      <svg
        viewBox="0 0 24 16"
        className="w-5 h-3.5 rounded-[2px] border border-black/15 shrink-0"
        aria-hidden="true"
      >
        <rect width="24" height="16" fill="#FFFFFF" />
        <rect x="10" y="0" width="4" height="16" fill="#CE1124" />
        <rect x="0" y="6" width="24" height="4" fill="#CE1124" />
      </svg>
    ),
  },
  italia: {
    codigo: "ITA",
    renderBandera: () => (
      <svg
        viewBox="0 0 24 16"
        className="w-5 h-3.5 rounded-[2px] border border-black/15 shrink-0"
        aria-hidden="true"
      >
        <rect width="8" height="16" x="0" fill="#009246" />
        <rect width="8" height="16" x="8" fill="#FFFFFF" />
        <rect width="8" height="16" x="16" fill="#CE2B37" />
      </svg>
    ),
  },
  italy: {
    codigo: "ITA",
    renderBandera: () => (
      <svg
        viewBox="0 0 24 16"
        className="w-5 h-3.5 rounded-[2px] border border-black/15 shrink-0"
        aria-hidden="true"
      >
        <rect width="8" height="16" x="0" fill="#009246" />
        <rect width="8" height="16" x="8" fill="#FFFFFF" />
        <rect width="8" height="16" x="16" fill="#CE2B37" />
      </svg>
    ),
  },
  alemania: {
    codigo: "GER",
    renderBandera: () => (
      <svg
        viewBox="0 0 24 16"
        className="w-5 h-3.5 rounded-[2px] border border-black/15 shrink-0"
        aria-hidden="true"
      >
        <rect width="24" height="5.34" y="0" fill="#000000" />
        <rect width="24" height="5.33" y="5.33" fill="#DD0000" />
        <rect width="24" height="5.34" y="10.66" fill="#FFCE00" />
      </svg>
    ),
  },
  germany: {
    codigo: "GER",
    renderBandera: () => (
      <svg
        viewBox="0 0 24 16"
        className="w-5 h-3.5 rounded-[2px] border border-black/15 shrink-0"
        aria-hidden="true"
      >
        <rect width="24" height="5.34" y="0" fill="#000000" />
        <rect width="24" height="5.33" y="5.33" fill="#DD0000" />
        <rect width="24" height="5.34" y="10.66" fill="#FFCE00" />
      </svg>
    ),
  },
  francia: {
    codigo: "FRA",
    renderBandera: () => (
      <svg
        viewBox="0 0 24 16"
        className="w-5 h-3.5 rounded-[2px] border border-black/15 shrink-0"
        aria-hidden="true"
      >
        <rect width="8" height="16" x="0" fill="#002395" />
        <rect width="8" height="16" x="8" fill="#FFFFFF" />
        <rect width="8" height="16" x="16" fill="#ED2939" />
      </svg>
    ),
  },
  france: {
    codigo: "FRA",
    renderBandera: () => (
      <svg
        viewBox="0 0 24 16"
        className="w-5 h-3.5 rounded-[2px] border border-black/15 shrink-0"
        aria-hidden="true"
      >
        <rect width="8" height="16" x="0" fill="#002395" />
        <rect width="8" height="16" x="8" fill="#FFFFFF" />
        <rect width="8" height="16" x="16" fill="#ED2939" />
      </svg>
    ),
  },
  portugal: {
    codigo: "POR",
    renderBandera: () => (
      <svg
        viewBox="0 0 24 16"
        className="w-5 h-3.5 rounded-[2px] border border-black/15 shrink-0"
        aria-hidden="true"
      >
        <rect width="9" height="16" x="0" fill="#006600" />
        <rect width="15" height="16" x="9" fill="#FF0000" />
        <circle cx="9" cy="8" r="3.2" fill="#FFCC00" />
      </svg>
    ),
  },
  paises_bajos: {
    codigo: "NED",
    renderBandera: () => (
      <svg
        viewBox="0 0 24 16"
        className="w-5 h-3.5 rounded-[2px] border border-black/15 shrink-0"
        aria-hidden="true"
      >
        <rect width="24" height="5.34" y="0" fill="#AE1C28" />
        <rect width="24" height="5.33" y="5.33" fill="#FFFFFF" />
        <rect width="24" height="5.34" y="10.66" fill="#21468B" />
      </svg>
    ),
  },
  holanda: {
    codigo: "NED",
    renderBandera: () => (
      <svg
        viewBox="0 0 24 16"
        className="w-5 h-3.5 rounded-[2px] border border-black/15 shrink-0"
        aria-hidden="true"
      >
        <rect width="24" height="5.34" y="0" fill="#AE1C28" />
        <rect width="24" height="5.33" y="5.33" fill="#FFFFFF" />
        <rect width="24" height="5.34" y="10.66" fill="#21468B" />
      </svg>
    ),
  },
  belgica: {
    codigo: "BEL",
    renderBandera: () => (
      <svg
        viewBox="0 0 24 16"
        className="w-5 h-3.5 rounded-[2px] border border-black/15 shrink-0"
        aria-hidden="true"
      >
        <rect width="8" height="16" x="0" fill="#000000" />
        <rect width="8" height="16" x="8" fill="#FDDA24" />
        <rect width="8" height="16" x="16" fill="#EF3340" />
      </svg>
    ),
  },
  argentina: {
    codigo: "ARG",
    renderBandera: () => (
      <svg
        viewBox="0 0 24 16"
        className="w-5 h-3.5 rounded-[2px] border border-black/15 shrink-0"
        aria-hidden="true"
      >
        <rect width="24" height="5.34" y="0" fill="#74ACDF" />
        <rect width="24" height="5.33" y="5.33" fill="#FFFFFF" />
        <rect width="24" height="5.34" y="10.66" fill="#74ACDF" />
        <circle cx="12" cy="8" r="2.1" fill="#F6B40E" />
      </svg>
    ),
  },
  brasil: {
    codigo: "BRA",
    renderBandera: () => (
      <svg
        viewBox="0 0 24 16"
        className="w-5 h-3.5 rounded-[2px] border border-black/15 shrink-0"
        aria-hidden="true"
      >
        <rect width="24" height="16" fill="#009B3A" />
        <polygon points="12,2 21,8 12,14 3,8" fill="#FFDF00" />
        <circle cx="12" cy="8" r="3" fill="#002776" />
      </svg>
    ),
  },
  estados_unidos: {
    codigo: "USA",
    renderBandera: () => (
      <svg
        viewBox="0 0 24 16"
        className="w-5 h-3.5 rounded-[2px] border border-black/15 shrink-0"
        aria-hidden="true"
      >
        <rect width="24" height="16" fill="#FFFFFF" />
        <rect width="24" height="2.3" y="0" fill="#B22234" />
        <rect width="24" height="2.3" y="4.6" fill="#B22234" />
        <rect width="24" height="2.3" y="9.2" fill="#B22234" />
        <rect width="24" height="2.3" y="13.8" fill="#B22234" />
        <rect width="10" height="8.6" x="0" y="0" fill="#3C3B6E" />
      </svg>
    ),
  },
  mexico: {
    codigo: "MEX",
    renderBandera: () => (
      <svg
        viewBox="0 0 24 16"
        className="w-5 h-3.5 rounded-[2px] border border-black/15 shrink-0"
        aria-hidden="true"
      >
        <rect width="8" height="16" x="0" fill="#006847" />
        <rect width="8" height="16" x="8" fill="#FFFFFF" />
        <rect width="8" height="16" x="16" fill="#CE1126" />
        <circle cx="12" cy="8" r="1.8" fill="#8B5A2B" />
      </svg>
    ),
  },
};

export function obtenerEtiquetaPais(pais?: string): string {
  const limpio = (pais ?? "").trim();
  return limpio || "Internacional";
}

export function BanderaPais({ pais }: { pais?: string }) {
  const limpio = (pais ?? "").trim();
  if (!limpio) return null;

  const clave = normalizarClavePais(limpio);
  const info = BANDERAS_SVG[clave];

  if (info) {
    return (
      <span
        title={limpio}
        aria-label={limpio}
        className="inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded-md bg-[#FAF8F3] border border-[#D8D2C5] text-[#1E242B] text-[10px] font-extrabold tracking-wide leading-none shrink-0"
      >
        {info.renderBandera()}
        <span>{info.codigo}</span>
      </span>
    );
  }

  return (
    <span
      title={limpio}
      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#1D4E6E]/12 border border-[#1D4E6E]/25 text-[#1D4E6E] text-[10px] font-bold uppercase tracking-wider shrink-0"
    >
      <span>{limpio.slice(0, 3)}</span>
    </span>
  );
}

export function EscudoIniciales({
  nombre,
  escudoUrl,
  claseImagen = "w-11 h-11",
  onError,
}: {
  nombre: string;
  escudoUrl?: string;
  claseImagen?: string;
  onError?: () => void;
}) {
  const fuente = escudoUrl?.trim() || generarEscudoSvgDataUrl(nombre);

  return (
    <img
      src={fuente}
      alt={`Escudo de ${nombre}`}
      onError={onError}
      className={`${claseImagen} rounded-full object-contain bg-white border border-[#E2DDD2] shrink-0`}
    />
  );
}
