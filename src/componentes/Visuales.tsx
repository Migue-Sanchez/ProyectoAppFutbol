import { useState } from "react";
import { generarEscudoSvgDataUrl } from "../services/clubMediaApi";

interface BanderaPaisProps {
  pais: string;
}

const CODIGOS_PAIS: Record<string, string> = {
  españa: "ES",
  espana: "ES",
  spain: "ES",
  inglaterra: "GB-ENG",
  england: "GB-ENG",
  "reino unido": "GB",
  francia: "FR",
  france: "FR",
  alemania: "DE",
  germany: "DE",
  italia: "IT",
  italy: "IT",
  portugal: "PT",
  países: "NL",
  "países bajos": "NL",
  "paises bajos": "NL",
  holanda: "NL",
  netherlands: "NL",
  bélgica: "BE",
  belgica: "BE",
  belgium: "BE",
  argentina: "AR",
  brasil: "BR",
  brazil: "BR",
  uruguay: "UY",
  colombia: "CO",
  chile: "CL",
  méxico: "MX",
  mexico: "MX",
  "estados unidos": "US",
  eeuu: "US",
  usa: "US",
  escocia: "GB-SCT",
  scotland: "GB-SCT",
  gales: "GB-WLS",
  wales: "GB-WLS",
  croacia: "HR",
  croatia: "HR",
  suiza: "CH",
  switzerland: "CH",
  austria: "AT",
  turquía: "TR",
  turquia: "TR",
  turkey: "TR",
  marruecos: "MA",
  morocco: "MA",
  japón: "JP",
  japon: "JP",
  japan: "JP",
  "corea del sur": "KR",
  "arabia saudita": "SA",
  "arabia saudí": "SA",
  internacional: "INT",
  europa: "UE",
  mundial: "FIFA",
};

function obtenerEtiquetaPais(pais: string): string {
  const normalizado = pais.trim().toLowerCase();
  if (CODIGOS_PAIS[normalizado]) {
    return CODIGOS_PAIS[normalizado];
  }
  const limpio = normalizado.replace(/[^a-z]/g, "");
  return (limpio.slice(0, 3) || "INT").toUpperCase();
}

export function BanderaPais({ pais }: BanderaPaisProps) {
  const etiqueta = obtenerEtiquetaPais(pais);

  return (
    <span
      title={pais}
      aria-label={`País: ${pais}`}
      className="inline-flex items-center justify-center px-2 py-0.5 rounded-md bg-[#1D4E6E]/12 border border-[#1D4E6E]/25 text-[#1D4E6E] text-[11px] font-bold tracking-wide shrink-0"
    >
      {etiqueta}
    </span>
  );
}

interface EscudoInicialesProps {
  nombre: string;
  escudoUrl?: string;
}

export function EscudoIniciales({ nombre, escudoUrl }: EscudoInicialesProps) {
  const [errorImagen, setErrorImagen] = useState(false);
  const srcFinal =
    escudoUrl?.trim() && !errorImagen
      ? escudoUrl.trim()
      : generarEscudoSvgDataUrl(nombre);

  return (
    <img
      src={srcFinal}
      alt={`Escudo de ${nombre}`}
      onError={() => setErrorImagen(true)}
      className="w-8 h-8 rounded-lg object-contain bg-white border border-[#E2DDD2] shrink-0"
    />
  );
}
