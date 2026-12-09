const cacheEscudos = new Map<string, string | null>();
const peticionEnCurso = new Map<string, Promise<string | null>>();

function claveEquipo(nombre: string): string {
  return nombre.trim().toLowerCase();
}

export async function obtenerUrlEscudoApi(
  nombreEquipo: string,
): Promise<string | null> {
  const clave = claveEquipo(nombreEquipo);
  if (!clave) return null;

  if (cacheEscudos.has(clave)) {
    return cacheEscudos.get(clave) ?? null;
  }

  const storageKey = `escudo_api_${clave}`;
  const guardado = localStorage.getItem(storageKey);
  if (guardado !== null) {
    const valor = guardado === "" ? null : guardado;
    cacheEscudos.set(clave, valor);
    return valor;
  }

  if (peticionEnCurso.has(clave)) {
    return peticionEnCurso.get(clave)!;
  }

  const promesa = (async () => {
    try {
      const url = `https://www.thesportsdb.com/api/v1/json/123/searchteams.php?t=${encodeURIComponent(nombreEquipo.trim())}`;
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
      peticionEnCurso.delete(clave);
    }
  })();

  peticionEnCurso.set(clave, promesa);
  return promesa;
}
