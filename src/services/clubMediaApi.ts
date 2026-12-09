import type { InfoEstadioApi, Jugador } from "../types/Competicion";

export interface InfoClubMediaApi {
  nombreOficial: string;
  escudoUrl: string | null;
  nombreEstadio: string;
  estadioUrl: string | null;
}

const cacheEscudos = new Map<string, string | null>();
const peticionEscudoEnCurso = new Map<string, Promise<string | null>>();

const cacheMediaClub = new Map<string, InfoClubMediaApi>();
const peticionMediaEnCurso = new Map<string, Promise<InfoClubMediaApi>>();
const cacheJugadores = new Map<string, Jugador[]>();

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

export async function obtenerJugadoresApi(
  nombreEquipo: string,
): Promise<Jugador[]> {
  const clave = claveEquipo(nombreEquipo);
  if (!clave) return [];

  if (cacheJugadores.has(clave)) {
    return cacheJugadores.get(clave)!;
  }

  const storageKey = `jugadores_manual_v1_${clave}`;
  const guardado = localStorage.getItem(storageKey);
  if (guardado) {
    try {
      const parsed = JSON.parse(guardado) as Jugador[];
      if (Array.isArray(parsed)) {
        cacheJugadores.set(clave, parsed);
        return parsed;
      }
    } catch {
      localStorage.removeItem(storageKey);
    }
  }

  return [];
}
