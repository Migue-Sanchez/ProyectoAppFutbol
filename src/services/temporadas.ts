import type { Temporada } from "../types/Competicion";

/** Genera una temporada de liga europea a partir del año de inicio. */
export function crearTemporadaEuropea(anioInicio: number, competicionId: string | number): Temporada {
  if (!Number.isInteger(anioInicio) || anioInicio < 1800) {
    throw new Error("El año de inicio de la temporada no es válido.");
  }
  return {
    id: `${competicionId}-${anioInicio}`,
    competicionId,
    nombre: `${anioInicio}/${String(anioInicio + 1).slice(-2)}`,
    anioInicio,
    anioFin: anioInicio + 1,
    activa: false,
    origen: "manual",
  };
}
