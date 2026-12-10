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
  partidos?: number;
  goles?: number;
  asistencias?: number;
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
  confederacion?: string;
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
