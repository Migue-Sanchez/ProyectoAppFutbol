import { useEffect, useMemo, useState } from "react";
import type {
  Competicion,
  EliminatoriaCuadro,
  Equipo,
  NuevaCompeticion,
  PartidoCalendario,
} from "../types/Competicion";
import {
  agruparPartidosPorJornada,
  calcularClasificacionLiga,
  calcularEstadisticasCompeticion,
  construirCalendarioLigaIdaVuelta,
  construirEliminatoriasBase,
  esCompeticionEliminatoria,
  obtenerClubesDeCompeticion,
} from "../utils/competicionStats";
import { Boton } from "./Boton";
import { EscudoClub } from "./EscudoClub";
import { LogoCompeticion } from "./LogoCompeticion";
import { BanderaPais } from "./Visuales";
import type { PestanaCompeticion } from "./CompeticionDetalle";

interface CompeticionCentroProps {
  competicion: Competicion;
  equipos: Equipo[];
  pestanaInicial?: PestanaCompeticion;
  onGuardarCompeticion: (
    id: Competicion["id"],
    datos: NuevaCompeticion,
  ) => Promise<void>;
}

export function CompeticionCentro({
  competicion,
  equipos,
  pestanaInicial = "calendario",
  onGuardarCompeticion,
}: CompeticionCentroProps) {
  const [pestana, setPestana] = useState<PestanaCompeticion>(pestanaInicial);
  const [jornadaSeleccionada, setJornadaSeleccionada] =
    useState<string>("todas");
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    setPestana(pestanaInicial);
    setJornadaSeleccionada("todas");
  }, [pestanaInicial, competicion.id]);

  const clubes = useMemo(
    () => obtenerClubesDeCompeticion(competicion, equipos),
    [competicion, equipos],
  );

  const mapaEscudosPorNombre = useMemo(() => {
    const mapa = new Map<string, string | undefined>();
    for (const eq of equipos) {
      mapa.set(eq.nombre.trim().toLowerCase(), eq.escudoUrl);
    }
    return mapa;
  }, [equipos]);

  const esEliminatoria = esCompeticionEliminatoria(competicion.tipo);

  const [partidos, setPartidos] = useState<PartidoCalendario[]>(() =>
    esEliminatoria ? [] : construirCalendarioLigaIdaVuelta(competicion, clubes),
  );

  const [eliminatorias, setEliminatorias] = useState<EliminatoriaCuadro[]>(() =>
    construirEliminatoriasBase(competicion),
  );

  useEffect(() => {
    if (!esEliminatoria && partidos.length === 0) {
      setPartidos(construirCalendarioLigaIdaVuelta(competicion, clubes));
    }
  }, [esEliminatoria, competicion, clubes, partidos.length]);

  const bloquesJornada = useMemo(
    () => agruparPartidosPorJornada(partidos),
    [partidos],
  );

  const bloquesVisibles = useMemo(() => {
    if (jornadaSeleccionada === "todas") return bloquesJornada;
    return bloquesJornada.filter((b) => b.clave === jornadaSeleccionada);
  }, [bloquesJornada, jornadaSeleccionada]);

  const clasificacion = useMemo(
    () => calcularClasificacionLiga(competicion, clubes, partidos),
    [competicion, clubes, partidos],
  );

  const stats = useMemo(
    () => calcularEstadisticasCompeticion(clubes),
    [clubes],
  );

  function obtenerEscudoClub(nombreClub: string): string | undefined {
    return mapaEscudosPorNombre.get(nombreClub.trim().toLowerCase());
  }

  function handleRegenerarCalendarioLiga() {
    const nuevo = construirCalendarioLigaIdaVuelta(competicion, clubes, true);
    setPartidos(nuevo);
    setJornadaSeleccionada("todas");
    setAviso(
      nuevo.length > 0
        ? `Calendario de liga (ida y vuelta) generado con ${nuevo.length} partidos.`
        : "Indica el número de equipos de la liga o fija equipos para generar el calendario.",
    );
  }

  function actualizarResultadoPartido(
    partidoId: string,
    campo: "golesLocal" | "golesVisitante",
    valorStr: string,
  ) {
    const num = valorStr === "" ? null : Math.max(0, Number(valorStr) || 0);
    setPartidos((prev) =>
      prev.map((p) => {
        if (p.id !== partidoId) return p;
        const actualizado = { ...p, [campo]: num };
        if (
          typeof actualizado.golesLocal === "number" &&
          typeof actualizado.golesVisitante === "number"
        ) {
          actualizado.estado = "jugado";
        }
        return actualizado;
      }),
    );
  }

  function actualizarEliminatoria(
    elimId: string,
    campo: "golesA" | "golesB",
    valorStr: string,
  ) {
    const num = valorStr === "" ? null : Math.max(0, Number(valorStr) || 0);
    setEliminatorias((prev) =>
      prev.map((e) => {
        if (e.id !== elimId) return e;
        const next = { ...e, [campo]: num };
        if (
          typeof next.golesA === "number" &&
          typeof next.golesB === "number"
        ) {
          if (next.golesA > next.golesB) next.ganador = next.equipoA;
          else if (next.golesB > next.golesA) next.ganador = next.equipoB;
          else next.ganador = undefined;
        }
        return next;
      }),
    );
  }

  async function handleGuardarCambiosCompeticion() {
    setGuardando(true);
    setAviso(null);
    try {
      const { id: _id, ...resto } = competicion;
      await onGuardarCompeticion(competicion.id, {
        ...resto,
        calendario: partidos,
        eliminatorias,
        maximoGoleadorActual:
          stats.liderGoleadorTexto ?? competicion.maximoGoleadorActual,
      });
      setAviso("Cambios guardados en la competición.");
    } finally {
      setGuardando(false);
    }
  }

  const tabs: Array<{ id: PestanaCompeticion; etiqueta: string }> = [
    { id: "calendario", etiqueta: "Calendario" },
    {
      id: "clasificacion",
      etiqueta: esEliminatoria ? "Cuadro eliminatorio" : "Clasificación",
    },
    { id: "goleadores", etiqueta: "Máximos goleadores" },
    { id: "porteros", etiqueta: "Menos goleados" },
    { id: "tarjetas", etiqueta: "Tarjetas (TA / TR)" },
  ];

  return (
    <div className="space-y-5 text-[#1E242B]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2DDD2]">
        <div className="flex items-center gap-3">
          <LogoCompeticion
            nombre={competicion.nombre}
            logoUrlManual={competicion.logoUrl}
            claseImagen="w-12 h-12"
          />
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <BanderaPais pais={competicion.pais} />
              <span className="text-sm font-bold text-[#143D32]">
                {competicion.nombre}
              </span>
              <span className="text-xs text-[#5A6577]">
                · Último campeón: {competicion.ultimoCampeon || "N/D"}
              </span>
            </div>
            <p className="text-xs text-[#5A6577] mt-0.5">
              Pichichi actual:{" "}
              <strong className="text-[#1D4E6E]">
                {competicion.maximoGoleadorActual ||
                  stats.liderGoleadorTexto ||
                  "Sin datos de temporada"}
              </strong>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {!esEliminatoria && (
            <Boton variante="secondary" onClick={handleRegenerarCalendarioLiga}>
              Regenerar ida y vuelta
            </Boton>
          )}
          <Boton
            variante="primary"
            onClick={() => void handleGuardarCambiosCompeticion()}
            cargando={guardando}
          >
            {guardando ? "Guardando..." : "Guardar cambios"}
          </Boton>
        </div>
      </div>

      {!stats.tieneEstadisticasReales &&
        (pestana === "goleadores" ||
          pestana === "porteros" ||
          pestana === "tarjetas") && (
          <div className="p-3 rounded-lg bg-[#FAF8F3] border border-[#E2DDD2] text-xs text-[#5A6577]">
            Las APIs gratuitas actuales no devuelven estadísticas de temporada
            (goles, porteros o tarjetas). Cuando conectes tu API de pago o
            actualices plantillas con datos de temporada, se rellenarán
            automáticamente aquí.
          </div>
        )}

      {aviso && (
        <div className="p-3 rounded-lg bg-[#143D32]/10 border border-[#143D32]/25 text-xs font-semibold text-[#143D32]">
          {aviso}
        </div>
      )}

      <div className="flex flex-wrap gap-1.5 bg-[#EFECE4] p-1.5 rounded-xl border border-[#DDD7CA]">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setPestana(t.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              pestana === t.id
                ? "bg-[#143D32] text-white shadow-2xs"
                : "text-[#1E242B] hover:bg-white/70"
            }`}
          >
            {t.etiqueta}
          </button>
        ))}
      </div>

      {pestana === "calendario" &&
        (esEliminatoria ? (
          <div className="p-6 rounded-xl bg-[#FAF8F3] border border-dashed border-[#C7C1B5] text-center space-y-1.5">
            <p className="text-sm font-bold text-[#143D32]">
              Formato de copa / eliminatoria pendiente de definir por país
            </p>
            <p className="text-xs text-[#5A6577]">
              Cada copa nacional tiene su propio formato de rondas y cruces. Lo
              configuraremos más adelante para cada competición cuando estén
              todas añadidas.
            </p>
          </div>
        ) : bloquesJornada.length > 0 ? (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#FAF8F3] p-3 rounded-xl border border-[#E2DDD2]">
              <span className="text-xs font-bold uppercase tracking-wider text-[#4A5568]">
                {bloquesJornada.length} jornadas en total · {partidos.length}{" "}
                partidos
              </span>
              <select
                value={jornadaSeleccionada}
                onChange={(e) => setJornadaSeleccionada(e.target.value)}
                className="h-9 px-3 rounded-lg border border-[#C7C1B5] bg-white text-xs font-semibold text-[#1E242B]"
              >
                <option value="todas">Todas las jornadas</option>
                {bloquesJornada.map((bloque, idx) => (
                  <option key={bloque.clave} value={bloque.clave}>
                    {bloque.titulo} ({idx + 1} de {bloquesJornada.length})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-4 max-h-[460px] overflow-y-auto pr-1">
              {bloquesVisibles.map((bloque) => {
                const indiceGlobal = bloquesJornada.findIndex(
                  (b) => b.clave === bloque.clave,
                );
                const etiquetaCabecera = `${bloque.titulo} · Jornada ${
                  indiceGlobal + 1
                } de ${bloquesJornada.length}`;

                return (
                  <section
                    key={bloque.clave}
                    className="rounded-lg border border-[#DCD7CC] bg-white overflow-hidden"
                  >
                    <div className="px-3.5 py-2 bg-[#F4F2EC] border-b border-[#DCD7CC] flex items-center justify-between">
                      <h3 className="text-xs font-bold text-[#2D3748]">
                        {etiquetaCabecera}
                      </h3>
                      <span className="text-[11px] text-[#5A6577]">
                        {bloque.partidos.length} partidos
                      </span>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:[&>*:nth-child(odd)]:border-r lg:[&>*:nth-child(odd)]:border-[#E8E4DA] lg:[&>*:nth-child(n+3)]:border-t lg:[&>*:nth-child(n+3)]:border-[#E8E4DA]">
                      {bloque.partidos.map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs hover:bg-[#FAF8F3] transition"
                        >
                          {/* Local: escudo + nombre */}
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            <EscudoClub
                              nombre={p.local}
                              escudoUrlManual={obtenerEscudoClub(p.local)}
                              claseImagen="w-6 h-6"
                            />
                            <span
                              title={p.local}
                              className="font-semibold text-[#1E242B] truncate"
                            >
                              {p.local}
                            </span>
                          </div>

                          {/* Marcador en el centro */}
                          <div className="flex items-center gap-1 shrink-0 px-1.5">
                            <input
                              type="number"
                              min={0}
                              aria-label={`Goles local ${p.local}`}
                              value={p.golesLocal ?? ""}
                              onChange={(e) =>
                                actualizarResultadoPartido(
                                  p.id,
                                  "golesLocal",
                                  e.target.value,
                                )
                              }
                              placeholder="-"
                              className="w-9 h-7 text-center rounded border border-[#C7C1B5] bg-[#FAF8F3] font-bold text-[#143D32] tabular-nums"
                            />
                            <span className="font-bold text-[#6B7280]">:</span>
                            <input
                              type="number"
                              min={0}
                              aria-label={`Goles visitante ${p.visitante}`}
                              value={p.golesVisitante ?? ""}
                              onChange={(e) =>
                                actualizarResultadoPartido(
                                  p.id,
                                  "golesVisitante",
                                  e.target.value,
                                )
                              }
                              placeholder="-"
                              className="w-9 h-7 text-center rounded border border-[#C7C1B5] bg-[#FAF8F3] font-bold text-[#143D32] tabular-nums"
                            />
                          </div>

                          {/* Visitante: nombre + escudo */}
                          <div className="flex items-center justify-end gap-2 flex-1 min-w-0">
                            <span
                              title={p.visitante}
                              className="font-semibold text-[#1E242B] truncate text-right"
                            >
                              {p.visitante}
                            </span>
                            <EscudoClub
                              nombre={p.visitante}
                              escudoUrlManual={obtenerEscudoClub(p.visitante)}
                              claseImagen="w-6 h-6"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="p-6 text-center text-sm text-[#5A6577] rounded-xl border border-dashed border-[#C7C1B5]">
            Indica el número de equipos en la liga (o fija equipos) para generar
            el calendario de todos contra todos a ida y vuelta.
          </div>
        ))}

      {pestana === "clasificacion" &&
        (esEliminatoria ? (
          eliminatorias.length > 0 ? (
            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {eliminatorias.map((elim) => (
                <div
                  key={elim.id}
                  className="p-3.5 rounded-xl bg-white border border-[#E2DDD2] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <span className="px-2 py-0.5 rounded bg-[#1D4E6E]/12 text-[#1D4E6E] font-bold">
                      {elim.ronda} · Cruce #{elim.orden}
                    </span>
                    <p className="font-bold text-sm text-[#1E242B]">
                      {elim.equipoA}{" "}
                      <span className="text-[#6B7280] font-normal">
                        frente a
                      </span>{" "}
                      {elim.equipoB}
                    </p>
                    {elim.ganador && (
                      <p className="text-[#143D32] font-semibold">
                        Avanza / Campeón: {elim.ganador}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <input
                      type="number"
                      min={0}
                      value={elim.golesA ?? ""}
                      onChange={(e) =>
                        actualizarEliminatoria(
                          elim.id,
                          "golesA",
                          e.target.value,
                        )
                      }
                      placeholder="-"
                      className="w-12 h-8 text-center rounded border border-[#C7C1B5] bg-[#FAF8F3] font-bold"
                    />
                    <span className="font-bold">-</span>
                    <input
                      type="number"
                      min={0}
                      value={elim.golesB ?? ""}
                      onChange={(e) =>
                        actualizarEliminatoria(
                          elim.id,
                          "golesB",
                          e.target.value,
                        )
                      }
                      placeholder="-"
                      className="w-12 h-8 text-center rounded border border-[#C7C1B5] bg-[#FAF8F3] font-bold"
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-6 rounded-xl bg-[#FAF8F3] border border-dashed border-[#C7C1B5] text-center space-y-1.5">
              <p className="text-sm font-bold text-[#143D32]">
                Cuadro eliminatorio pendiente de definir
              </p>
              <p className="text-xs text-[#5A6577]">
                Configuraremos el cuadro específico de esta copa según su
                formato nacional más adelante, una vez añadidas todas las
                competiciones.
              </p>
            </div>
          )
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[#E2DDD2] bg-white">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F6F4EF] text-[#4A5568] border-b border-[#E2DDD2]">
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">Club</th>
                  <th className="py-2.5 px-2 text-center">PJ</th>
                  <th className="py-2.5 px-2 text-center">PG</th>
                  <th className="py-2.5 px-2 text-center">PE</th>
                  <th className="py-2.5 px-2 text-center">PP</th>
                  <th className="py-2.5 px-2 text-center">GF</th>
                  <th className="py-2.5 px-2 text-center">GC</th>
                  <th className="py-2.5 px-2 text-center">DG</th>
                  <th className="py-2.5 px-3 text-right">Pts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECE2]">
                {clasificacion.map((fila) => (
                  <tr key={fila.club} className="hover:bg-[#FAF8F3]">
                    <td className="py-2.5 px-3 font-bold tabular-nums">
                      {fila.posicion}
                    </td>
                    <td className="py-2.5 px-3 font-semibold">
                      <div className="flex items-center gap-2">
                        <EscudoClub
                          nombre={fila.club}
                          escudoUrlManual={obtenerEscudoClub(fila.club)}
                          claseImagen="w-5 h-5"
                        />
                        <span>{fila.club}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-center tabular-nums">
                      {fila.pj}
                    </td>
                    <td className="py-2.5 px-2 text-center tabular-nums">
                      {fila.pg}
                    </td>
                    <td className="py-2.5 px-2 text-center tabular-nums">
                      {fila.pe}
                    </td>
                    <td className="py-2.5 px-2 text-center tabular-nums">
                      {fila.pp}
                    </td>
                    <td className="py-2.5 px-2 text-center tabular-nums">
                      {fila.gf}
                    </td>
                    <td className="py-2.5 px-2 text-center tabular-nums">
                      {fila.gc}
                    </td>
                    <td className="py-2.5 px-2 text-center tabular-nums font-semibold">
                      {fila.dg > 0 ? `+${fila.dg}` : fila.dg}
                    </td>
                    <td className="py-2.5 px-3 text-right font-extrabold text-[#143D32] tabular-nums">
                      {fila.pts}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}

      {pestana === "goleadores" && (
        <div className="overflow-x-auto rounded-xl border border-[#E2DDD2] bg-white">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F6F4EF] text-[#4A5568] border-b border-[#E2DDD2]">
                <th className="py-2.5 px-3">#</th>
                <th className="py-2.5 px-3">Jugador</th>
                <th className="py-2.5 px-3">Club</th>
                <th className="py-2.5 px-2 text-center">PJ</th>
                <th className="py-2.5 px-2 text-center">Goles</th>
                <th className="py-2.5 px-3 text-right">Asist.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECE2]">
              {stats.goleadores.length > 0 ? (
                stats.goleadores.slice(0, 20).map((g, i) => (
                  <tr
                    key={`${g.club}-${g.jugadorId}`}
                    className="hover:bg-[#FAF8F3]"
                  >
                    <td className="py-2.5 px-3 font-bold tabular-nums">
                      {i + 1}
                    </td>
                    <td className="py-2.5 px-3 font-semibold">{g.nombre}</td>
                    <td className="py-2.5 px-3 text-[#5A6577]">{g.club}</td>
                    <td className="py-2.5 px-2 text-center tabular-nums">
                      {g.pj}
                    </td>
                    <td className="py-2.5 px-2 text-center font-extrabold text-[#143D32] tabular-nums">
                      {g.goles}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums">
                      {g.asistencias}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-[#5A6577]">
                    Sin jugadores con estadísticas en los clubes de esta
                    competición.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {pestana === "porteros" && (
        <div className="overflow-x-auto rounded-xl border border-[#E2DDD2] bg-white">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F6F4EF] text-[#4A5568] border-b border-[#E2DDD2]">
                <th className="py-2.5 px-3">#</th>
                <th className="py-2.5 px-3">Portero</th>
                <th className="py-2.5 px-3">Club</th>
                <th className="py-2.5 px-2 text-center">PJ</th>
                <th className="py-2.5 px-2 text-center">GC</th>
                <th className="py-2.5 px-2 text-center">Ratio PJ/GC</th>
                <th className="py-2.5 px-3 text-right">GC/PJ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECE2]">
              {stats.porteros.length > 0 ? (
                stats.porteros.map((p, i) => (
                  <tr
                    key={`${p.club}-${p.jugadorId}`}
                    className="hover:bg-[#FAF8F3]"
                  >
                    <td className="py-2.5 px-3 font-bold tabular-nums">
                      {i + 1}
                    </td>
                    <td className="py-2.5 px-3 font-semibold">{p.nombre}</td>
                    <td className="py-2.5 px-3 text-[#5A6577]">{p.club}</td>
                    <td className="py-2.5 px-2 text-center tabular-nums">
                      {p.pj}
                    </td>
                    <td className="py-2.5 px-2 text-center font-bold tabular-nums">
                      {p.gc}
                    </td>
                    <td className="py-2.5 px-2 text-center font-extrabold text-[#143D32] tabular-nums">
                      {p.ratioPartidosPorGol !== null
                        ? `${p.ratioPartidosPorGol} PJ/gol`
                        : p.pj > 0
                          ? "Imbatido"
                          : "—"}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums">
                      {p.golesPorPartido.toFixed(2)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-[#5A6577]">
                    No hay porteros registrados en los clubes vinculados a esta
                    competición.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {pestana === "tarjetas" && (
        <div className="overflow-x-auto rounded-xl border border-[#E2DDD2] bg-white">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F6F4EF] text-[#4A5568] border-b border-[#E2DDD2]">
                <th className="py-2.5 px-3">#</th>
                <th className="py-2.5 px-3">Jugador</th>
                <th className="py-2.5 px-3">Club</th>
                <th className="py-2.5 px-2 text-center">PJ</th>
                <th className="py-2.5 px-2 text-center">Amarillas (TA)</th>
                <th className="py-2.5 px-3 text-right">Rojas (TR)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECE2]">
              {stats.tarjetas.length > 0 ? (
                stats.tarjetas.slice(0, 25).map((t, i) => (
                  <tr
                    key={`${t.club}-${t.jugadorId}`}
                    className="hover:bg-[#FAF8F3]"
                  >
                    <td className="py-2.5 px-3 font-bold tabular-nums">
                      {i + 1}
                    </td>
                    <td className="py-2.5 px-3 font-semibold">{t.nombre}</td>
                    <td className="py-2.5 px-3 text-[#5A6577]">{t.club}</td>
                    <td className="py-2.5 px-2 text-center tabular-nums">
                      {t.pj}
                    </td>
                    <td className="py-2.5 px-2 text-center font-bold text-[#9A6700] tabular-nums">
                      {t.ta}
                    </td>
                    <td className="py-2.5 px-3 text-right font-extrabold text-[#882938] tabular-nums">
                      {t.tr}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-[#5A6577]">
                    Sin registros de tarjetas en esta competición.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
