import type { Competicion, Equipo, Jugador } from "../types/Competicion";

/** Contrato para conectar API-Football u otro proveedor sin acoplar la interfaz. */
export interface ProveedorFutbol {
  readonly nombre: string;
  listarCompeticiones(): Promise<Competicion[]>;
  listarEquipos(competicionProveedorId: string | number, temporada: number): Promise<Equipo[]>;
  listarJugadores(equipoProveedorId: string | number, temporada: number): Promise<Jugador[]>;
}
