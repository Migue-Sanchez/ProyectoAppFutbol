import type {
  Competicion,
  EliminatoriaCuadro,
  Equipo,
  FilaClasificacionEquipo,
  FilaGoleadorCompeticion,
  FilaPorteroMenosGoleado,
  FilaTarjetasCompeticion,
  PartidoCalendario,
} from "../types/Competicion";

export interface BloqueJornada {
  clave: string;
  titulo: string;
  numeroOrden: number;
  partidos: PartidoCalendario[];
}

export function esCompeticionEliminatoria(tipo: Competicion["tipo"]): boolean {
  return (
    tipo === "copa" ||
    tipo === "supercopa" ||
    tipo === "torneo_internacional" ||
    tipo === "eliminatoria"
  );
}

export function obtenerClubesDeCompeticion(
  competicion: Competicion,
  equipos: Equipo[],
): Equipo[] {
  const compIdStr = String(competicion.id);
  const nombresDeclarados = new Set(
    (competicion.equiposParticipantes ?? []).map((n) => n.trim().toLowerCase()),
  );

  return equipos.filter((eq) => {
    const ids = (
      eq.competicionesIds ??
      (eq.competicionId !== undefined ? [eq.competicionId] : [])
    ).map(String);
    return (
      ids.includes(compIdStr) ||
      nombresDeclarados.has(eq.nombre.trim().toLowerCase())
    );
  });
}

function obtenerParticipantesEfectivos(
  competicion: Competicion,
  clubes: Equipo[],
): string[] {
  const fijados = (competicion.equiposParticipantes ?? [])
    .map((n) => n.trim())
    .filter(Boolean);

  if (fijados.length > 0) {
    const cantidadObjetivo = Math.max(
      fijados.length,
      Number(competicion.numeroEquipos ?? 0) || 0,
    );
    const resultado = [...fijados];
    for (let i = resultado.length; i < cantidadObjetivo; i++) {
      resultado.push(`Club por fijar ${i + 1}`);
    }
    return resultado;
  }

  if (clubes.length > 0) {
    const nombresClubes = clubes.map((c) => c.nombre.trim()).filter(Boolean);
    const cantidadObjetivo = Math.max(
      nombresClubes.length,
      Number(competicion.numeroEquipos ?? 0) || 0,
    );
    const resultado = [...nombresClubes];
    for (let i = resultado.length; i < cantidadObjetivo; i++) {
      resultado.push(`Club por fijar ${i + 1}`);
    }
    return resultado;
  }

  const cantidad = Number(competicion.numeroEquipos ?? 0) || 0;
  if (cantidad >= 2) {
    return Array.from({ length: cantidad }, (_, idx) => `Club ${idx + 1}`);
  }

  return [];
}

/**
 * Genera el calendario de todos contra todos (ida y vuelta) para ligas nacionales,
 * incluso cuando aún no se han fijado todos los clubes pero sí se conoce la cantidad.
 */
export function construirCalendarioLigaIdaVuelta(
  competicion: Competicion,
  clubes: Equipo[],
  forzarRegeneracion = false,
): PartidoCalendario[] {
  if (
    !forzarRegeneracion &&
    Array.isArray(competicion.calendario) &&
    competicion.calendario.length > 0
  ) {
    return competicion.calendario;
  }

  const participantes = obtenerParticipantesEfectivos(competicion, clubes);
  if (participantes.length < 2) return [];

  const lista =
    participantes.length % 2 === 0
      ? [...participantes]
      : [...participantes, "Descansa"];
  const numEquipos = lista.length;
  const jornadasPorVuelta = numEquipos - 1;
  const mitad = numEquipos / 2;
  const partidos: PartidoCalendario[] = [];

  // Primera vuelta (Ida)
  let rotacion = [...lista];
  const fijo = rotacion.shift()!;

  for (let j = 0; j < jornadasPorVuelta; j++) {
    const actuales = [fijo, ...rotacion];
    for (let i = 0; i < mitad; i++) {
      const local = actuales[i];
      const visitante = actuales[numEquipos - 1 - i];
      if (local === "Descansa" || visitante === "Descansa") continue;

      const invertido = j % 2 === 1;
      partidos.push({
        id: `ida-j${j + 1}-p${i + 1}`,
        jornadaORonda: `Jornada ${j + 1} (Ida)`,
        local: invertido ? visitante : local,
        visitante: invertido ? local : visitante,
        golesLocal: null,
        golesVisitante: null,
        estado: "programado",
      });
    }
    const ultimo = rotacion.pop()!;
    rotacion.unshift(ultimo);
  }

  // Segunda vuelta (Vuelta, invirtiendo localía)
  rotacion = [...lista];
  rotacion.shift();

  for (let j = 0; j < jornadasPorVuelta; j++) {
    const jornadaNum = jornadasPorVuelta + j + 1;
    const actuales = [fijo, ...rotacion];
    for (let i = 0; i < mitad; i++) {
      const localOriginal = actuales[i];
      const visitanteOriginal = actuales[numEquipos - 1 - i];
      if (localOriginal === "Descansa" || visitanteOriginal === "Descansa") {
        continue;
      }

      const invertidoIda = j % 2 === 1;
      const localIda = invertidoIda ? visitanteOriginal : localOriginal;
      const visitanteIda = invertidoIda ? localOriginal : visitanteOriginal;

      partidos.push({
        id: `vuelta-j${jornadaNum}-p${i + 1}`,
        jornadaORonda: `Jornada ${jornadaNum} (Vuelta)`,
        local: visitanteIda,
        visitante: localIda,
        golesLocal: null,
        golesVisitante: null,
        estado: "programado",
      });
    }
    const ultimo = rotacion.pop()!;
    rotacion.unshift(ultimo);
  }

  return partidos;
}

