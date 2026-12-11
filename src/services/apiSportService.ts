import type {
  AmbitoCompeticion,
  ClubCompeticionApi,
  Competicion,
  Jugador,
  PosicionJugador,
  TipoCompeticion,
} from "../types/Competicion";

const APISPORTS_BASE_URL = (import.meta.env.VITE_APISPORTS_PROXY as string | undefined)?.trim() || "/api/football";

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
  return true; // La clave se comprueba en el servidor.
}

async function fetchApiSports<T>(
  ruta: string,
  params: Record<string, string | number | undefined>,
  cacheKey: string,
  forzarRed = false,
): Promise<{ data: T; desdeCache: boolean; peticionesHoy: number; paginas?: number }> {
  const fullCacheKey = `apisports_cache_v2_${cacheKey}`;

  if (!forzarRed) {
    try {
      const cached = localStorage.getItem(fullCacheKey);
      if (cached && Date.now() - Number(JSON.parse(cached).fecha) < 6 * 60 * 60 * 1000) {
        return {
          data: JSON.parse(cached).data as T,
          desdeCache: true,
          paginas: JSON.parse(cached).paginas ?? 1,
          peticionesHoy: leerPeticionesHoy(),
        };
      }
    } catch {
      // Continuar a red si la caché está corrupta
    }
  }

  const usadas = leerPeticionesHoy();
  if (usadas >= LIMITE_DIARIO_APISPORTS) {
    throw new Error(
      `Has alcanzado el límite diario de ${LIMITE_DIARIO_APISPORTS} peticiones de API-Sports hoy.`,
    );
  }

  const url = new URL(`${APISPORTS_BASE_URL.replace(/\/$/, "")}${ruta}`, window.location.origin);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && String(v).trim() !== "") {
      url.searchParams.set(k, String(v));
    }
  }

  const res = await fetch(url.toString());

  const peticionesHoy = incrementarPeticionesHoy();

  if (!res.ok) {
    const detalle = await res.json().catch(() => ({}));
    throw new Error(`HTTP ${res.status} ${ruta} ${url.search}: ${Object.values(detalle.errors ?? {}).join(" · ") || detalle.error || "Sin detalle del proveedor"}`);
  }

  const json = (await res.json()) as {
    response?: T;
    paging?: { total?: number };
    errors?: Record<string, string> | string[];
  };

  if (
    json.errors &&
    Object.keys(json.errors).length > 0
  ) {
    const msg = Object.values(json.errors).join(" · ");
    throw new Error(`API-Sports devolvió un error: ${msg}`);
  }

  const payload = (json.response ?? ([] as unknown as T)) as T;
  try {
    localStorage.setItem(fullCacheKey, JSON.stringify({ fecha: Date.now(), data: payload, paginas: json.paging?.total ?? 1 }));
  } catch {
    // Ignorar si localStorage está lleno
  }

  return {
    data: payload,
    paginas: json.paging?.total ?? 1,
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
  if (!item?.league?.id) throw new Error("La API no devolvió la competición para ese año.");
  const tempActual = item?.seasons?.find((s) => s.current)?.year ?? season;

  const competicion: Omit<Competicion, "id"> = {
    proveedorId: entrada.apiId,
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
        proveedorId: t.id,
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
  const { data, desdeCache, peticionesHoy } = await consultarPaginas<
    RespuestaPlayerApiSports
  >(
    "/players",
    { team: teamApiId, season },
    `players_team_${teamApiId}_${season}`,
    forzarRed,
  );

  const jugadores: Jugador[] = data
    .filter((row) => Boolean(row.player?.name))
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

export function idLiga(c: Competicion): number | undefined {
  if (c.proveedorId && Number(c.proveedorId)) return Number(c.proveedorId);
  const n = c.nombre.toLowerCase().replace(/[^a-z0-9]/g, "");
  const alias: Record<string,number> = {laligaeasports:140,laliga:140,calcio:135,bundesliga:78,premierleague:39,uefachampionsleague:2,uefaeuropaleague:3,uefaconferenceleague:848,copadelrey:143,mundial:1,eurocopa:4,mundialdeclubes:15,mundialdeclubesfifa:15};
  return alias[n] ?? CATALOGO_COMPETICIONES_APISPORTS.find(e => e.nombre.toLowerCase().replace(/[^a-z0-9]/g, "") === n)?.apiId;
}
export async function importarGoleadores(liga: number, anio: number) {
  type Fila = {player:{id:number;name:string;photo?:string}; statistics: {team:{id:number;name:string};league:{id:number};games:{appearences?:number;position?:string};goals:{total?:number;assists?:number}}[]};
  const {data} = await fetchApiSports<Fila[]>("/players/topscorers", {league:liga,season:anio}, `goleadores_${liga}_${anio}`);
  return data.flatMap(f => f.statistics.filter(s => s.league.id === liga).map(s => ({equipoApiId:s.team.id,equipo:s.team.name,jugador:{id:f.player.id,nombre:f.player.name,fotoUrl:f.player.photo,posicion:mapearPosicionApiSports(s.games.position),estadisticas:{goles:s.goals.total ?? 0,asistencias:s.goals.assists ?? 0,partidos:s.games.appearences ?? 0}} as Jugador})));
}

async function consultarPaginas<T>(ruta: string, params: Record<string,string|number|undefined>, clave: string, forzar = false) {
  const primera = await fetchApiSports<T[]>(ruta, {...params,page:1}, clave+"_1",forzar);
  const data = [...primera.data]; let peticionesHoy = primera.peticionesHoy; let desdeCache = primera.desdeCache;
  for(let page=2;page<=(primera.paginas ?? 1);page++) {
    const r=await fetchApiSports<T[]>(ruta,{...params,page},clave+"_"+page,forzar);
    data.push(...r.data); peticionesHoy=r.peticionesHoy; desdeCache=desdeCache && r.desdeCache;
  }
  return {data,peticionesHoy,desdeCache};
}
export async function importarPartidos(liga:number, anio:number) {
  type Fila={fixture:{id:number;date:string;status:{short:string}},league:{round:string},teams:{home:{name:string},away:{name:string}},goals:{home:number|null;away:number|null}};
  const {data}=await fetchApiSports<Fila[]>("/fixtures",{league:liga,season:anio},`fixtures_${liga}_${anio}`);
  return data.map(f=>({id:`api-${f.fixture.id}`,jornadaORonda:f.league.round,local:f.teams.home.name,visitante:f.teams.away.name,fecha:f.fixture.date.slice(0,10),golesLocal:f.goals.home,golesVisitante:f.goals.away,estado:(["FT","AET","PEN"].includes(f.fixture.status.short)?"jugado":"programado") as "jugado"|"programado"}));
}
export async function importarClasificacion(liga:number,anio:number) {
  type Fila={rank:number;team:{name:string};all:{played:number;win:number;draw:number;lose:number;goals:{for:number;against:number}};goalsDiff:number;points:number;group:string};
  const {data}=await fetchApiSports<{league:{standings:Fila[][]}}[]>("/standings",{league:liga,season:anio},`standings_${liga}_${anio}`);
  return data.flatMap(x=>x.league.standings.flat()).map(f=>({posicion:f.rank,club:f.team.name,pj:f.all.played,pg:f.all.win,pe:f.all.draw,pp:f.all.lose,gf:f.all.goals.for,gc:f.all.goals.against,dg:f.goalsDiff,pts:f.points,grupo:f.group}));
}
export async function importarEstadisticasLiga(liga:number,anio:number) {
  type Fila={player:{id:number;name:string;photo?:string},statistics:{team:{id:number;name:string};league:{id:number};games:{appearences?:number;position?:string;minutes?:number};goals:{total?:number;assists?:number;conceded?:number};cards:{yellow?:number;red?:number}}[]};
  const {data}=await consultarPaginas<Fila>("/players",{league:liga,season:anio},`stats_${liga}_${anio}`);
  return data.flatMap(f=>f.statistics.filter(s=>s.league.id===liga).map(s=>({equipoApiId:s.team.id,equipo:s.team.name,jugador:{id:f.player.id,nombre:f.player.name,fotoUrl:f.player.photo,posicion:mapearPosicionApiSports(s.games?.position),estadisticas:{partidos:s.games?.appearences??0,minutos:s.games?.minutes??0,goles:s.goals?.total??0,asistencias:s.goals?.assists??0,golesEncajados:s.goals?.conceded??0,tarjetasAmarillas:s.cards?.yellow??0,tarjetasRojas:s.cards?.red??0}} as Jugador})));
}
export async function diagnosticoApi() { return fetchApiSports<unknown>("/status",{},"status",true); }
