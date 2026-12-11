import { idLiga } from "../services/apiSportService";
import { useEffect, useState } from "react";
import {
  generarLogoCompeticionSvgDataUrl,
  obtenerLogoCompeticionApi,
} from "../services/clubMediaApi";

interface LogoCompeticionProps {
  nombre: string;
  logoUrlManual?: string;
  claseImagen?: string;
}

export function LogoCompeticion({
  nombre,
  logoUrlManual,
  claseImagen = "w-12 h-12",
}: LogoCompeticionProps) {
  const liga = idLiga({nombre} as Parameters<typeof idLiga>[0]);
  const [src, setSrc] = useState<string>(() =>
    logoUrlManual?.trim()
      ? logoUrlManual.trim()
      : generarLogoCompeticionSvgDataUrl(nombre),
  );

  useEffect(() => {
    let cancelado = false;
    setSrc(
      logoUrlManual?.trim()
        ? logoUrlManual.trim()
        : generarLogoCompeticionSvgDataUrl(nombre),
    );

    if (!logoUrlManual && liga) { setSrc(`https://media.api-sports.io/football/leagues/${liga}.png`); return; }
    void obtenerLogoCompeticionApi(nombre, logoUrlManual).then((url) => {
      if (!cancelado && url) {
        setSrc(url);
      }
    }).catch(() => {});

    return () => {
      cancelado = true;
    };
  }, [nombre, logoUrlManual, liga]);

  return (
    <img
      src={src}
      alt={`Logo de ${nombre}`}
      referrerPolicy="no-referrer"
      onError={() => { if (logoUrlManual && src === logoUrlManual.trim()) void obtenerLogoCompeticionApi(nombre).then(setSrc).catch(() => setSrc(generarLogoCompeticionSvgDataUrl(nombre))); else setSrc(generarLogoCompeticionSvgDataUrl(nombre)); }}
      className={`${claseImagen} rounded-full object-contain bg-white border border-[#E2DDD2] p-1 shrink-0`}
    />
  );
}
