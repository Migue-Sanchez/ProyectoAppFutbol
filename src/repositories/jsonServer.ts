import {
  competicionesApi, equiposApi, temporadasApi, temporadaParticipantesApi,
} from "../services/api";
import type {
  RepositorioCompeticiones, RepositorioEquipos,
  RepositorioTemporadas, RepositorioTemporadaParticipantes,
} from "./contratos";

/** Adaptador provisional. Permite conservar JSON Server mientras migramos la app. */
export const competicionesRepository: RepositorioCompeticiones = {
  listar: (signal) => competicionesApi.getAll(signal),
  obtener: (id, signal) => competicionesApi.getById(id, signal),
  crear: (datos) => competicionesApi.create(datos),
  actualizar: (id, datos) => competicionesApi.update(id, datos),
  eliminar: (id) => competicionesApi.remove(id),
};

export const equiposRepository: RepositorioEquipos = {
  listar: (signal) => equiposApi.getAll(signal),
  obtener: (id, signal) => equiposApi.getById(id, signal),
  crear: (datos) => equiposApi.create(datos),
  actualizar: (id, datos) => equiposApi.update(id, datos),
  eliminar: (id) => equiposApi.remove(id),
};

export const temporadasRepository: RepositorioTemporadas = {
  listar: (signal) => temporadasApi.getAll(signal),
  obtener: (id, signal) => temporadasApi.getById(id, signal),
  crear: (datos) => temporadasApi.create(datos),
  actualizar: (id, datos) => temporadasApi.update(id, datos),
  eliminar: (id) => temporadasApi.remove(id),
};

export const temporadaParticipantesRepository: RepositorioTemporadaParticipantes = {
  listar: (signal) => temporadaParticipantesApi.getAll(signal),
  obtener: (id, signal) => temporadaParticipantesApi.getById(id, signal),
  crear: (datos) => temporadaParticipantesApi.create(datos),
  actualizar: (id, datos) => temporadaParticipantesApi.update(id, datos),
  eliminar: (id) => temporadaParticipantesApi.remove(id),
};
