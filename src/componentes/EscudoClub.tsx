import { useEffect, useState } from "react";
import { obtenerMediaClubApi } from "../services/clubMediaApi";
import { EscudoIniciales } from "./Visuales";

interface EscudoClubProps {
  nombre: string;
  escudoUrlManual?: string;
  claseImagen?: string;
}

export function EscudoClub({
  nombre,
  escudoUrlManual,
  claseImagen = "w-11 h-11",
}: EscudoClubProps) {
  const [urlResuelta, setUrlResuelta] = useState<string | null>(null);
  const [errorImg, setErrorImg] = useState(false);

  useEffect(() => {
    setErrorImg(false);
    let cancelado = false;

    if (escudoUrlManual?.trim()) { setUrlResuelta(escudoUrlManual); return; }
    obtenerMediaClubApi(nombre).then((info) => {
      if (!cancelado) {
        setUrlResuelta(info.escudoUrl);
      }
    }).catch(() => { if (!cancelado) setUrlResuelta(null); });

    return () => {
      cancelado = true;
    };
  }, [nombre, escudoUrlManual]);

  if (!urlResuelta || errorImg) {
    return <EscudoIniciales nombre={nombre} claseImagen={claseImagen} />;
  }

  return (
    <img
      src={urlResuelta}
      alt={`Escudo de ${nombre}`}
      referrerPolicy="no-referrer"
      onError={() => setErrorImg(true)}
      className={`${claseImagen} rounded-xl object-contain bg-white p-1 border border-[#E2DDD2] shrink-0`}
    />
  );
}
