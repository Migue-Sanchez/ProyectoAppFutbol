import type {
  Competicion, Equipo, IdEntidad, NuevaCompeticion, NuevoEquipo,
  Temporada, TemporadaParticipante, NuevaTemporada, NuevoTemporadaParticipante,
} from "../types/Competicion";

/** URL del backend. En desarrollo puede apuntar a JSON Server. */
const BASE_URL =
  (import.meta.env.VITE_API_URL as string | undefined)?.trim() ||
  "http://localhost:3000";

async function comprobarRespuesta<T>(res: Response, recurso: string): Promise<T> {
  if (!res.ok) {
    const detalle = await res.text().catch(() => "");
    throw new Error(
      `Error en ${recurso} (HTTP ${res.status})${detalle ? `: ${detalle}` : ""}`,
    );
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

function crearClienteRecurso<T, TNuevo>(recurso: string) {
  const url = `${BASE_URL.replace(/\/$/, "")}/${recurso}`;
  return {
    async getAll(signal?: AbortSignal): Promise<T[]> {
      return comprobarRespuesta<T[]>(await fetch(url, { signal }), recurso);
    },
    async getById(id: IdEntidad, signal?: AbortSignal): Promise<T> {
      return comprobarRespuesta<T>(await fetch(`${url}/${encodeURIComponent(String(id))}`, { signal }), recurso);
    },
    async create(datos: TNuevo): Promise<T> {
      return comprobarRespuesta<T>(await fetch(url, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      }), recurso);
    },
    async update(id: IdEntidad, datos: Partial<TNuevo>): Promise<T> {
      return comprobarRespuesta<T>(await fetch(`${url}/${encodeURIComponent(String(id))}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      }), recurso);
    },
    async remove(id: IdEntidad): Promise<void> {
      const res = await fetch(`${url}/${encodeURIComponent(String(id))}`, { method: "DELETE" });
      if (!res.ok) await comprobarRespuesta<void>(res, recurso);
    },
  };
}

export const competicionesApi = crearClienteRecurso<Competicion, NuevaCompeticion>("competiciones");
export const equiposApi = crearClienteRecurso<Equipo, NuevoEquipo>("equipos");

export const temporadasApi = crearClienteRecurso<Temporada, NuevaTemporada>("temporadas");
export const temporadaParticipantesApi = crearClienteRecurso<TemporadaParticipante, NuevoTemporadaParticipante>("temporadaParticipantes");
