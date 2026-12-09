// Identificador válido para registros de json-server (puede ser número o texto)
export type IdEntidad = number | string;

// Formatos disponibles para una competición
export type TipoCompeticion =
  | "liga"
  | "copa"
  | "continental"
  | "supercopa"
  | "selecciones"
  | "intercontinental"
  | "copaLiga";

// Modelo principal de una competición en la base de datos
export interface Competicion {
  id: IdEntidad;
  nombre: string;
  pais: string;
  anioFundacion: number;
  numeroEquipos?: number;
  tipo: TipoCompeticion;
  confederacion?: string;
  ultimoCampeon?: string;
  activa: boolean;
  notas?: string;
  caracteristicas?: string[];
  equiposParticipantes?: string[];
}

// Datos necesarios para crear o actualizar una competición (sin id)
export type NuevaCompeticion = Omit<Competicion, "id">;

export const TIPOS_COMPETICION: readonly TipoCompeticion[] = [
  "liga",
  "copa",
  "continental",
  "supercopa",
  "selecciones",
  "intercontinental",
  "copaLiga",
];

export const ETIQUETAS_TIPO: Record<TipoCompeticion, string> = {
  liga: "Liga Nacional",
  copa: "Copa Doméstica",
  continental: "Torneo Continental",
  supercopa: "Supercopa",
  selecciones: "Selecciones",
  intercontinental: "Intercontinental",
  copaLiga: "Copa de la liga",
};

// Demarcaciones disponibles para la plantilla
export type PosicionJugador =
  | "Portero"
  | "Defensa"
  | "Centrocampista"
  | "Delantero";

export const POSICIONES_JUGADOR: readonly PosicionJugador[] = [
  "Portero",
  "Defensa",
  "Centrocampista",
  "Delantero",
];

export interface Jugador {
  id: string;
  nombre: string;
  dorsal?: number;
  posicion: PosicionJugador;
  nacionalidad?: string;
}

export interface InfoEstadioApi {
  nombreEstadio?: string | null;
  imagenUrl: string | null;
}

// Modelo principal de un club / equipo
export interface Equipo {
  id: IdEntidad;
  nombre: string;
  ciudad: string;
  pais: string;
  fechaFuncadion: number;
  estadio: string;
  estadioUrl?: string;
  competicionesIds?: IdEntidad[];
  competicionId?: IdEntidad;
  activo: boolean;
  escudoUrl?: string;
  jugadores?: Jugador[];
}

export type NuevoEquipo = Omit<Equipo, "id">;
