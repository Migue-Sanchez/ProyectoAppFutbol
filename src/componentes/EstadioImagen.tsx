import { useEffect, useState } from "react";
import { obtenerEstadioApi } from "../services/clubMediaApi";

interface EstadioImagenProps {
  nombreEquipo: string;
  nombreEstadio?: string;
  estadioUrlManual?: string;
  compacta?: boolean;
}

export function EstadioImagen({
  nombreEquipo,
  nombreEstadio,
  estadioUrlManual,
  compacta = false,
}: EstadioImagenProps) {
  const [imagenUrl, setImagenUrl] = useState<string | null>(null);
  const [tituloEstadio, setTituloEstadio] = useState<string>(
    nombreEstadio?.trim() || `Estadio de ${nombreEquipo}`,
  );
  const [errorCarga, setErrorCarga] = useState(false);

  useEffect(() => {
    setErrorCarga(false);
    let cancelado = false;

    obtenerEstadioApi(nombreEquipo, nombreEstadio, estadioUrlManual).then(
      (info) => {
        if (cancelado) return;
        setImagenUrl(info.imagenUrl ?? null);
        setTituloEstadio(
          info.nombreEstadio ||
            nombreEstadio?.trim() ||
            `Estadio de ${nombreEquipo}`,
        );
      },
    );

    return () => {
      cancelado = true;
    };
  }, [nombreEquipo, nombreEstadio, estadioUrlManual]);

  const alturaClase = compacta ? "h-40" : "h-56";

  return (
    <div
      className={`relative w-full ${alturaClase} rounded-xl overflow-hidden bg-[#143D32] border border-[#E2DDD2]`}
    >
      {imagenUrl && !errorCarga ? (
        <img
          src={imagenUrl}
          alt={tituloEstadio}
          onError={() => setErrorCarga(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-white/80 text-xs font-semibold px-4 text-center">
          {tituloEstadio}
        </div>
      )}

      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-3.5 py-2.5 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-white truncate">
          {tituloEstadio}
        </span>
        <span className="text-[11px] text-white/80 shrink-0">
          {estadioUrlManual?.trim() ? "Foto propia" : "Estadio"}
        </span>
      </div>
    </div>
  );
}
