import type {
  AmbitoCompeticion,
  ClubCompeticionApi,
  Competicion,
  Jugador,
  PosicionJugador,
  TipoCompeticion,
} from "../types/Competicion";

const APISPORTS_BASE_URL =
  (import.meta.env.VITE_APISPORTS_BASE_URL as string | undefined)?.trim() ||
  "https://v3.football.api-sports.io";

const APISPORTS_KEY =
  (import.meta.env.VITE_APISPORTS_KEY as string | undefined)?.trim() ||
  (import.meta.env.VITE_SEASON_STATS_API_KEY as string | undefined)?.trim() ||
  "";

export const LIMITE_DIARIO_APISPORTS = 100;

export interface EntradaCatalogoApiSports {
  apiId: number;
  nombre: string;
  pais: string;
  confederacion: "UEFA" | "CONMEBOL" | "FIFA";
  tipo: TipoCompeticion;
  ambito: AmbitoCompeticion;
  /** Dejar en false las que quieras escalar más adelante para no gastar cuota */
  habilitadaParaPruebas: boolean;
}

/**
 * Catálogo escalable: activa solo las que quieras probar ahora (ej. 2 o 3)
 * y ve cambiando `habilitadaParaPruebas: true` cuando quieras escalar.
 */
export const CATALOGO_COMPETICIONES_APISPORTS: EntradaCatalogoApiSports[] = [
  // --- PRUEBAS INICIALES (pocas para cuidar el cupo de 100/día) ---
  {
    apiId: 140,
    nombre: "LaLiga",
    pais: "España",
    confederacion: "UEFA",
    tipo: "liga",
    ambito: "clubes",
    habilitadaParaPruebas: true,
  },
  {
    apiId: 2,
    nombre: "UEFA Champions League",
    pais: "Europa",
    confederacion: "UEFA",
    tipo: "torneo_internacional",
    ambito: "clubes",
    habilitadaParaPruebas: true,
  },

  // --- EUROPEAS (preparadas para escalar) ---
  {
    apiId: 39,
    nombre: "Premier League",
    pais: "Inglaterra",
    confederacion: "UEFA",
    tipo: "liga",
    ambito: "clubes",
    habilitadaParaPruebas: false,
  },
  {
    apiId: 135,
    nombre: "Serie A",
    pais: "Italia",
    confederacion: "UEFA",
    tipo: "liga",
    ambito: "clubes",
    habilitadaParaPruebas: false,
  },
  {
    apiId: 78,
    nombre: "Bundesliga",
    pais: "Alemania",
    confederacion: "UEFA",
    tipo: "liga",
    ambito: "clubes",
    habilitadaParaPruebas: false,
  },
  {
    apiId: 61,
    nombre: "Ligue 1",
    pais: "Francia",
    confederacion: "UEFA",
    tipo: "liga",
    ambito: "clubes",
    habilitadaParaPruebas: false,
  },
  {
    apiId: 94,
    nombre: "Primeira Liga",
    pais: "Portugal",
    confederacion: "UEFA",
    tipo: "liga",
    ambito: "clubes",
    habilitadaParaPruebas: false,
  },
  {
    apiId: 88,
    nombre: "Eredivisie",
    pais: "Países Bajos",
    confederacion: "UEFA",
    tipo: "liga",
    ambito: "clubes",
    habilitadaParaPruebas: false,
  },
  {
    apiId: 3,
    nombre: "UEFA Europa League",
    pais: "Europa",
    confederacion: "UEFA",
    tipo: "torneo_internacional",
    ambito: "clubes",
    habilitadaParaPruebas: false,
  },
  {
    apiId: 848,
    nombre: "UEFA Conference League",
    pais: "Europa",
    confederacion: "UEFA",
    tipo: "torneo_internacional",
    ambito: "clubes",
    habilitadaParaPruebas: false,
  },
  {
    apiId: 143,
    nombre: "Copa del Rey",
    pais: "España",
    confederacion: "UEFA",
    tipo: "copa",
    ambito: "clubes",
    habilitadaParaPruebas: false,
  },

  // --- SUDAMERICANAS (preparadas para escalar) ---
  {
    apiId: 13,
    nombre: "CONMEBOL Libertadores",
    pais: "Sudamérica",
    confederacion: "CONMEBOL",
    tipo: "torneo_internacional",
    ambito: "clubes",
    habilitadaParaPruebas: false,
  },
  {
    apiId: 11,
    nombre: "CONMEBOL Sudamericana",
    pais: "Sudamérica",
    confederacion: "CONMEBOL",
    tipo: "torneo_internacional",
    ambito: "clubes",
    habilitadaParaPruebas: false,
  },
  {
    apiId: 128,
    nombre: "Liga Profesional Argentina",
    pais: "Argentina",
    confederacion: "CONMEBOL",
    tipo: "liga",
    ambito: "clubes",
    habilitadaParaPruebas: false,
  },
  {
    apiId: 71,
    nombre: "Brasileirão Série A",
    pais: "Brasil",
    confederacion: "CONMEBOL",
    tipo: "liga",
    ambito: "clubes",
    habilitadaParaPruebas: false,
  },

  // --- INTERNACIONALES Y SELECCIONES (preparadas para escalar) ---
  {
    apiId: 1,
    nombre: "Copa Mundial de la FIFA",
    pais: "Mundial",
    confederacion: "FIFA",
    tipo: "torneo_selecciones",
    ambito: "selecciones",
    habilitadaParaPruebas: false,
  },
  {
    apiId: 4,
    nombre: "Eurocopa",
    pais: "Europa",
    confederacion: "UEFA",
    tipo: "torneo_selecciones",
    ambito: "selecciones",
    habilitadaParaPruebas: false,
  },
  {
    apiId: 9,
    nombre: "Copa América",
    pais: "Sudamérica",
    confederacion: "CONMEBOL",
    tipo: "torneo_selecciones",
    ambito: "selecciones",
    habilitadaParaPruebas: false,
  },
  {
    apiId: 5,
    nombre: "UEFA Nations League",
    pais: "Europa",
    confederacion: "UEFA",
    tipo: "torneo_selecciones",
    ambito: "selecciones",
    habilitadaParaPruebas: false,
  },
  {
    apiId: 15,
    nombre: "Mundial de Clubes FIFA",
    pais: "Mundial",
    confederacion: "FIFA",
    tipo: "torneo_internacional",
    ambito: "clubes",
    habilitadaParaPruebas: false,
  },
];

