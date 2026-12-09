import type {
  Competicion,
  Equipo,
  IdEntidad,
  NuevaCompeticion,
  NuevoEquipo,
} from "../types/Competicion";

// URL base donde corre json-server
const BASE_URL = "http://localhost:3000";

// Cliente genérico para operaciones CRUD sobre cualquier recurso del JSON
function crearClienteRecurso<T, TNuevo>(recurso: string) {
  const urlRecurso = `${BASE_URL}/${recurso}`;

  // Obtiene todos los registros
  async function getAll(signal?: AbortSignal): Promise<T[]> {
    const res = await fetch(urlRecurso, { signal });
    if (!res.ok) {
      throw new Error(`Error al cargar ${recurso} (HTTP ${res.status})`);
    }
    return (await res.json()) as T[];
  }

  // Crea un nuevo registro (POST)
  async function create(datos: TNuevo): Promise<T> {
    const res = await fetch(urlRecurso, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    });
    if (!res.ok) {
      throw new Error(`Error al crear en ${recurso} (HTTP ${res.status})`);
    }
    return (await res.json()) as T;
  }

  // Actualiza un registro existente por id (PUT)
  async function update(id: IdEntidad, datos: TNuevo): Promise<T> {
    const res = await fetch(`${urlRecurso}/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    });
    if (!res.ok) {
      throw new Error(`Error al actualizar en ${recurso} (HTTP ${res.status})`);
    }
    return (await res.json()) as T;
  }

  // Elimina un registro por id (DELETE)
  async function remove(id: IdEntidad): Promise<void> {
    const res = await fetch(`${urlRecurso}/${id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      throw new Error(`Error al eliminar en ${recurso} (HTTP ${res.status})`);
    }
  }

  return { getAll, create, update, remove };
}

// API activa de competiciones
export const competicionesApi = crearClienteRecurso<
  Competicion,
  NuevaCompeticion
>("competiciones");

// API preparada para futuras ampliaciones (equipos y nuevas tablas)
export const equiposApi = crearClienteRecurso<Equipo, NuevoEquipo>("equipos");
