import type {
  ClubCompeticionApi,
  EstadisticasJugador,
  InfoEstadioApi,
  Jugador,
  PosicionJugador,
} from "../types/Competicion";

export interface InfoClubMediaApi {
  nombreOficial: string;
  escudoUrl: string | null;
  nombreEstadio: string;
  estadioUrl: string | null;
}

/**
 * Calcula la temporada deportiva en curso (ej. diciembre de 2026 -> "2026/27").
 */
export function obtenerTemporadaActual(fecha = new Date()): string {
  const anio = fecha.getFullYear();
  const mes = fecha.getMonth() + 1;
  const anioInicio = mes >= 7 ? anio : anio - 1;
  const anioFinCorto = String((anioInicio + 1) % 100).padStart(2, "0");
  return `${anioInicio}/${anioFinCorto}`;
}

function estadisticasVaciasTemporada(temporada: string): EstadisticasJugador {
  return {
    temporada,
    partidos: 0,
    goles: 0,
    asistencias: 0,
    minutos: 0,
    tarjetasAmarillas: 0,
    tarjetasRojas: 0,
  };
}

const cacheEscudos = new Map<string, string | null>();
const peticionEscudoEnCurso = new Map<string, Promise<string | null>>();

const cacheMediaClub = new Map<string, InfoClubMediaApi>();
const peticionMediaEnCurso = new Map<string, Promise<InfoClubMediaApi>>();

const cacheJugadores = new Map<string, Jugador[]>();
const peticionJugadoresEnCurso = new Map<string, Promise<Jugador[]>>();
const cacheFotosJugadores = new Map<string, string | null>();

const cacheLogosCompeticion = new Map<string, string>();
const cacheClubesCompeticion = new Map<string, ClubCompeticionApi[]>();

const ALIAS_COMPETICIONES_WIKI: Record<string, { es?: string; en?: string }> = {
  "copa del rey": { es: "Copa del Rey", en: "Copa del Rey" },
  "la liga": { es: "Primera División de España", en: "La Liga" },
  laliga: { es: "Primera División de España", en: "La Liga" },
  "primera division": { es: "Primera División de España", en: "La Liga" },
  "segunda division": {
    es: "Segunda División de España",
    en: "Segunda División",
  },
  "supercopa de espana": {
    es: "Supercopa de España",
    en: "Supercopa de España",
  },
  "premier league": { es: "Premier League", en: "Premier League" },
  "serie a": { es: "Serie A (Italia)", en: "Serie A" },
  bundesliga: { es: "Bundesliga", en: "Bundesliga" },
  "ligue 1": { es: "Ligue 1", en: "Ligue 1" },
  "champions league": {
    es: "Liga de Campeones de la UEFA",
    en: "UEFA Champions League",
  },
  "uefa champions league": {
    es: "Liga de Campeones de la UEFA",
    en: "UEFA Champions League",
  },
  "europa league": {
    es: "Liga Europa de la UEFA",
    en: "UEFA Europa League",
  },
};

function claveEquipo(nombre: string): string {
  return nombre.trim().toLowerCase();
}