export function obtenerSeasonApiSports(fecha = new Date()): number {
  const anio = fecha.getFullYear();
  const mes = fecha.getMonth() + 1;
  // En fútbol europeo/sudamericano de temporada partida, julio-diciembre usa el año actual;
  // enero-junio suele usar el año anterior en API-Sports (salvo torneos anuales concretos).
  return mes >= 7 ? anio : anio - 1;
}

function claveDiaHoy(): string {
  return new Date().toISOString().slice(0, 10);
}

export function leerPeticionesHoy(): number {
  try {
    const raw = localStorage.getItem(`apisports_req_${claveDiaHoy()}`);
    return raw ? Math.max(0, Number(raw) || 0) : 0;
  } catch {
    return 0;
  }
}

function incrementarPeticionesHoy(): number {
  const actual = leerPeticionesHoy() + 1;
  try {
    localStorage.setItem(`apisports_req_${claveDiaHoy()}`, String(actual));
  } catch {
    // Ignorar fallo de almacenamiento
  }
  return actual;
}

export function tieneApiKeyConfigurada(): boolean {
  return Boolean(APISPORTS_KEY);
}

async function fetchApiSports<T>(
  ruta: string,
  params: Record<string, string | number | undefined>,
  cacheKey: string,
  forzarRed = false,
): Promise<{ data: T; desdeCache: boolean; peticionesHoy: number }> {
  const fullCacheKey = `apisports_cache_v1_${cacheKey}`;

  if (!forzarRed) {
    try {
      const cached = localStorage.getItem(fullCacheKey);
      if (cached) {
        return {
          data: JSON.parse(cached) as T,
          desdeCache: true,
          peticionesHoy: leerPeticionesHoy(),
        };
      }
    } catch {
      // Continuar a red si la caché está corrupta
    }
  }

  if (!APISPORTS_KEY) {
    throw new Error(
      "Falta configurar VITE_APISPORTS_KEY en tu archivo .env para consultar API-Sports.",
    );
  }

  const usadas = leerPeticionesHoy();
  if (usadas >= LIMITE_DIARIO_APISPORTS) {
    throw new Error(
      `Has alcanzado el límite diario de ${LIMITE_DIARIO_APISPORTS} peticiones de API-Sports hoy.`,
    );
  }

  const url = new URL(`${APISPORTS_BASE_URL.replace(/\/$/, "")}${ruta}`);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && String(v).trim() !== "") {
      url.searchParams.set(k, String(v));
    }
  }

  const res = await fetch(url.toString(), {
    headers: {
      "x-apisports-key": APISPORTS_KEY,
    },
  });

  const peticionesHoy = incrementarPeticionesHoy();

  if (!res.ok) {
    throw new Error(`Error de API-Sports (HTTP ${res.status}) en ${ruta}`);
  }

  const json = (await res.json()) as {
    response?: T;
    errors?: Record<string, string> | string[];
  };

  if (
    json.errors &&
    !Array.isArray(json.errors) &&
    Object.keys(json.errors).length > 0
  ) {
    const msg = Object.values(json.errors).join(" · ");
    throw new Error(`API-Sports devolvió un error: ${msg}`);
  }

  const payload = (json.response ?? ([] as unknown as T)) as T;
  try {
    localStorage.setItem(fullCacheKey, JSON.stringify(payload));
  } catch {
    // Ignorar si localStorage está lleno
  }

  return {
    data: payload,
    desdeCache: false,
    peticionesHoy,
  };
}

