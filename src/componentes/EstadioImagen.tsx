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
  const tituloInicial = nombreEstadio?.trim() || `Estadio de ${nombreEquipo}`;

  const [imagenUrl, setImagenUrl] = useState<string | null>(null);

  const [tituloEstadio, setTituloEstadio] = useState<string>(tituloInicial);

  const [errorCarga, setErrorCarga] = useState(false);

  // Consultar la información del estadio cuando cambien los datos
  useEffect(() => {
    let cancelado = false;

    // Restablecer los datos al cambiar de equipo
    setImagenUrl(null);
    setErrorCarga(false);

    const tituloPredeterminado =
      nombreEstadio?.trim() || `Estadio de ${nombreEquipo}`;

    setTituloEstadio(tituloPredeterminado);

    // Obtener la información del estadio
    async function cargarEstadio() {
      try {
        const info = await obtenerEstadioApi(
          nombreEquipo,
          nombreEstadio,
          estadioUrlManual,
        );

        // Evitar actualizar el estado si el componente ha cambiado
        if (cancelado) return;

        // Guardar la URL de la imagen
        setImagenUrl(info.estadioUrl ?? null);

        // Guardar el nombre del estadio
        setTituloEstadio(info.nombre || tituloPredeterminado);
      } catch (error) {
        if (cancelado) return;

        console.error("Error al cargar la imagen del estadio:", error);

        // Mostrar información alternativa si falla la API
        setImagenUrl(null);
        setTituloEstadio(tituloPredeterminado);
        setErrorCarga(true);
      }
    }

    cargarEstadio();

    // Cancelar la actualización si cambian las propiedades
    // o se desmonta el componente
    return () => {
      cancelado = true;
    };
  }, [nombreEquipo, nombreEstadio, estadioUrlManual]);

  // Determinar la altura según el tamaño del componente
  const alturaClase = compacta ? "h-40" : "h-56";

  return (
    <div
      className={`relative w-full ${alturaClase} rounded-xl overflow-hidden bg-[#143D32] border border-[#E2DDD2]`}
    >
      {/* Mostrar la imagen o un mensaje alternativo */}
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

      {/* Información del estadio en la parte inferior */}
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
