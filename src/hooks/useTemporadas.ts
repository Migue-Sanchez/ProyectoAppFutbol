import { useCallback, useEffect, useState } from "react";
import type {
  IdEntidad, NuevaTemporada, NuevoTemporadaParticipante,
  Temporada, TemporadaParticipante,
} from "../types/Competicion";
import {
  temporadasRepository,
  temporadaParticipantesRepository,
} from "../repositories/jsonServer";

/** Gestiona las ediciones de las competiciones y sus equipos participantes. */
export function useTemporadas(competicionId?: IdEntidad) {
  const [temporadas, setTemporadas] = useState<Temporada[]>([]);
  const [participantes, setParticipantes] = useState<TemporadaParticipante[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const [todas, todosLosParticipantes] = await Promise.all([
        temporadasRepository.listar(),
        temporadaParticipantesRepository.listar(),
      ]);
      setTemporadas(
        (Array.isArray(todas) ? todas : []).filter((t) =>
          competicionId === undefined || String(t.competicionId) === String(competicionId),
        ),
      );
      const idsTemporada = new Set(
        (Array.isArray(todas) ? todas : [])
          .filter((t) => competicionId === undefined || String(t.competicionId) === String(competicionId))
          .map((t) => String(t.id)),
      );
      setParticipantes(
        (Array.isArray(todosLosParticipantes) ? todosLosParticipantes : []).filter((p) =>
          idsTemporada.has(String(p.temporadaId)),
        ),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudieron cargar las temporadas.");
    } finally {
      setCargando(false);
    }
  }, [competicionId]);

  useEffect(() => { void cargar(); }, [cargar]);

  const crearTemporada = useCallback(async (datos: NuevaTemporada) => {
    if (competicionId !== undefined && String(datos.competicionId) !== String(competicionId)) {
      throw new Error("La temporada no pertenece a la competición seleccionada.");
    }
    const duplicada = temporadas.some((t) =>
      String(t.competicionId) === String(datos.competicionId) &&
      t.nombre.trim().toLocaleLowerCase() === datos.nombre.trim().toLocaleLowerCase(),
    );
    if (duplicada) throw new Error("Ya existe esa temporada para esta competición.");
    const creada = await temporadasRepository.crear(datos);
    setTemporadas((actuales) => [...actuales, creada]);
    return creada;
  }, [competicionId, temporadas]);

  const actualizarTemporada = useCallback(async (id: IdEntidad, datos: Partial<NuevaTemporada>) => {
    const temporadaActual = temporadas.find((t) => String(t.id) === String(id));
    if (!temporadaActual) throw new Error("No se ha encontrado la temporada.");
    // El adaptador actual utiliza PUT: enviamos el registro completo para no perder campos.
    const actualizada = await temporadasRepository.actualizar(id, { ...temporadaActual, ...datos });
    setTemporadas((actuales) => actuales.map((t) =>
      String(t.id) === String(id) ? actualizada : t,
    ));
    return actualizada;
  }, [temporadas]);

  const eliminarTemporada = useCallback(async (temporada: Temporada) => {
    const relacionados = (await temporadaParticipantesRepository.listar()).filter((p) => String(p.temporadaId) === String(temporada.id));
    for (const participante of relacionados) {
      await temporadaParticipantesRepository.eliminar(participante.id);
    }
    await temporadasRepository.eliminar(temporada.id);
    setParticipantes((actuales) => actuales.filter((p) => String(p.temporadaId) !== String(temporada.id)));
    setTemporadas((actuales) => actuales.filter((t) => String(t.id) !== String(temporada.id)));
  }, []);

  const agregarParticipante = useCallback(async (datos: NuevoTemporadaParticipante) => {
    const temporadaExiste = temporadas.some((t) => String(t.id) === String(datos.temporadaId));
    if (!temporadaExiste) throw new Error("La temporada seleccionada no existe.");
    const repetido = participantes.some((p) =>
      String(p.temporadaId) === String(datos.temporadaId) && String(p.equipoId) === String(datos.equipoId),
    );
    if (repetido) throw new Error("Este equipo ya participa en esa temporada.");
    const creado = await temporadaParticipantesRepository.crear(datos);
    setParticipantes((actuales) => [...actuales, creado]);
    return creado;
  }, [participantes, temporadas]);

  const quitarParticipante = useCallback(async (participante: TemporadaParticipante) => {
    await temporadaParticipantesRepository.eliminar(participante.id);
    setParticipantes((actuales) => actuales.filter((p) => String(p.id) !== String(participante.id)));
  }, []);

  return {
    temporadas, participantes, cargando, error, cargar,
    crearTemporada, actualizarTemporada, eliminarTemporada,
    agregarParticipante, quitarParticipante,
  };
}