interface RespuestaLeagueApiSports {
  league?: {
    id?: number;
    name?: string;
    type?: string;
    logo?: string | null;
  };
  country?: {
    name?: string | null;
  };
  seasons?: Array<{
    year?: number;
    current?: boolean;
  }>;
}

export async function probarCompeticionApiSports(
  entrada: EntradaCatalogoApiSports,
  season = obtenerSeasonApiSports(),
  forzarRed = false,
): Promise<{
  competicion: Omit<Competicion, "id">;
  desdeCache: boolean;
  peticionesHoy: number;
}> {
  const { data, desdeCache, peticionesHoy } = await fetchApiSports<
    RespuestaLeagueApiSports[]
  >(
    "/leagues",
    { id: entrada.apiId, season },
    `league_${entrada.apiId}_${season}`,
    forzarRed,
  );

  const item = data[0];
  const tempActual = item?.seasons?.find((s) => s.current)?.year ?? season;

  const competicion: Omit<Competicion, "id"> = {
    nombre: item?.league?.name?.trim() || entrada.nombre,
    pais: item?.country?.name?.trim() || entrada.pais,
    confederacion: entrada.confederacion,
    anioFundacion: Number(tempActual) || season,
    tipo: entrada.tipo,
    ambito: entrada.ambito,
    activa: true,
    logoUrl: item?.league?.logo?.trim() || undefined,
    notas: `Sincronizada desde API-Sports (League ID ${entrada.apiId}, temporada ${season}).`,
  };

  return { competicion, desdeCache, peticionesHoy };
}

interface RespuestaTeamApiSports {
  team?: {
    id?: number;
    name?: string;
    country?: string | null;
    founded?: number | null;
    national?: boolean;
    logo?: string | null;
  };
  venue?: {
    name?: string | null;
    city?: string | null;
    image?: string | null;
  };
}

