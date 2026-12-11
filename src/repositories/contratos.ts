import type {
  Competicion, Equipo, IdEntidad, NuevaCompeticion, NuevoEquipo,
  Temporada, TemporadaParticipante, NuevaTemporada, NuevoTemporadaParticipante,
} from "../types/Competicion";

/** Contrato independiente del proveedor de persistencia. */
export interface Repositorio<T, TNuevo> {
  listar(signal?: AbortSignal): Promise<T[]>;
  obtener(id: IdEntidad, signal?: AbortSignal): Promise<T>;
  crear(datos: TNuevo): Promise<T>;
  actualizar(id: IdEntidad, datos: Partial<TNuevo>): Promise<T>;
  eliminar(id: IdEntidad): Promise<void>;
}

export type RepositorioCompeticiones = Repositorio<Competicion, NuevaCompeticion>;
export type RepositorioEquipos = Repositorio<Equipo, NuevoEquipo>;

export type RepositorioTemporadas = Repositorio<Temporada, NuevaTemporada>;
export type RepositorioTemporadaParticipantes = Repositorio<TemporadaParticipante, NuevoTemporadaParticipante>;
