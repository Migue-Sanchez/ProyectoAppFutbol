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

    void obtenerLogoCompeticionApi(nombre, logoUrlManual).then((url) => {
      if (!cancelado && url) {
        setSrc(url);
      }
    });

    return () => {
      cancelado = true;
    };
  }, [nombre, logoUrlManual]);

  return (
    <img
      src={src}
      alt={`Logo de ${nombre}`}
      onError={() => setSrc(generarLogoCompeticionSvgDataUrl(nombre))}
      className={`${claseImagen} rounded-full object-contain bg-white border border-[#E2DDD2] p-1 shrink-0`}
    />
  );
}
