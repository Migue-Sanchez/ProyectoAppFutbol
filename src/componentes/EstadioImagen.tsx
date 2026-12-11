import { useEffect, useState } from "react";

interface EstadioImagenProps {
  nombreEquipo: string;
  nombreEstadio: string;
  estadioUrlManual?: string;
  compacta?: boolean;
}

const cacheEstadios = new Map<string, string | null>();

const PALABRAS_PROHIBIDAS_URL = [
  "map",
  "mapa",
  "plano",
  "coat_of_arms",
  "escudo",
  "emblem",
  "logo",
  "flag",
  "bandera",
  "portrait",
  "metro",
  "station",
  "estacion",
  "subway",
  "underground",
  "railway",
  "train",
  ".svg",
];

const PALABRAS_DESCARTE_ARTICULO = [
  "estacion de metro",
  "estacion de ferrocarril",
  "estacion de tren",
  "estacion de cercanias",
  "metro station",
  "railway station",
  "train station",
  "underground station",
  "subway station",
  "parada de",
  "linea de metro",
  "red de metro",
  "nacido en",
  "fallecido en",
  "politico",
  "municipio de",
  "provincia de",
  "barrio de",
  "distrito de",
];

function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function esUrlSospechosa(url: string): boolean {
  const baja = normalizar(url);
  return PALABRAS_PROHIBIDAS_URL.some((p) => baja.includes(p));
}

function esArticuloDeEstadioValido(
  titulo: string,
  extracto: string,
  categorias: string[],
): boolean {
  const textoCombinado = normalizar(
    `${titulo} ${extracto} ${categorias.join(" ")}`,
  );

  // 1. Descartar estaciones de metro, tren, transporte, personas o lugares
  if (PALABRAS_DESCARTE_ARTICULO.some((p) => textoCombinado.includes(p))) {
    return false;
  }

  // 2. Exigir que alguna categoría de Wikipedia indique explícitamente que es un estadio
  const catsNorm = categorias.map(normalizar);
  const tieneCategoriaEstadio = catsNorm.some(
    (c) =>
      c.includes("estadios") ||
      c.includes("stadiums") ||
      c.includes("recintos deportivos") ||
      c.includes("sports venues"),
  );

  if (!tieneCategoriaEstadio) {
    return false;
  }

  // 3. Confirmar que el contenido habla de fútbol o deporte
  return (
    textoCombinado.includes("futbol") ||
    textoCombinado.includes("football") ||
    textoCombinado.includes("soccer") ||
    textoCombinado.includes("estadio") ||
    textoCombinado.includes("stadium")
  );
}

async function buscarEstadioValidado(
  nombreEquipo: string,
  nombreEstadio: string,
): Promise<string | null> {
  const estadioLimpio = nombreEstadio.trim();
  const equipoLimpio = nombreEquipo.trim();
  if (!estadioLimpio && !equipoLimpio) return null;

  const consultas: Array<{ lang: "es" | "en"; query: string }> = [];
  if (estadioLimpio) {
    consultas.push({ lang: "es", query: `Estadio ${estadioLimpio}` });
    consultas.push({ lang: "en", query: `${estadioLimpio} stadium` });
    consultas.push({ lang: "es", query: `${estadioLimpio} futbol` });
    consultas.push({ lang: "en", query: `${estadioLimpio} football stadium` });
  }
  if (equipoLimpio) {
    consultas.push({ lang: "es", query: `Estadio ${equipoLimpio}` });
    consultas.push({ lang: "en", query: `${equipoLimpio} stadium` });
  }

  for (const { lang, query } of consultas) {
    try {
      const searchUrl = `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        query,
      )}&srlimit=4&format=json&origin=*`;
      const resSearch = await fetch(searchUrl);
      if (!resSearch.ok) continue;

      const dataSearch = (await resSearch.json()) as {
        query?: { search?: Array<{ title?: string }> };
      };

      const titulos = (dataSearch.query?.search ?? [])
        .map((item) => item.title?.trim())
        .filter((t): t is string => Boolean(t));

      for (const titulo of titulos) {
        const tituloNorm = normalizar(titulo);
        if (
          tituloNorm.includes("estacion") ||
          tituloNorm.includes("station") ||
          tituloNorm.includes("metro")
        ) {
          continue;
        }

        const detailUrl = `https://${lang}.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(
          titulo,
        )}&prop=pageimages|extracts|categories&exintro=1&explaintext=1&pithumbsize=900&cllimit=20&format=json&origin=*`;
        const resDetail = await fetch(detailUrl);
        if (!resDetail.ok) continue;

        const dataDetail = (await resDetail.json()) as {
          query?: {
            pages?: Record<
              string,
              {
                title?: string;
                extract?: string;
                thumbnail?: { source?: string };
                categories?: Array<{ title?: string }>;
              }
            >;
          };
        };

        const pagina = Object.values(dataDetail.query?.pages ?? {})[0];
        if (!pagina) continue;

        const thumb = pagina.thumbnail?.source?.trim();
        if (!thumb || esUrlSospechosa(thumb)) continue;

        const cats = (pagina.categories ?? [])
          .map((c) => c.title ?? "")
          .filter(Boolean);

        if (
          esArticuloDeEstadioValido(
            pagina.title ?? titulo,
            pagina.extract ?? "",
            cats,
          )
        ) {
          return thumb;
        }
      }
    } catch {
      // Continuar con la siguiente consulta
    }
  }

  return null;
}

export function EstadioImagen({
  nombreEquipo,
  nombreEstadio,
  estadioUrlManual,
  compacta = false,
}: EstadioImagenProps) {
  const clave = `${nombreEquipo}::${nombreEstadio}`;
  const [urlImagen, setUrlImagen] = useState<string | null>(() => {
    if (estadioUrlManual?.trim()) return estadioUrlManual.trim();
    return cacheEstadios.get(clave) ?? null;
  });
  const [errorCarga, setErrorCarga] = useState(false);

  useEffect(() => {
    setErrorCarga(false);

    if (estadioUrlManual?.trim()) {
      setUrlImagen(estadioUrlManual.trim());
      return;
    }

    if (cacheEstadios.has(clave)) {
      setUrlImagen(cacheEstadios.get(clave) ?? null);
      return;
    }

    let cancelado = false;

    async function resolverImagen() {
      const encontrada = await buscarEstadioValidado(
        nombreEquipo,
        nombreEstadio,
      );
      if (!cancelado) {
        if (encontrada) cacheEstadios.set(clave, encontrada);
        setUrlImagen(encontrada);
      }
    }

    void resolverImagen();

    return () => {
      cancelado = true;
    };
  }, [clave, nombreEquipo, nombreEstadio, estadioUrlManual]);

  const alturaClase = compacta ? "h-36 sm:h-40" : "h-52 sm:h-64";

  return (
    <div
      className={`relative w-full ${alturaClase} rounded-xl overflow-hidden bg-[#143D32] border border-[#E2DDD2] select-none`}
    >
      {urlImagen && !errorCarga ? (
        <img
          src={urlImagen}
          alt={nombreEstadio}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => { cacheEstadios.delete(clave); setErrorCarga(true); }}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center px-4 text-center">
          <span className="text-xs sm:text-sm font-semibold text-white/90">
            {nombreEstadio}
          </span>
        </div>
      )}

      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-3 py-2 flex items-end justify-between gap-2">
        <span className="text-xs font-bold text-white truncate">
          {nombreEstadio}
        </span>
        <span className="text-[11px] font-medium text-white/80 shrink-0">
          Estadio
        </span>
      </div>
    </div>
  );
}