function sinTildes(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function esImagenNoDeseadaParaEstadio(url: string, tituloPagina = ""): boolean {
  const texto = sinTildes(`${url} ${tituloPagina}`);
  return (
    texto.includes("map") ||
    texto.includes("location") ||
    texto.includes("plano") ||
    texto.includes("carte") ||
    texto.includes("osm") ||
    texto.includes("street") ||
    texto.includes("portrait") ||
    texto.includes("president") ||
    texto.includes("biography") ||
    texto.includes("biografia") ||
    texto.includes("fallecimiento") ||
    texto.includes("nacido") ||
    texto.includes("headshot") ||
    texto.includes("face") ||
    texto.includes("suit") ||
    texto.includes("yeste")
  );
}

function pareceFotoDeEstadio(url: string, tituloPagina = ""): boolean {
  const texto = sinTildes(`${url} ${tituloPagina}`);
  if (esImagenNoDeseadaParaEstadio(url, tituloPagina)) return false;

  return (
    texto.includes("stadium") ||
    texto.includes("estadio") ||
    texto.includes("arena") ||
    texto.includes("camp_nou") ||
    texto.includes("nou_camp") ||
    texto.includes("bernabeu") ||
    texto.includes("emirates") ||
    texto.includes("anfield") ||
    texto.includes("old_trafford") ||
    texto.includes("san_siro") ||
    texto.includes("mestalla") ||
    texto.includes("san_mames") ||
    texto.includes("metropolitano") ||
    texto.includes("carmenes") ||
    texto.includes("pitch") ||
    texto.includes("stands") ||
    texto.includes("aerial")
  );
}

function pareceLogoDeCompeticion(url: string, nombreArchivo = ""): boolean {
  const texto = sinTildes(`${url} ${nombreArchivo}`);
  if (esImagenNoDeseadaParaEstadio(url, nombreArchivo)) return false;

  if (
    texto.includes("laporta") ||
    texto.includes("player") ||
    texto.includes("match") ||
    texto.includes("final_20") ||
    texto.includes("celebrat") ||
    texto.includes("stadium") ||
    texto.includes("estadio") ||
    texto.includes("flag_of_") ||
    texto.includes("bandera")
  ) {
    return false;
  }

  return (
    texto.includes("logo") ||
    texto.includes("emblem") ||
    texto.includes("crest") ||
    texto.includes("badge") ||
    texto.includes("wordmark") ||
    texto.includes("shield") ||
    texto.includes("copa") ||
    texto.includes("cup") ||
    texto.includes("league") ||
    texto.includes("liga") ||
    texto.includes("uefa") ||
    texto.includes("trophy") ||
    texto.includes("trofeo")
  );
}

export async function obtenerUrlEscudoApi(
  nombreEquipo: string,
): Promise<string | null> {
  const clave = claveEquipo(nombreEquipo);
  if (!clave) return null;

  if (cacheEscudos.has(clave)) {
    return cacheEscudos.get(clave) ?? null;
  }

  const storageKey = `escudo_api_v7_${clave}`;
  const guardado = localStorage.getItem(storageKey);
  if (guardado !== null) {
    const valor = guardado === "" ? null : guardado;
    cacheEscudos.set(clave, valor);
    return valor;
  }

  if (peticionEscudoEnCurso.has(clave)) {
    return peticionEscudoEnCurso.get(clave)!;
  }

  const promesa = (async () => {
    try {
      const url = `https://www.thesportsdb.com/api/v1/json/123/searchteams.php?t=${encodeURIComponent(
        nombreEquipo.trim(),
      )}`;
      const res = await fetch(url);
      if (!res.ok) return null;

      const data = await res.json();
      const equipos: Array<{ strBadge?: string | null; strSport?: string }> =
        Array.isArray(data?.teams) ? data.teams : [];

      const equipoFutbol =
        equipos.find((t) => t.strSport === "Soccer" && t.strBadge) ??
        equipos.find((t) => Boolean(t.strBadge));

      const badge = equipoFutbol?.strBadge ?? null;
      cacheEscudos.set(clave, badge);
      localStorage.setItem(storageKey, badge ?? "");
      return badge;
    } catch {
      return null;
    } finally {
      peticionEscudoEnCurso.delete(clave);
    }
  })();

  peticionEscudoEnCurso.set(clave, promesa);
  return promesa;
}

export function generarEscudoSvgDataUrl(nombreEquipo: string): string {
  const limpio = nombreEquipo.trim() || "Club";
  const palabras = limpio.split(/\s+/).filter(Boolean);
  const iniciales =
    palabras.length >= 2
      ? `${palabras[0][0]}${palabras[1][0]}`.toUpperCase()
      : limpio.slice(0, 2).toUpperCase();

  let hash = 0;
  for (let i = 0; i < limpio.length; i++) {
    hash = limpio.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue = Math.abs(hash) % 360;
  const colorPrincipal = `hsl(${hue}, 48%, 26%)`;
  const colorAcento = `hsl(${(hue + 38) % 360}, 62%, 46%)`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${colorPrincipal}"/>
        <stop offset="100%" stop-color="#143D32"/>
      </linearGradient>
    </defs>
    <path d="M64 8 L112 24 V62 C112 92 91 112 64 122 C37 112 16 92 16 62 V24 Z" fill="url(#bg)" stroke="${colorAcento}" stroke-width="5"/>
    <text x="64" y="74" text-anchor="middle" fill="#FFFFFF" font-family="system-ui, -apple-system, sans-serif" font-size="38" font-weight="800" letter-spacing="2">${iniciales}</text>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function generarEstadioSvgDataUrl(
  nombreEquipo: string,
  nombreEstadio?: string,
): string {
  const equipo = (nombreEquipo || "Club").replace(/[<>&"]/g, "");
  const estadio = (nombreEstadio || `Estadio de ${equipo}`).replace(
    /[<>&"]/g,
    "",
  );

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="400" viewBox="0 0 800 400">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#1D4E6E"/>
        <stop offset="100%" stop-color="#143D32"/>
      </linearGradient>
      <linearGradient id="pitch" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#2E6F40"/>
        <stop offset="100%" stop-color="#1E4D2B"/>
      </linearGradient>
    </defs>
    <rect width="800" height="400" fill="url(#sky)"/>
    <rect x="40" y="55" width="720" height="145" rx="28" fill="#0F2922" opacity="0.75"/>
    <rect x="60" y="210" width="680" height="150" rx="18" fill="url(#pitch)" stroke="#D9E2EC" stroke-opacity="0.35" stroke-width="2"/>
    <ellipse cx="400" cy="285" rx="85" ry="38" fill="none" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="2.5"/>
    <line x1="400" y1="210" x2="400" y2="360" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="2.5"/>
    <rect x="260" y="225" width="280" height="120" fill="none" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="2"/>
    <text x="400" y="118" text-anchor="middle" fill="#FFFFFF" font-family="system-ui, -apple-system, sans-serif" font-size="30" font-weight="800">${estadio}</text>
    <text x="400" y="156" text-anchor="middle" fill="#D1FAE5" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="600">${equipo}</text>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

async function buscarImagenWikipedia(
  consulta: string,
  idioma: "es" | "en",
  anchoPx: number,
  modoEstadio = false,
): Promise<string | null> {
  const q = consulta.trim();
  if (!q) return null;

  const url = `https://${idioma}.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
    q,
  )}&gsrlimit=8&prop=pageimages&piprop=thumbnail&pithumbsize=${anchoPx}&origin=*&format=json`;

  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    const pages = data?.query?.pages;
    if (!pages || typeof pages !== "object") return null;

    const listaPaginas = Object.values(pages) as Array<{
      index?: number;
      title?: string;
      thumbnail?: { source?: string };
    }>;

    listaPaginas.sort((a, b) => (a.index ?? 99) - (b.index ?? 99));
    for (const page of listaPaginas) {
      const fuente = page?.thumbnail?.source;
      const titulo = page?.title ?? "";
      if (!fuente) continue;

      if (modoEstadio) {
        if (!pareceFotoDeEstadio(fuente, titulo)) continue;
      }
      return fuente;
    }
    return null;
  } catch {
    return null;
  }
}

async function buscarArchivoEnCommons(
  consulta: string,
  anchoPx: number,
): Promise<string | null> {
  const q = consulta.trim();
  if (!q) return null;

  const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(
    q,
  )}&gsrlimit=8&prop=pageimages&piprop=thumbnail&pithumbsize=${anchoPx}&origin=*&format=json`;

  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    const pages = data?.query?.pages;
    if (!pages || typeof pages !== "object") return null;

    const archivos = Object.values(pages) as Array<{
      index?: number;
      title?: string;
      thumbnail?: { source?: string };
    }>;

    archivos.sort((a, b) => (a.index ?? 99) - (b.index ?? 99));
    for (const archivo of archivos) {
      const fuente = archivo?.thumbnail?.source;
      const titulo = archivo?.title ?? "";
      if (!fuente) continue;
      if (pareceFotoDeEstadio(fuente, titulo)) {
        return fuente;
      }
    }
    return null;
  } catch {
    return null;
  }
}

async function buscarLogoEnFichaWikipedia(
  tituloPagina: string,
  idioma: "es" | "en",
): Promise<string | null> {
  const url = `https://${idioma}.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(
    tituloPagina,
  )}&redirects=1&prop=pageimages|pageprops&piprop=thumbnail|name&pithumbsize=240&origin=*&format=json`;

  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    const pages = data?.query?.pages;
    if (!pages || typeof pages !== "object") return null;

    for (const page of Object.values(pages) as Array<{
      pageimage?: string;
      thumbnail?: { source?: string };
    }>) {
      const fuente = page?.thumbnail?.source;
      const nombreArchivo = page?.pageimage ?? "";
      if (fuente && pareceLogoDeCompeticion(fuente, nombreArchivo)) {
        return fuente;
      }
    }
    return null;
  } catch {
    return null;
  }
}

async function resolverEscudoReal(
  nombreEquipo: string,
): Promise<string | null> {
  const sportsDbBadge = await obtenerUrlEscudoApi(nombreEquipo);
  if (sportsDbBadge) return sportsDbBadge;

  const limpio = nombreEquipo.trim();
  if (!limpio) return null;

  return (
    (await buscarImagenWikipedia(`${limpio} escudo club`, "es", 240, false)) ??
    (await buscarImagenWikipedia(`${limpio} crest`, "en", 240, false)) ??
    (await buscarImagenWikipedia(`${limpio} F.C.`, "en", 240, false))
  );
}

async function resolverEstadioReal(
  nombreEquipo: string,
  nombreEstadio?: string,
): Promise<string | null> {
  const estadio = nombreEstadio?.trim();
  const equipo = nombreEquipo.trim();

  if (estadio) {
    const sinPrefijo = estadio.replace(/^estadio\s+/i, "").trim();
    const consultaEs = /^estadio\b/i.test(estadio)
      ? estadio
      : `Estadio ${estadio}`;

    const porEstadio =
      (await buscarImagenWikipedia(`${sinPrefijo} stadium`, "en", 800, true)) ??
      (await buscarImagenWikipedia(consultaEs, "es", 800, true)) ??
      (await buscarArchivoEnCommons(`${sinPrefijo} stadium`, 800)) ??
      (await buscarArchivoEnCommons(consultaEs, 800)) ??
      (await buscarImagenWikipedia(estadio, "es", 800, true)) ??
      (await buscarImagenWikipedia(estadio, "en", 800, true));

    if (porEstadio) return porEstadio;
  }

  if (equipo) {
    return (
      (await buscarImagenWikipedia(`${equipo} stadium`, "en", 800, true)) ??
      (await buscarImagenWikipedia(`Estadio ${equipo}`, "es", 800, true)) ??
      (await buscarArchivoEnCommons(`${equipo} stadium`, 800))
    );
  }

  return null;
}

export async function obtenerMediaClubApi(
  nombreEquipo: string,
  nombreEstadio?: string,
  escudoUrlManual?: string,
  estadioUrlManual?: string,
): Promise<InfoClubMediaApi> {
  const clave = `${claveEquipo(nombreEquipo)}|${claveEquipo(
    nombreEstadio ?? "",
  )}|${escudoUrlManual ?? ""}|${estadioUrlManual ?? ""}`;

  if (cacheMediaClub.has(clave)) {
    return cacheMediaClub.get(clave)!;
  }

  const storageKey = `club_media_v7_${clave}`;
  const guardado = localStorage.getItem(storageKey);
  if (guardado) {
    try {
      const parsed = JSON.parse(guardado) as InfoClubMediaApi;
      if (parsed.escudoUrl || parsed.estadioUrl) {
        cacheMediaClub.set(clave, parsed);
        return parsed;
      }
    } catch {
      localStorage.removeItem(storageKey);
    }
  }

  if (peticionMediaEnCurso.has(clave)) {
    return peticionMediaEnCurso.get(clave)!;
  }

  const promesa = (async (): Promise<InfoClubMediaApi> => {
    try {
      const [escudoResuelto, estadioResuelto] = await Promise.all([
        escudoUrlManual?.trim()
          ? Promise.resolve(escudoUrlManual.trim())
          : resolverEscudoReal(nombreEquipo),
        estadioUrlManual?.trim()
          ? Promise.resolve(estadioUrlManual.trim())
          : resolverEstadioReal(nombreEquipo, nombreEstadio),
      ]);

      const resultado: InfoClubMediaApi = {
        nombreOficial: nombreEquipo.trim() || "Club",
        escudoUrl: escudoResuelto || generarEscudoSvgDataUrl(nombreEquipo),
        nombreEstadio:
          nombreEstadio?.trim() ||
          `Estadio de ${nombreEquipo.trim() || "Club"}`,
        estadioUrl:
          estadioResuelto ||
          generarEstadioSvgDataUrl(nombreEquipo, nombreEstadio),
      };

      cacheMediaClub.set(clave, resultado);
      if (escudoResuelto || estadioResuelto) {
        localStorage.setItem(storageKey, JSON.stringify(resultado));
      }
      return resultado;
    } finally {
      peticionMediaEnCurso.delete(clave);
    }
  })();

  peticionMediaEnCurso.set(clave, promesa);
  return promesa;
}

export async function obtenerEstadioApi(
  nombreEquipo: string,
  nombreEstadio?: string,
  estadioUrlManual?: string,
): Promise<InfoEstadioApi> {
  const media = await obtenerMediaClubApi(
    nombreEquipo,
    nombreEstadio,
    undefined,
    estadioUrlManual,
  );
  return {
    nombreEstadio: media.nombreEstadio,
    imagenUrl: media.estadioUrl,
  };
}

function mapearPosicionJugador(raw?: string | null): PosicionJugador {
  const p = sinTildes(raw ?? "");
  if (
    p === "gk" ||
    p.includes("portero") ||
    p.includes("goalkeeper") ||
    p.includes("keeper")
  ) {
    return "Portero";
  }
  if (
    p === "df" ||
    p.includes("defensa") ||
    p.includes("defender") ||
    p.includes("back")
  ) {
    return "Defensa";
  }
  if (
    p === "mf" ||
    p.includes("centro") ||
    p.includes("medio") ||
    p.includes("midfield")
  ) {
    return "Centrocampista";
  }
  return "Delantero";
}

function esFotoValidaJugador(url?: string | null): boolean {
  if (!url) return false;
  const u = sinTildes(url);
  if (
    u.includes("flag") ||
    u.includes("bandera") ||
    u.includes("map") ||
    u.includes("logo") ||
    u.includes("crest") ||
    u.includes("icon") ||
    u.endsWith(".svg") ||
    u.includes(".svg/")
  ) {
    return false;
  }
  return true;
}

export async function obtenerFotoJugadorApi(
  nombreJugador: string,
): Promise<string | null> {
  const clave = claveEquipo(nombreJugador);
  if (!clave) return null;

  if (cacheFotosJugadores.has(clave)) {
    return cacheFotosJugadores.get(clave) ?? null;
  }

  const storageKey = `foto_jug_v1_${clave}`;
  const guardado = localStorage.getItem(storageKey);
  if (guardado !== null) {
    const val = guardado === "" ? null : guardado;
    cacheFotosJugadores.set(clave, val);
    return val;
  }

  try {
    const urlTsdb = `https://www.thesportsdb.com/api/v1/json/123/searchplayers.php?p=${encodeURIComponent(
      nombreJugador.trim(),
    )}`;
    const resTsdb = await fetch(urlTsdb);
    if (resTsdb.ok) {
      const dataTsdb = await resTsdb.json();
      const players: Array<{
        strCutout?: string | null;
        strThumb?: string | null;
        strSport?: string;
      }> = Array.isArray(dataTsdb?.player) ? dataTsdb.player : [];
      const futbolista =
        players.find(
          (p) => p.strSport === "Soccer" && (p.strCutout || p.strThumb),
        ) ?? players.find((p) => Boolean(p.strCutout || p.strThumb));
      const fotoTsdb = futbolista?.strCutout || futbolista?.strThumb || null;
      if (esFotoValidaJugador(fotoTsdb)) {
        cacheFotosJugadores.set(clave, fotoTsdb);
        localStorage.setItem(storageKey, fotoTsdb!);
        return fotoTsdb;
      }
    }
  } catch {
    // Continuar con Wikipedia
  }

  const fotoWiki =
    (await buscarImagenWikipedia(
      `${nombreJugador.trim()} footballer`,
      "en",
      160,
      false,
    )) ??
    (await buscarImagenWikipedia(
      `${nombreJugador.trim()} futbolista`,
      "es",
      160,
      false,
    ));

  const limpia = esFotoValidaJugador(fotoWiki) ? fotoWiki : null;
  cacheFotosJugadores.set(clave, limpia);
  localStorage.setItem(storageKey, limpia ?? "");
  return limpia;
}

function generarVariantesNombreClub(nombreEquipo: string): string[] {
  const base = nombreEquipo.trim();
  if (!base) return [];

  const sinSufijos = base
    .replace(/\b(f\.?c\.?|c\.?f\.?|s\.?a\.?d\.?|s\.?c\.?)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  return Array.from(
    new Set(
      [
        base,
        sinSufijos,
        `${sinSufijos} F.C.`,
        `${sinSufijos} CF`,
        `${sinSufijos} club de fútbol`,
      ].filter(Boolean),
    ),
  );
}

async function obtenerPlantillaDesdeWikipediaFlexible(
  nombreEquipo: string,
  idioma: "en" | "es",
  temporada: string,
): Promise<Jugador[]> {
  const variantes = generarVariantesNombreClub(nombreEquipo);

  for (const variante of variantes) {
    try {
      const searchUrl = `https://${idioma}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        variante,
      )}&srlimit=2&origin=*&format=json`;

      const resSearch = await fetch(searchUrl);
      if (!resSearch.ok) continue;
      const dataSearch = await resSearch.json();
      const pageTitle: string | undefined =
        dataSearch?.query?.search?.[0]?.title;
      if (!pageTitle) continue;

      const parseUrl = `https://${idioma}.wikipedia.org/w/api.php?action=parse&page=${encodeURIComponent(
        pageTitle,
      )}&prop=text&origin=*&format=json`;

      const resParse = await fetch(parseUrl);
      if (!resParse.ok) continue;
      const dataParse = await resParse.json();
      const html: string | undefined = dataParse?.parse?.text?.["*"];
      if (!html) continue;

      const parser = new DOMParser();
      const doc = parser.parseFromString(html, "text/html");

      let filas = Array.from(doc.querySelectorAll("tr.vcard.agent, tr.agent"));

      if (filas.length === 0) {
        const tablas = Array.from(doc.querySelectorAll("table.wikitable"));
        for (const tabla of tablas) {
          const textoTabla = sinTildes(tabla.textContent ?? "");
          if (
            textoTabla.includes("portero") ||
            textoTabla.includes("goalkeeper") ||
            textoTabla.includes("defensa") ||
            textoTabla.includes("centrocampista") ||
            textoTabla.includes("delantero")
          ) {
            filas = Array.from(tabla.querySelectorAll("tbody tr")).slice(1);
            if (filas.length >= 4) break;
          }
        }
      }

      const jugadores: Jugador[] = [];
      const vistos = new Set<string>();

      for (const fila of filas) {
        const celdas = Array.from(fila.querySelectorAll("td, th"));
        if (celdas.length < 2) continue;

        const textoDorsal = (celdas[0]?.textContent ?? "").trim();
        const dorsalNum = Number(textoDorsal.replace(/\D/g, ""));

        const enlaceNombre =
          fila.querySelector(".fn a") ??
          fila.querySelector("td a") ??
          celdas[celdas.length - 1]?.querySelector("a");

        const nombre = (
          enlaceNombre?.textContent ??
          celdas[celdas.length - 1]?.textContent ??
          ""
        )
          .replace(/\[.*?\]/g, "")
          .replace(/\(.*?\)/g, "")
          .trim();

        if (
          !nombre ||
          nombre.length < 3 ||
          /^(jugador|player|nombre|name|dorsal|no\.|pos\.|posicion|posición|pais|país|nacionalidad)$/i.test(
            sinTildes(nombre),
          ) ||
          vistos.has(nombre.toLowerCase())
        ) {
          continue;
        }

        let posRaw = fila.textContent ?? "";
        for (const celda of celdas) {
          const t = (celda.textContent ?? "").trim();
          if (/^(GK|DF|MF|FW|POR|DEF|MED|DEL)$/i.test(t)) {
            posRaw = t;
            break;
          }
        }

        const banderaImg = fila.querySelector("img[alt]");
        const nacionalidad =
          banderaImg?.getAttribute("alt")?.trim() || undefined;
        const posicion = mapearPosicionJugador(posRaw);

        vistos.add(nombre.toLowerCase());
        jugadores.push({
          id: `wiki-${claveEquipo(nombreEquipo)}-${jugadores.length + 1}`,
          nombre,
          dorsal:
            Number.isFinite(dorsalNum) && dorsalNum > 0 && dorsalNum <= 99
              ? dorsalNum
              : undefined,
          posicion,
          nacionalidad,
          estadisticas: estadisticasVaciasTemporada(temporada),
        });

        if (jugadores.length >= 26) break;
      }

      if (jugadores.length > 0) {
        return jugadores;
      }
    } catch {
      continue;
    }
  }

  return [];
}

async function obtenerPlantillaDesdeTheSportsDbFlexible(
  nombreEquipo: string,
  temporada: string,
): Promise<Jugador[]> {
  const variantes = generarVariantesNombreClub(nombreEquipo);

  for (const variante of variantes) {
    try {
      const resTeam = await fetch(
        `https://www.thesportsdb.com/api/v1/json/123/searchteams.php?t=${encodeURIComponent(
          variante,
        )}`,
      );
      if (!resTeam.ok) continue;
      const dataTeam = await resTeam.json();
      const teams: Array<{ idTeam?: string; strSport?: string }> =
        Array.isArray(dataTeam?.teams) ? dataTeam.teams : [];
      const club =
        teams.find((t) => t.strSport === "Soccer" && t.idTeam) ?? teams[0];
      if (!club?.idTeam) continue;

      const resPlayers = await fetch(
        `https://www.thesportsdb.com/api/v1/json/123/lookup_all_players.php?id=${encodeURIComponent(
          club.idTeam,
        )}`,
      );
      if (!resPlayers.ok) continue;
      const dataPlayers = await resPlayers.json();
      const raw: Array<{
        idPlayer?: string;
        strPlayer?: string;
        strPosition?: string;
        strNationality?: string;
        strNumber?: string | null;
        strCutout?: string | null;
        strThumb?: string | null;
      }> = Array.isArray(dataPlayers?.player) ? dataPlayers.player : [];

      const mapeados = raw
        .filter((p) => Boolean(p.strPlayer))
        .slice(0, 26)
        .map((p, idx) => {
          const nombre = p.strPlayer!.trim();
          const posicion = mapearPosicionJugador(p.strPosition);
          const num = p.strNumber ? Number(p.strNumber) : NaN;
          const foto = p.strCutout || p.strThumb || undefined;
          return {
            id: p.idPlayer ?? `tsdb-${idx}`,
            nombre,
            dorsal: Number.isFinite(num) && num > 0 ? num : undefined,
            posicion,
            nacionalidad: p.strNationality || undefined,
            fotoUrl: esFotoValidaJugador(foto) ? foto : undefined,
            estadisticas: estadisticasVaciasTemporada(temporada),
          };
        });

      if (mapeados.length > 0) {
        return mapeados;
      }
    } catch {
      continue;
    }
  }

  return [];
}

async function enriquecerFotosPlantilla(
  jugadores: Jugador[],
): Promise<Jugador[]> {
  return Promise.all(
    jugadores.map(async (jug) => {
      if (jug.fotoUrl && esFotoValidaJugador(jug.fotoUrl)) {
        return jug;
      }
      const foto = await obtenerFotoJugadorApi(jug.nombre);
      return foto ? { ...jug, fotoUrl: foto } : jug;
    }),
  );
}

interface RegistroEstadisticaApi {
  jugador?: string;
  player?: string;
  partidos?: number;
  appearances?: number;
  goles?: number;
  goals?: number;
  asistencias?: number;
  assists?: number;
  minutos?: number;
  minutes?: number;
  tarjetasAmarillas?: number;
  amarillas?: number;
  yellowCards?: number;
  tarjetasRojas?: number;
  rojas?: number;
  redCards?: number;
}

async function obtenerEstadisticasTemporadaEnCurso(
  nombreEquipo: string,
  jugadores: Jugador[],
  temporada: string,
): Promise<Jugador[]> {
  const endpoint = (
    import.meta.env.VITE_SEASON_STATS_URL as string | undefined
  )?.trim();
  const apiKey = (
    import.meta.env.VITE_SEASON_STATS_API_KEY as string | undefined
  )?.trim();

  if (!endpoint || !apiKey) {
    return jugadores.map((j) => ({
      ...j,
      estadisticas: {
        ...estadisticasVaciasTemporada(temporada),
        ...(j.estadisticas ?? {}),
        temporada,
      },
    }));
  }

  try {
    const anioTemporadaInicio = temporada.split("/")[0] || "2026";
    const url = `${endpoint}?club=${encodeURIComponent(
      nombreEquipo,
    )}&season=${encodeURIComponent(anioTemporadaInicio)}`;

    const res = await fetch(url, {
      headers: {
        "x-apisports-key": apiKey,
      },
    });
    if (!res.ok) {
      return jugadores;
    }

    const payload = await res.json();
    const registros: RegistroEstadisticaApi[] = Array.isArray(
      payload?.jugadores,
    )
      ? payload.jugadores
      : Array.isArray(payload?.players)
        ? payload.players
        : [];

    const porNombre = new Map<string, RegistroEstadisticaApi>();
    for (const r of registros) {
      const nombreRef = r.jugador ?? r.player;
      if (nombreRef) {
        porNombre.set(sinTildes(nombreRef), r);
      }
    }

    const horaActual = new Date().toLocaleTimeString("es-ES", {
      hour: "2-digit",
      minute: "2-digit",
    });

    return jugadores.map((j) => {
      const match = porNombre.get(sinTildes(j.nombre));
      if (!match) {
        return {
          ...j,
          estadisticas: {
            ...estadisticasVaciasTemporada(temporada),
            ...(j.estadisticas ?? {}),
            temporada,
          },
        };
      }

      const partidos = Number(match.partidos ?? match.appearances ?? 0) || 0;
      const goles = Number(match.goles ?? match.goals ?? 0) || 0;
      const asistencias = Number(match.asistencias ?? match.assists ?? 0) || 0;
      const minutos = Number(match.minutos ?? match.minutes ?? 0) || 0;
      const tarjetasAmarillas =
        Number(
          match.tarjetasAmarillas ?? match.amarillas ?? match.yellowCards ?? 0,
        ) || 0;
      const tarjetasRojas =
        Number(match.tarjetasRojas ?? match.rojas ?? match.redCards ?? 0) || 0;

      return {
        ...j,
        estadisticas: {
          temporada,
          partidos,
          goles,
          asistencias,
          minutos,
          tarjetasAmarillas,
          tarjetasRojas,
          actualizadoEn: horaActual,
        },
      };
    });
  } catch {
    return jugadores;
  }
}

export async function obtenerJugadoresApi(
  nombreEquipo: string,
  forzarActualizacion = false,
): Promise<Jugador[]> {
  const clave = claveEquipo(nombreEquipo);
  if (!clave) return [];

  const temporadaActual = obtenerTemporadaActual();

  if (!forzarActualizacion && cacheJugadores.has(clave)) {
    return cacheJugadores.get(clave)!;
  }

  const storageKey = `plantilla_api_v5_${clave}_${temporadaActual}`;
  if (!forzarActualizacion) {
    const guardado = localStorage.getItem(storageKey);
    if (guardado) {
      try {
        const parsed = JSON.parse(guardado) as Jugador[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          cacheJugadores.set(clave, parsed);
          return parsed;
        }
      } catch {
        localStorage.removeItem(storageKey);
      }
    }
  }

  if (peticionJugadoresEnCurso.has(clave)) {
    return peticionJugadoresEnCurso.get(clave)!;
  }

  const promesa = (async (): Promise<Jugador[]> => {
    try {
      let lista = await obtenerPlantillaDesdeWikipediaFlexible(
        nombreEquipo,
        "en",
        temporadaActual,
      );
      if (lista.length === 0) {
        lista = await obtenerPlantillaDesdeWikipediaFlexible(
          nombreEquipo,
          "es",
          temporadaActual,
        );
      }
      if (lista.length === 0) {
        lista = await obtenerPlantillaDesdeTheSportsDbFlexible(
          nombreEquipo,
          temporadaActual,
        );
      }

      if (lista.length > 0) {
        lista = await enriquecerFotosPlantilla(lista);
        lista = await obtenerEstadisticasTemporadaEnCurso(
          nombreEquipo,
          lista,
          temporadaActual,
        );
        cacheJugadores.set(clave, lista);
        localStorage.setItem(storageKey, JSON.stringify(lista));
      }
      return lista;
    } finally {
      peticionJugadoresEnCurso.delete(clave);
    }
  })();

  peticionJugadoresEnCurso.set(clave, promesa);
  return promesa;
}

export async function actualizarEstadisticasPlantilla(
  nombreEquipo: string,
  jugadoresActuales: Jugador[],
): Promise<Jugador[]> {
  const temporadaActual = obtenerTemporadaActual();
  return obtenerEstadisticasTemporadaEnCurso(
    nombreEquipo,
    jugadoresActuales,
    temporadaActual,
  );
}

export function generarLogoCompeticionSvgDataUrl(
  nombreCompeticion: string,
): string {
  const limpio = nombreCompeticion.trim() || "Torneo";
  const palabras = limpio.split(/\s+/).filter(Boolean);
  const siglas =
    palabras.length >= 2
      ? `${palabras[0][0]}${palabras[1][0]}`.toUpperCase()
      : limpio.slice(0, 3).toUpperCase();

  let hash = 0;
  for (let i = 0; i < limpio.length; i++) {
    hash = limpio.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue = Math.abs(hash) % 360;
  const color1 = `hsl(${hue}, 52%, 28%)`;
  const color2 = `hsl(${(hue + 45) % 360}, 65%, 44%)`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
    <defs>
      <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${color1}"/>
        <stop offset="100%" stop-color="${color2}"/>
      </linearGradient>
    </defs>
    <circle cx="64" cy="64" r="56" fill="url(#lg)" stroke="#F6F4EF" stroke-width="5"/>
    <text x="64" y="73" text-anchor="middle" fill="#FFFFFF" font-family="system-ui, -apple-system, sans-serif" font-size="34" font-weight="800" letter-spacing="1.5">${siglas}</text>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

async function obtenerLogoCompeticionDesdeApiPago(
  nombreCompeticion: string,
  paisCompeticion?: string,
): Promise<string | null> {
  const baseUrl = (
    import.meta.env.VITE_SPORTS_API_URL as string | undefined
  )?.trim();
  const apiKey = (
    import.meta.env.VITE_SEASON_STATS_API_KEY as string | undefined
  )?.trim();

  if (!baseUrl || !apiKey) return null;

  try {
    const params = new URLSearchParams({ search: nombreCompeticion.trim() });
    if (paisCompeticion?.trim()) {
      params.set("country", paisCompeticion.trim());
    }
    const res = await fetch(
      `${baseUrl.replace(/\/$/, "")}/leagues?${params.toString()}`,
      {
        headers: { "x-apisports-key": apiKey },
      },
    );
    if (!res.ok) return null;
    const data = await res.json();
    const lista: Array<{ league?: { logo?: string | null } }> = Array.isArray(
      data?.response,
    )
      ? data.response
      : [];
    return lista[0]?.league?.logo ?? null;
  } catch {
    return null;
  }
}

export async function obtenerLogoCompeticionApi(
  nombreCompeticion: string,
  logoUrlManual?: string,
  paisCompeticion?: string,
): Promise<string> {
  if (logoUrlManual?.trim()) {
    return logoUrlManual.trim();
  }

  const clave = claveEquipo(nombreCompeticion);
  if (!clave) {
    return generarLogoCompeticionSvgDataUrl(nombreCompeticion);
  }

  if (cacheLogosCompeticion.has(clave)) {
    return cacheLogosCompeticion.get(clave)!;
  }

  const storageKey = `logo_comp_v2_${clave}`;
  const guardado = localStorage.getItem(storageKey);
  if (guardado) {
    cacheLogosCompeticion.set(clave, guardado);
    return guardado;
  }

  const logoPago = await obtenerLogoCompeticionDesdeApiPago(
    nombreCompeticion,
    paisCompeticion,
  );
  if (logoPago) {
    cacheLogosCompeticion.set(clave, logoPago);
    localStorage.setItem(storageKey, logoPago);
    return logoPago;
  }

  const norm = sinTildes(nombreCompeticion.trim());
  const alias = ALIAS_COMPETICIONES_WIKI[norm];

  const logoWikiDirecto =
    (alias?.es ? await buscarLogoEnFichaWikipedia(alias.es, "es") : null) ??
    (alias?.en ? await buscarLogoEnFichaWikipedia(alias.en, "en") : null) ??
    (await buscarLogoEnFichaWikipedia(nombreCompeticion.trim(), "es")) ??
    (await buscarLogoEnFichaWikipedia(nombreCompeticion.trim(), "en"));

  if (logoWikiDirecto) {
    cacheLogosCompeticion.set(clave, logoWikiDirecto);
    localStorage.setItem(storageKey, logoWikiDirecto);
    return logoWikiDirecto;
  }

  const fallbackSvg = generarLogoCompeticionSvgDataUrl(nombreCompeticion);
  cacheLogosCompeticion.set(clave, fallbackSvg);
  localStorage.setItem(storageKey, fallbackSvg);
  return fallbackSvg;
}

export async function obtenerClubesCompeticionApi(
  nombreCompeticion: string,
  paisCompeticion?: string,
): Promise<ClubCompeticionApi[]> {
  const clave = `${claveEquipo(nombreCompeticion)}|${claveEquipo(
    paisCompeticion ?? "",
  )}`;
  if (!claveEquipo(nombreCompeticion)) return [];

  if (cacheClubesCompeticion.has(clave)) {
    return cacheClubesCompeticion.get(clave)!;
  }

  const storageKey = `clubes_comp_v1_${clave}`;
  const guardado = localStorage.getItem(storageKey);
  if (guardado) {
    try {
      const parsed = JSON.parse(guardado) as ClubCompeticionApi[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        cacheClubesCompeticion.set(clave, parsed);
        return parsed;
      }
    } catch {
      localStorage.removeItem(storageKey);
    }
  }

  try {
    const consulta = paisCompeticion?.trim()
      ? `${nombreCompeticion.trim()} ${paisCompeticion.trim()}`
      : nombreCompeticion.trim();

    const res = await fetch(
      `https://www.thesportsdb.com/api/v1/json/123/search_all_teams.php?l=${encodeURIComponent(
        consulta,
      )}`,
    );

    if (res.ok) {
      const data = await res.json();
      const teams: Array<{
        strTeam?: string;
        strLocation?: string | null;
        strCountry?: string | null;
        strStadium?: string | null;
        intFormedYear?: string | null;
        strBadge?: string | null;
        strSport?: string;
      }> = Array.isArray(data?.teams) ? data.teams : [];

      const clubes = teams
        .filter((t) => t.strSport === "Soccer" && Boolean(t.strTeam))
        .slice(0, 24)
        .map((t) => {
          const anio = t.intFormedYear ? Number(t.intFormedYear) : NaN;
          return {
            nombre: t.strTeam!.trim(),
            ciudad: t.strLocation?.trim() || undefined,
            pais: t.strCountry?.trim() || paisCompeticion?.trim() || undefined,
            estadio: t.strStadium?.trim() || undefined,
            fechaFundacion:
              Number.isFinite(anio) && anio > 1800 && anio <= 2026
                ? anio
                : undefined,
            escudoUrl: t.strBadge?.trim() || undefined,
          };
        });

      if (clubes.length > 0) {
        cacheClubesCompeticion.set(clave, clubes);
        localStorage.setItem(storageKey, JSON.stringify(clubes));
        return clubes;
      }
    }
  } catch {
    // Devolver vacío si falla la consulta
  }

  return [];
}