function extraerNumeroJornada(etiqueta: string): number {
  const match = etiqueta.match(/(\d+)/);
  return match ? Number(match[1]) : 9999;
}

export function agruparPartidosPorJornada(
  partidos: PartidoCalendario[],
): BloqueJornada[] {
  const grupos = new Map<string, BloqueJornada>();

  for (const partido of partidos) {
    const titulo = partido.jornadaORonda?.trim() || "Jornada sin asignar";
    const clave = titulo.toLowerCase();

    if (!grupos.has(clave)) {
      grupos.set(clave, {
        clave,
        titulo,
        numeroOrden: extraerNumeroJornada(titulo),
        partidos: [],
      });
    }

    grupos.get(clave)!.partidos.push(partido);
  }

  return Array.from(grupos.values()).sort(
    (a, b) =>
      a.numeroOrden - b.numeroOrden || a.titulo.localeCompare(b.titulo, "es"),
  );
}

/**
 * Para copas/eliminatorias, el formato de cada país se definirá más adelante
 * una vez añadidas las competiciones; devolvemos lo ya guardado si existe o vacío.
 */
export function construirEliminatoriasBase(
  competicion: Competicion,
): EliminatoriaCuadro[] {
  if (
    Array.isArray(competicion.eliminatorias) &&
    competicion.eliminatorias.length > 0
  ) {
    return competicion.eliminatorias;
  }
  return [];
}

export function calcularClasificacionLiga(
  competicion: Competicion,
  clubes: Equipo[],
  partidos: PartidoCalendario[],
): FilaClasificacionEquipo[] {
  const mapa = new Map<string, FilaClasificacionEquipo>();

  const participantes = obtenerParticipantesEfectivos(competicion, clubes);
  for (const nombre of participantes) {
    const clave = nombre.trim().toLowerCase();
    if (!mapa.has(clave)) {
      mapa.set(clave, {
        posicion: 0,
        club: nombre,
        pj: 0,
        pg: 0,
        pe: 0,
        pp: 0,
        gf: 0,
        gc: 0,
        dg: 0,
        pts: 0,
      });
    }
  }

  for (const club of clubes) {
    const clave = club.nombre.trim().toLowerCase();
    if (!mapa.has(clave)) {
      mapa.set(clave, {
        posicion: 0,
        club: club.nombre,
        pj: 0,
        pg: 0,
        pe: 0,
        pp: 0,
        gf: 0,
        gc: 0,
        dg: 0,
        pts: 0,
      });
    }
  }

  for (const p of partidos) {
    if (
      typeof p.golesLocal !== "number" ||
      typeof p.golesVisitante !== "number" ||
      Number.isNaN(p.golesLocal) ||
      Number.isNaN(p.golesVisitante)
    ) {
      continue;
    }

    const keyL = p.local.trim().toLowerCase();
    const keyV = p.visitante.trim().toLowerCase();

    if (!mapa.has(keyL)) {
      mapa.set(keyL, {
        posicion: 0,
        club: p.local,
        pj: 0,
        pg: 0,
        pe: 0,
        pp: 0,
        gf: 0,
        gc: 0,
        dg: 0,
        pts: 0,
      });
    }
    if (!mapa.has(keyV)) {
      mapa.set(keyV, {
        posicion: 0,
        club: p.visitante,
        pj: 0,
        pg: 0,
        pe: 0,
        pp: 0,
        gf: 0,
        gc: 0,
        dg: 0,
        pts: 0,
      });
    }

    const filaL = mapa.get(keyL)!;
    const filaV = mapa.get(keyV)!;

    filaL.pj += 1;
    filaV.pj += 1;
    filaL.gf += p.golesLocal;
    filaL.gc += p.golesVisitante;
    filaV.gf += p.golesVisitante;
    filaV.gc += p.golesLocal;

    if (p.golesLocal > p.golesVisitante) {
      filaL.pg += 1;
      filaL.pts += 3;
      filaV.pp += 1;
    } else if (p.golesLocal < p.golesVisitante) {
      filaV.pg += 1;
      filaV.pts += 3;
      filaL.pp += 1;
    } else {
      filaL.pe += 1;
      filaV.pe += 1;
      filaL.pts += 1;
      filaV.pts += 1;
    }
  }

  return Array.from(mapa.values())
    .map((f) => ({ ...f, dg: f.gf - f.gc }))
    .sort(
      (a, b) =>
        b.pts - a.pts ||
        b.dg - a.dg ||
        b.gf - a.gf ||
        a.club.localeCompare(b.club, "es"),
    )
    .map((f, idx) => ({ ...f, posicion: idx + 1 }));
}

