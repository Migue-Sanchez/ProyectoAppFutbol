export type IdEntidad = string | number;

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

export type TipoCompeticion =
  | "liga"
  | "copa"
  | "supercopa"
  | "torneo_internacional"
  | "torneo_selecciones"
  | "clasificatorio_selecciones"
  | "eliminatoria";

export type AmbitoCompeticion = "clubes" | "selecciones";

export type CategoriaEquipo = "club" | "seleccion";

/** Regiones geográficas ampliables para competiciones de clubes. */
export type RegionFutbol =
  | "Europa"
  | "Sudamerica"
  | "Norteamerica"
  | "Centroamerica"
  | "Asia"
  | "Africa"
  | "Oceania"
  | "Mundial";

export type ConfederacionFutbol =
  | "UEFA"
  | "CONMEBOL"
  | "CONCACAF"
  | "AFC"
  | "CAF"
  | "OFC"
  | "FIFA";

/** Identifica si un dato procede de una edición manual o de un proveedor externo. */
export type OrigenDato = "manual" | "api";

export interface Temporada {
  id: IdEntidad;
  competicionId: IdEntidad;
  nombre: string; // Ej.: 2026/27 o 2026
  anioInicio: number;
  anioFin?: number;
  activa: boolean;
  proveedorId?: string | number;
  origen: OrigenDato;
  clasificacionImportada?: FilaClasificacionEquipo[];
  calendario?: PartidoCalendario[];
  eliminatorias?: EliminatoriaCuadro[];
  estadisticasJugadores?: RegistroEstadisticaTemporada[];
}

/** Relación entre un equipo y una edición concreta de una competición. */
export interface TemporadaParticipante {
  id: IdEntidad;
  temporadaId: IdEntidad;
  equipoId: IdEntidad;
  /** Identificador del equipo en el proveedor, si existe. */
  proveedorId?: string | number;
  origen: OrigenDato;
}

export type NuevaTemporada = Omit<Temporada, "id">;
export type NuevoTemporadaParticipante = Omit<TemporadaParticipante, "id">;


export const TIPOS_COMPETICION: TipoCompeticion[] = [
  "liga",
  "copa",
  "supercopa",
  "torneo_internacional",
  "torneo_selecciones",
  "clasificatorio_selecciones",
  "eliminatoria",
];

export const ETIQUETAS_TIPO: Record<TipoCompeticion, string> = {
  liga: "Liga",
  copa: "Copa nacional",
  supercopa: "Supercopa",
  torneo_internacional: "Torneo internacional de clubes",
  torneo_selecciones: "Torneo de selecciones",
  clasificatorio_selecciones: "Clasificatorio de selecciones",
  eliminatoria: "Eliminatoria",
};

export interface EstadisticasJugador {
  /** Temporada a la que corresponden estas estadísticas, por ejemplo 2026/27. */
  temporada?: string;
  partidos?: number;
  goles?: number;
  asistencias?: number;
  minutos?: number;
  golesEncajados?: number;
  tarjetasAmarillas?: number;
  tarjetasRojas?: number;
}

export interface Jugador {
  id: IdEntidad;
  nombre: string;
  dorsal?: number;
  posicion: PosicionJugador;
  nacionalidad?: string;
  edad?: number;
  fotoUrl?: string;
  estadisticas?: EstadisticasJugador;
}

export interface PartidoCalendario {
  id: string;
  jornadaORonda: string;
  local: string;
  visitante: string;
  golesLocal?: number | null;
  golesVisitante?: number | null;
  fecha?: string;
  estado?: "programado" | "jugado";
}

export interface EliminatoriaCuadro {
  id: string;
  ronda: string;
  orden: number;
  equipoA: string;
  equipoB: string;
  golesA?: number | null;
  golesB?: number | null;
  ganador?: string;
}

export interface Competicion {
  id: IdEntidad;
  nombre: string;
  pais: string;
  confederacion?: ConfederacionFutbol | string;
  /** Solo para competiciones de clubes; no sustituye a la confederación. */
  region?: RegionFutbol;
  /** Identificador externo para sincronizar sin duplicar registros. */
  proveedorId?: string | number;
  origen?: OrigenDato;
  anioFundacion: number;
  numeroEquipos?: number;
  tipo: TipoCompeticion;
  ambito?: AmbitoCompeticion;
  activa: boolean;
  logoUrl?: string;
  ultimoCampeon?: string;
  maximoGoleadorActual?: string;
  notas?: string;
  caracteristicas?: string[];
  equiposParticipantes?: string[];
  clasificacionImportada?: FilaClasificacionEquipo[];
  calendario?: PartidoCalendario[];
  eliminatorias?: EliminatoriaCuadro[];
}

export type NuevaCompeticion = Omit<Competicion, "id">;

export interface Equipo {
  id: IdEntidad;
  nombre: string;
  categoria?: CategoriaEquipo;
  ciudad: string;
  pais: string;
  estadio: string;
  fechaFundacion?: number;
  fechaFuncadion?: number;
  activo: boolean;
  escudoUrl?: string;
  estadioUrl?: string;
  competicionId?: IdEntidad;
  competicionesIds?: IdEntidad[];
  proveedorId?: string | number;
  origen?: OrigenDato;
  jugadores?: Jugador[];
}

export type NuevoEquipo = Omit<Equipo, "id">;

/** Información del estadio recuperada por el servicio de recursos visuales. */
export interface InfoEstadioApi {
  nombreEstadio: string;
  estadioUrl: string | null;
}

export interface ClubCompeticionApi {
  proveedorId?: IdEntidad;
  nombre: string;
  pais?: string;
  ciudad?: string;
  estadio?: string;
  fechaFundacion?: number;
  escudoUrl?: string;
  estadioUrl?: string;
  esSeleccion?: boolean;
}

export interface FilaClasificacionEquipo {
  posicion: number;
  grupo?: string;
  club: string;
  pj: number;
  pg: number;
  pe: number;
  pp: number;
  gf: number;
  gc: number;
  dg: number;
  pts: number;
}

export interface FilaGoleadorCompeticion {
  jugadorId: IdEntidad;
  nombre: string;
  club: string;
  pj: number;
  goles: number;
  asistencias: number;
}

export interface FilaPorteroMenosGoleado {
  jugadorId: IdEntidad;
  nombre: string;
  club: string;
  pj: number;
  gc: number;
  ratioPartidosPorGol: number | null;
  golesPorPartido: number;
}

export interface FilaTarjetasCompeticion {
  jugadorId: IdEntidad;
  nombre: string;
  club: string;
  pj: number;
  ta: number;
  tr: number;
  totalTarjetas: number;
}

export interface RegistroEstadisticaTemporada {
  equipoId: IdEntidad;
  jugador: Jugador;
}
