import { useEffect, useState } from "react";
import {
  obtenerCodigoSeleccion,
  obtenerEscudoSeleccion,
} from "../services/escudosApi";

interface EscudoSeleccionProps {
  nombre: string;
  escudoUrl?: string;
  sizeClass?: string;
}

export function EscudoSeleccion({
  nombre,
  escudoUrl,
  sizeClass = "w-11 h-11",
}: EscudoSeleccionProps) {
  const [url, setUrl] = useState<string | null>(() =>
    obtenerEscudoSeleccion(nombre, escudoUrl),
  );
  const [errorImagen, setErrorImagen] = useState(false);

  useEffect(() => {
    setErrorImagen(false);
    setUrl(obtenerEscudoSeleccion(nombre, escudoUrl));
  }, [nombre, escudoUrl]);

  const codigo = obtenerCodigoSeleccion(nombre);

  return (
    <div
      className={`${sizeClass} rounded-xl bg-[#FAF8F3] border border-[#E2DDD2] flex items-center justify-center overflow-hidden shrink-0 select-none`}
      title={nombre}
    >
      {url && !errorImagen ? (
        <img
          src={url}
          alt={`Escudo de ${nombre}`}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setErrorImagen(true)}
          className="w-full h-full object-contain p-1"
        />
      ) : (
        <span className="text-[11px] font-extrabold text-[#143D32] tracking-wider">
          {codigo}
        </span>
      )}
    </div>
  );
}
