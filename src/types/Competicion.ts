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

export interface PartidoCalendario {
  id: string;
  jornadaORonda: string;
  fecha?: string;
  local: string;
  visitante: string;
  golesLocal?: number | null;
  golesVisitante?: number | null;
  estado?: "programado" | "jugado" | "aplazado";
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
  confederacion?: string;
  anioFundacion: number;
  numeroEquipos?: number;
  tipo: TipoCompeticion;
  activa: boolean;
  logoUrl?: string;
  ultimoCampeon?: string;
  maximoGoleadorActual?: string;
  notas?: string;
  caracteristicas?: string[];
  equiposParticipantes?: string[];
  calendario?: PartidoCalendario[];
  eliminatorias?: EliminatoriaCuadro[];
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
  golesEncajados?: number;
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

export interface FilaClasificacionEquipo {
  posicion: number;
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
  jugadorId: string;
  nombre: string;
  club: string;
  pj: number;
  goles: number;
  asistencias: number;
}

export interface FilaPorteroMenosGoleado {
  jugadorId: string;
  nombre: string;
  club: string;
  pj: number;
  gc: number;
  ratioPartidosPorGol: number | null;
  golesPorPartido: number;
}

export interface FilaTarjetasCompeticion {
  jugadorId: string;
  nombre: string;
  club: string;
  pj: number;
  ta: number;
  tr: number;
  totalTarjetas: number;
}
