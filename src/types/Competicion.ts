export type IdEntidad = string | number;

export type TipoCompeticion =
  | "liga"
  | "copa"
  | "supercopa"
  | "torneo_internacional"
  | "eliminatoria";

export const TIPOS_COMPETICION: TipoCompeticion[] = [
  "liga",
  "copa",
  "supercopa",
  "torneo_internacional",
  "eliminatoria",
];

export const ETIQUETAS_TIPO: Record<TipoCompeticion, string> = {
  liga: "Liga regular",
  copa: "Copa nacional",
  supercopa: "Supercopa",
  torneo_internacional: "Torneo internacional",
  eliminatoria: "Eliminatoria directa",
};

export interface Competicion {
  id: IdEntidad;
  nombre: string;
  pais: string;
  confederacion?: string;
  anioFundacion: number;
  numeroEquipos?: number;
  tipo: TipoCompeticion;
  activa: boolean;
  logoUrl?: string;
  ultimoCampeon?: string;
  notas?: string;
  caracteristicas?: string[];
  equiposParticipantes?: string[];
}

export type NuevaCompeticion = Omit<Competicion, "id">;

export type PosicionJugador =
  | "Portero"
  | "Defensa"
  | "Centrocampista"
  | "Delantero";

export const POSICIONES_JUGADOR: PosicionJugador[] = [
  "Portero",
  "Defensa",
  "Centrocampista",
  "Delantero",
];

export interface EstadisticasJugador {
  temporada: string;
  partidos: number;
  goles: number;
  asistencias: number;
  minutos: number;
  tarjetasAmarillas: number;
  tarjetasRojas: number;
  actualizadoEn?: string;
}

export interface Jugador {
  id: string;
  nombre: string;
  dorsal?: number;
  posicion: PosicionJugador;
  nacionalidad?: string;
  fotoUrl?: string;
  estadisticas?: EstadisticasJugador;
}

export interface Equipo {
  id: IdEntidad;
  nombre: string;
  ciudad: string;
  pais: string;
  estadio: string;
  fechaFuncadion: number;
  activo: boolean;
  escudoUrl?: string;
  estadioUrl?: string;
  competicionId?: IdEntidad;
  competicionesIds?: IdEntidad[];
  jugadores?: Jugador[];
}

export type NuevoEquipo = Omit<Equipo, "id">;

export interface ClubCompeticionApi {
  nombre: string;
  ciudad?: string;
  pais?: string;
  estadio?: string;
  fechaFundacion?: number;
  escudoUrl?: string;
}

export interface InfoEstadioApi {
  nombreEstadio?: string | null;
  imagenUrl?: string | null;
}