export function calcularEstadisticasCompeticion(clubes: Equipo[]): {
  goleadores: FilaGoleadorCompeticion[];
  porteros: FilaPorteroMenosGoleado[];
  tarjetas: FilaTarjetasCompeticion[];
  liderGoleadorTexto: string | null;
  tieneEstadisticasReales: boolean;
} {
  const goleadores: FilaGoleadorCompeticion[] = [];
  const porteros: FilaPorteroMenosGoleado[] = [];
  const tarjetas: FilaTarjetasCompeticion[] = [];
  let tieneEstadisticasReales = false;

  for (const club of clubes) {
    for (const jug of club.jugadores ?? []) {
      const est = jug.estadisticas;
      const pj = Number(est?.partidos ?? 0) || 0;
      const goles = Number(est?.goles ?? 0) || 0;
      const asistencias = Number(est?.asistencias ?? 0) || 0;
      const ta = Number(est?.tarjetasAmarillas ?? 0) || 0;
      const tr = Number(est?.tarjetasRojas ?? 0) || 0;

      if (pj > 0 || goles > 0 || asistencias > 0 || ta > 0 || tr > 0) {
        tieneEstadisticasReales = true;
      }

      goleadores.push({
        jugadorId: jug.id,
        nombre: jug.nombre,
        club: club.nombre,
        pj,
        goles,
        asistencias,
      });

      if (jug.posicion === "Portero") {
        const gc = Math.max(0, Number(est?.golesEncajados ?? 0) || 0);
        if (pj > 0 || gc > 0) {
          tieneEstadisticasReales = true;
        }
        porteros.push({
          jugadorId: jug.id,
          nombre: jug.nombre,
          club: club.nombre,
          pj,
          gc,
          ratioPartidosPorGol: gc > 0 ? Number((pj / gc).toFixed(2)) : null,
          golesPorPartido: pj > 0 ? Number((gc / pj).toFixed(2)) : 0,
        });
      }

      if (ta > 0 || tr > 0) {
        tarjetas.push({
          jugadorId: jug.id,
          nombre: jug.nombre,
          club: club.nombre,
          pj,
          ta,
          tr,
          totalTarjetas: ta + tr,
        });
      }
    }
  }

  goleadores.sort(
    (a, b) =>
      b.goles - a.goles ||
      b.asistencias - a.asistencias ||
      a.pj - b.pj ||
      a.nombre.localeCompare(b.nombre, "es"),
  );

  // Menos goleados: primero porteros con partidos jugados, menor promedio GC/PJ,
  // y si empatan en promedio (p. ej. 0.00), más partidos jugados primero.
  porteros.sort((a, b) => {
    const aJugado = a.pj > 0 ? 1 : 0;
    const bJugado = b.pj > 0 ? 1 : 0;
    if (bJugado !== aJugado) return bJugado - aJugado;

    if (a.golesPorPartido !== b.golesPorPartido) {
      return a.golesPorPartido - b.golesPorPartido;
    }

    if (b.pj !== a.pj) return b.pj - a.pj;
    return a.gc - b.gc || a.nombre.localeCompare(b.nombre, "es");
  });

  tarjetas.sort(
    (a, b) =>
      b.tr - a.tr ||
      b.ta - a.ta ||
      b.totalTarjetas - a.totalTarjetas ||
      a.nombre.localeCompare(b.nombre, "es"),
  );

  const topGoleador = goleadores.find((g) => g.goles > 0);
  const liderGoleadorTexto = topGoleador
    ? `${topGoleador.nombre} (${topGoleador.club}) · ${topGoleador.goles} ${
        topGoleador.goles === 1 ? "gol" : "goles"
      }`
    : null;

  return {
    goleadores,
    porteros,
    tarjetas,
    liderGoleadorTexto,
    tieneEstadisticasReales,
  };
}
