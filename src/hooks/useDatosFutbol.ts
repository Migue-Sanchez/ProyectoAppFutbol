import { useCallback, useEffect, useState } from "react";
import type { Competicion, Equipo, NuevaCompeticion, NuevoEquipo } from "../types/Competicion";
import { competicionesRepository, equiposRepository } from "../repositories/jsonServer";

/** Centraliza la carga y las operaciones CRUD de competiciones y equipos. */
export function useDatosFutbol() {
  const [competiciones, setCompeticiones] = useState<Competicion[]>([]);
  const [equipos, setEquipos] = useState<Equipo[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorGlobal, setErrorGlobal] = useState<string | null>(null);

  const cargarDatos = useCallback(async () => {
    setCargando(true);
    setErrorGlobal(null);
    try {
      const [dataCompeticiones, dataEquipos] = await Promise.all([
        competicionesRepository.listar(),
        equiposRepository.listar(),
      ]);
      setCompeticiones(Array.isArray(dataCompeticiones) ? dataCompeticiones : []);
      setEquipos(Array.isArray(dataEquipos) ? dataEquipos : []);
    } catch (error) {
      setErrorGlobal(error instanceof Error ? error.message : "Error cargando los datos iniciales.");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => { void cargarDatos(); }, [cargarDatos]);

  const crearCompeticion = useCallback(async (datos: NuevaCompeticion) => {
    const creada = await competicionesRepository.crear(datos);
    setCompeticiones((actuales) => [...actuales, creada]);
    return creada;
  }, []);

  const guardarCompeticion = useCallback(async (id: Competicion["id"], datos: NuevaCompeticion) => {
    const actualizada = await competicionesRepository.actualizar(id, datos);
    setCompeticiones((actuales) => actuales.map((item) => String(item.id) === String(id) ? actualizada : item));
    return actualizada;
  }, []);

  const eliminarCompeticion = useCallback(async (competicion: Competicion) => {
    await competicionesRepository.eliminar(competicion.id);
    setCompeticiones((actuales) => actuales.filter((item) => String(item.id) !== String(competicion.id)));
  }, []);

  const crearEquipo = useCallback(async (datos: NuevoEquipo): Promise<Equipo> => {
    const creado = await equiposRepository.crear(datos);
    setEquipos((actuales) => [...actuales, creado]);
    return creado;
  }, []);

  const guardarEquipo = useCallback(async (id: Equipo["id"], datos: NuevoEquipo): Promise<Equipo> => {
    const actualizado = await equiposRepository.actualizar(id, datos);
    setEquipos((actuales) => actuales.map((item) => String(item.id) === String(id) ? actualizado : item));
    return actualizado;
  }, []);

  const eliminarEquipo = useCallback(async (equipo: Equipo) => {
    await equiposRepository.eliminar(equipo.id);
    setEquipos((actuales) => actuales.filter((item) => String(item.id) !== String(equipo.id)));
  }, []);

  return { competiciones, equipos, cargando, errorGlobal, cargarDatos, crearCompeticion, guardarCompeticion, eliminarCompeticion, crearEquipo, guardarEquipo, eliminarEquipo };
}