export async function obtenerEquiposDeCompeticionApiSports(
  leagueApiId: number,
  season = obtenerSeasonApiSports(),
  forzarRed = false,
): Promise<{
  equipos: ClubCompeticionApi[];
  desdeCache: boolean;
  peticionesHoy: number;
}> {
  const { data, desdeCache, peticionesHoy } = await fetchApiSports<
    RespuestaTeamApiSports[]
  >(
    "/teams",
    { league: leagueApiId, season },
    `teams_league_${leagueApiId}_${season}`,
    forzarRed,
  );

  const equipos: ClubCompeticionApi[] = data
    .filter((row) => Boolean(row.team?.name))
    .map((row) => {
      const t = row.team!;
      const v = row.venue;
      return {
        nombre: t.name!.trim(),
        pais: t.country?.trim() || undefined,
        ciudad: v?.city?.trim() || undefined,
        estadio: v?.name?.trim() || undefined,
        fechaFundacion:
          typeof t.founded === "number" && t.founded > 1800
            ? t.founded
            : undefined,
        escudoUrl: t.logo?.trim() || undefined,
        estadioUrl: v?.image?.trim() || undefined,
        esSeleccion: Boolean(t.national),
      };
    });

  return { equipos, desdeCache, peticionesHoy };
}

function mapearPosicionApiSports(pos?: string | null): PosicionJugador {
  const p = (pos ?? "").toLowerCase();
  if (p.includes("goal") || p === "g") return "Portero";
  if (p.includes("def") || p === "d") return "Defensa";
  if (p.includes("mid") || p === "m") return "Centrocampista";
  return "Delantero";
}

interface RespuestaPlayerApiSports {
  player?: {
    id?: number;
    name?: string;
    age?: number;
    nationality?: string;
    photo?: string | null;
  };
  statistics?: Array<{
    games?: {
      appearences?: number | null;
      number?: number | null;
      position?: string | null;
    };
    goals?: {
      total?: number | null;
      assists?: number | null;
      conceded?: number | null;
    };
    cards?: {
      yellow?: number | null;
      red?: number | null;
    };
  }>;
}

export async function obtenerPlantillaEquipoApiSports(
  teamApiId: number,
  season = obtenerSeasonApiSports(),
  forzarRed = false,
): Promise<{
  jugadores: Jugador[];
  desdeCache: boolean;
  peticionesHoy: number;
}> {
  const { data, desdeCache, peticionesHoy } = await fetchApiSports<
    RespuestaPlayerApiSports[]
  >(
    "/players",
    { team: teamApiId, season },
    `players_team_${teamApiId}_${season}`,
    forzarRed,
  );

  const jugadores: Jugador[] = data
    .filter((row) => Boolean(row.player?.name))
    .slice(0, 30)
    .map((row, idx) => {
      const p = row.player!;
      const stats = row.statistics?.[0];
      return {
        id: p.id ?? `apisports-${teamApiId}-${idx + 1}`,
        nombre: p.name!.trim(),
        edad: typeof p.age === "number" ? p.age : undefined,
        nacionalidad: p.nationality?.trim() || undefined,
        fotoUrl: p.photo?.trim() || undefined,
        dorsal:
          typeof stats?.games?.number === "number"
            ? stats.games.number
            : undefined,
        posicion: mapearPosicionApiSports(stats?.games?.position),
        estadisticas: {
          partidos: Number(stats?.games?.appearences ?? 0) || 0,
          goles: Number(stats?.goals?.total ?? 0) || 0,
          asistencias: Number(stats?.goals?.assists ?? 0) || 0,
          golesEncajados: Number(stats?.goals?.conceded ?? 0) || 0,
          tarjetasAmarillas: Number(stats?.cards?.yellow ?? 0) || 0,
          tarjetasRojas: Number(stats?.cards?.red ?? 0) || 0,
        },
      };
    });

  return { jugadores, desdeCache, peticionesHoy };
}
