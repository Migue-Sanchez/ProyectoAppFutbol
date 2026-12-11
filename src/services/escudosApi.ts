// Mapa controlado de URLs verificadas para selecciones nacionales.
// Añade aquí solo URLs que hayas comprobado que cargan bien.
const ESCUDOS_SELECCIONES_VERIFICADOS: Record<string, string> = {};

function normalizarClave(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/^seleccion de (futbol de )?/i, "")
    .trim();
}

export function obtenerEscudoSeleccion(
  nombreSeleccion: string,
  escudoUrlManual?: string,
): string | null {
  if (escudoUrlManual?.trim()) {
    return escudoUrlManual.trim();
  }

  const clave = normalizarClave(nombreSeleccion);
  if (!clave) return null;

  return ESCUDOS_SELECCIONES_VERIFICADOS[clave] ?? null;
}

export function obtenerCodigoSeleccion(nombreSeleccion: string): string {
  const clave = normalizarClave(nombreSeleccion);

  const codigos: Record<string, string> = {
    espana: "ESP",
    spain: "ESP",
    brasil: "BRA",
    brazil: "BRA",
    inglaterra: "ENG",
    england: "ENG",
    holanda: "NED",
    "paises bajos": "NED",
    netherlands: "NED",
    portugal: "POR",
    italia: "ITA",
    italy: "ITA",
    francia: "FRA",
    france: "FRA",
    alemania: "GER",
    germany: "GER",
    argentina: "ARG",
    uruguay: "URU",
    colombia: "COL",
    mexico: "MEX",
    "estados unidos": "USA",
    japon: "JPN",
    japan: "JPN",
    marruecos: "MAR",
    morocco: "MAR",
  };

  if (codigos[clave]) {
    return codigos[clave];
  }

  const limpio = clave.replace(/[^a-z0-9\s]/g, "").trim();
  if (!limpio) return "SEL";

  const partes = limpio.split(/\s+/);
  if (partes.length >= 2) {
    return `${partes[0][0] ?? ""}${partes[1][0] ?? ""}${partes[1][1] ?? ""}`.toUpperCase();
  }

  return limpio.slice(0, 3).toUpperCase();
}
