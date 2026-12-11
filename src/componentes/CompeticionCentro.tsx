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

export type PestanaCentro =
  | "calendario"
  | "clasificacion"
  | "goleadores"
  | "porteros"
  | "tarjetas";

interface CompeticionCentroProps {
  competicion: Competicion;
  equipos: Equipo[];
  pestanaInicial?: PestanaCentro;
  onGuardarCompeticion: (
    id: Competicion["id"],
    datos: NuevaCompeticion,
  ) => Promise<void>;
}

export function CentroDatos({
  competicion,
  equipos,
  pestanaInicial = "calendario",
  onGuardarCompeticion,
}: CompeticionCentroProps) {
  const [pestana, setPestana] = useState<PestanaCentro>(pestanaInicial);
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  const esEliminatoria = esCompeticionEliminatoria(competicion.tipo);

  const clubesCompeticion = useMemo(
    () => obtenerClubesDeCompeticion(competicion, equipos),
    [competicion, equipos],
  );

  const mapaEscudos = useMemo(() => {
    const map = new Map<string, string | undefined>();
    for (const eq of equipos) {
      map.set(eq.nombre.trim().toLowerCase(), eq.escudoUrl);
    }
    return map;
  }, [equipos]);

  const [partidos, setPartidos] = useState<PartidoCalendario[]>(() =>
    construirCalendarioLigaIdaVuelta(competicion, clubesCompeticion),
  );
  const [eliminatorias, setEliminatorias] = useState<EliminatoriaCuadro[]>(() =>
    construirEliminatoriasBase(competicion),
  );

  useEffect(() => {
    setPestana(pestanaInicial);
  }, [pestanaInicial, competicion.id]);

  useEffect(() => {
    setPartidos(
      construirCalendarioLigaIdaVuelta(competicion, clubesCompeticion),
    );
    setEliminatorias(construirEliminatoriasBase(competicion));
    setAviso(null);
  }, [competicion, clubesCompeticion]);

  const bloquesJornada = useMemo(
    () => agruparPartidosPorJornada(partidos),
    [partidos],
  );

  const clasificacion = useMemo(
    () => (competicion.clasificacionImportada?.length ? competicion.clasificacionImportada : undefined) ?? calcularClasificacionLiga(competicion, clubesCompeticion, partidos),
    [competicion, clubesCompeticion, partidos],
  );

  const stats = useMemo(
    () => calcularEstadisticasCompeticion(clubesCompeticion),
    [clubesCompeticion],
  );

  function actualizarMarcadorPartido(
    partidoId: string,
    campo: "golesLocal" | "golesVisitante",
    valorStr: string,
  ) {
    const limpio = valorStr.trim();
    const num = limpio === "" ? null : Math.max(0, Number(limpio) || 0);
    setPartidos((prev) =>
      prev.map((p) => {
        if (p.id !== partidoId) return p;
        const actualizado = { ...p, [campo]: num };
        const jugado =
          typeof actualizado.golesLocal === "number" &&
          typeof actualizado.golesVisitante === "number";
        return {
          ...actualizado,
          estado: jugado ? "jugado" : "programado",
        };
      }),
    );
  }

  function handleRegenerarCalendario() {
    const generado = construirCalendarioLigaIdaVuelta(
      competicion,
      clubesCompeticion,
      true,
    );
    setPartidos(generado);
    setAviso(
      `Calendario de ida y vuelta regenerado (${generado.length} partidos). Pulsa "Guardar cambios" para persistirlo.`,
    );
  }

  async function handleGuardarTodo() {
    setGuardando(true);
    setAviso(null);
    try {
      const { id: _id, ...resto } = competicion;
      await onGuardarCompeticion(competicion.id, {
        ...resto,
        calendario: partidos,
        eliminatorias,
      });
      setAviso("Calendario y datos guardados correctamente.");
    } catch (err) {
      setAviso(
        err instanceof Error
          ? err.message
          : "No se pudieron guardar los datos.",
      );
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="space-y-5 text-[#1E242B]">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2DDD2]">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["calendario", "Calendario"],
              [
                "clasificacion",
                esEliminatoria ? "Cuadro eliminatorio" : "Clasificación",
              ],
              ["goleadores", "Goleadores"],
              ["porteros", "Porteros"],
              ["tarjetas", "Tarjetas"],
            ] as Array<[PestanaCentro, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setPestana(key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                pestana === key
                  ? "bg-[#143D32] text-white"
                  : "bg-[#EFECE4] text-[#1E242B] hover:bg-[#E2DDD2]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {pestana === "calendario" && !esEliminatoria && (
            <Boton variante="secondary" onClick={handleRegenerarCalendario}>
              Generar ida y vuelta
            </Boton>
          )}
          <Boton
            variante="primary"
            onClick={() => void handleGuardarTodo()}
            cargando={guardando}
          >
            Guardar cambios
          </Boton>
        </div>
      </div>

      {aviso && (
        <div className="p-3 rounded-xl bg-[#1D4E6E]/10 border border-[#1D4E6E]/25 text-xs text-[#1D4E6E] font-medium">
          {aviso}
        </div>
      )}

      {pestana === "calendario" && (
        <div className="space-y-5">
          {bloquesJornada.length > 0 ? (
            bloquesJornada.map((bloque) => (
              <section
                key={bloque.clave}
                className="rounded-2xl bg-white border border-[#E2DDD2] overflow-hidden shadow-2xs"
              >
                <div className="px-4 py-2.5 bg-[#F4F1EA] border-b border-[#E2DDD2] flex items-center justify-between">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#143D32]">
                    {bloque.titulo}
                  </h3>
                  <span className="text-[11px] font-semibold text-[#5A6577]">
                    {bloque.partidos.length}{" "}
                    {bloque.partidos.length === 1 ? "partido" : "partidos"}
                  </span>
                </div>

                <div className="divide-y divide-[#F0ECE2]">
                  {bloque.partidos.map((p) => (
                    <div
                      key={p.id}
                      className="px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2 text-xs sm:text-sm"
                    >
                      <div className="flex items-center justify-end gap-2 flex-1 min-w-0">
                        <span className="font-semibold text-[#1E242B] truncate text-right">
                          {p.local}
                        </span>
                        <EscudoClub
                          nombre={p.local}
                          escudoUrlManual={mapaEscudos.get(
                            p.local.trim().toLowerCase(),
                          )}
                          claseImagen="w-6 h-6 shrink-0"
                        />
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <input
                          type="number"
                          min={0}
                          aria-label={`Goles local ${p.local}`}
                          value={
                            typeof p.golesLocal === "number"
                              ? String(p.golesLocal)
                              : ""
                          }
                          onChange={(e) =>
                            actualizarMarcadorPartido(
                              p.id,
                              "golesLocal",
                              e.target.value,
                            )
                          }
                          placeholder="-"
                          className="w-11 h-8 text-center font-bold rounded-lg border border-[#C7C1B5] bg-[#FAF8F3] tabular-nums"
                        />
                        <span className="text-[#6B7280] font-bold">:</span>
                        <input
                          type="number"
                          min={0}
                          aria-label={`Goles visitante ${p.visitante}`}
                          value={
                            typeof p.golesVisitante === "number"
                              ? String(p.golesVisitante)
                              : ""
                          }
                          onChange={(e) =>
                            actualizarMarcadorPartido(
                              p.id,
                              "golesVisitante",
                              e.target.value,
                            )
                          }
                          placeholder="-"
                          className="w-11 h-8 text-center font-bold rounded-lg border border-[#C7C1B5] bg-[#FAF8F3] tabular-nums"
                        />
                      </div>

                      <div className="flex items-center justify-start gap-2 flex-1 min-w-0">
                        <EscudoClub
                          nombre={p.visitante}
                          escudoUrlManual={mapaEscudos.get(
                            p.visitante.trim().toLowerCase(),
                          )}
                          claseImagen="w-6 h-6 shrink-0"
                        />
                        <span className="font-semibold text-[#1E242B] truncate text-left">
                          {p.visitante}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))
          ) : (
            <div className="p-8 rounded-2xl bg-white border border-dashed border-[#C7C1B5] text-center text-sm text-[#5A6577] space-y-3">
              <p>
                No hay partidos generados aún. Fija participantes o indica el
                número de equipos/selecciones en la competición y genera el
                calendario.
              </p>
              {!esEliminatoria && (
                <Boton variante="primary" onClick={handleRegenerarCalendario}>
                  Generar calendario ida y vuelta
                </Boton>
              )}
            </div>
          )}
        </div>
      )}

      {pestana === "clasificacion" && (
        <div className="rounded-2xl bg-white border border-[#E2DDD2] overflow-x-auto">
          <table className="w-full text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="bg-[#F4F1EA] border-b border-[#E2DDD2] text-left text-[11px] font-bold uppercase tracking-wider text-[#4A5568]">
                <th className="py-2.5 px-3">#</th>
                <th className="py-2.5 px-3">Equipo</th>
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
                <tr key={`${fila.grupo ?? ""}-${fila.club.toLowerCase()}`}>
                  <td className="py-2.5 px-3 font-bold tabular-nums">
                    {fila.posicion}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <EscudoClub
                        nombre={fila.club}
                        escudoUrlManual={mapaEscudos.get(
                          fila.club.trim().toLowerCase(),
                        )}
                        claseImagen="w-6 h-6 shrink-0"
                      />
                      <span className="font-semibold truncate">
                        {fila.club}{fila.grupo ? ` (${fila.grupo})` : ""}
                      </span>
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
                  <td className="py-2.5 px-2 text-center tabular-nums">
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
      )}

      {pestana === "goleadores" && (
        <div className="rounded-2xl bg-white border border-[#E2DDD2] overflow-x-auto">
          {stats.goleadores.length > 0 ? (
            <table className="w-full text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="bg-[#F4F1EA] border-b border-[#E2DDD2] text-left text-[11px] font-bold uppercase tracking-wider text-[#4A5568]">
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">Jugador</th>
                  <th className="py-2.5 px-3">Equipo</th>
                  <th className="py-2.5 px-2 text-center">PJ</th>
                  <th className="py-2.5 px-2 text-center">Goles</th>
                  <th className="py-2.5 px-3 text-right">Asist.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECE2]">
                {stats.goleadores.map((g, idx) => (
                  <tr key={`${String(g.jugadorId)}-${g.club}`}>
                    <td className="py-2.5 px-3 font-bold tabular-nums">
                      {idx + 1}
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
                ))}
              </tbody>
            </table>
          ) : (
            <div className="p-8 text-center text-sm text-[#5A6577]">
              No hay estadísticas de jugadores registradas aún.
            </div>
          )}
        </div>
      )}

      {pestana === "porteros" && (
        <div className="rounded-2xl bg-white border border-[#E2DDD2] overflow-x-auto">
          {stats.porteros.length > 0 ? (
            <table className="w-full text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="bg-[#F4F1EA] border-b border-[#E2DDD2] text-left text-[11px] font-bold uppercase tracking-wider text-[#4A5568]">
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">Portero</th>
                  <th className="py-2.5 px-3">Equipo</th>
                  <th className="py-2.5 px-2 text-center">PJ</th>
                  <th className="py-2.5 px-2 text-center">GC</th>
                  <th className="py-2.5 px-3 text-right">Promedio GC/PJ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECE2]">
                {stats.porteros.map((p, idx) => (
                  <tr key={`${String(p.jugadorId)}-${p.club}`}>
                    <td className="py-2.5 px-3 font-bold tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-3 font-semibold">{p.nombre}</td>
                    <td className="py-2.5 px-3 text-[#5A6577]">{p.club}</td>
                    <td className="py-2.5 px-2 text-center tabular-nums">
                      {p.pj}
                    </td>
                    <td className="py-2.5 px-2 text-center font-bold tabular-nums">
                      {p.gc}
                    </td>
                    <td className="py-2.5 px-3 text-right font-extrabold text-[#143D32] tabular-nums">
                      {p.golesPorPartido.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="p-8 text-center text-sm text-[#5A6577]">
              No hay porteros registrados en los equipos de esta competición.
            </div>
          )}
        </div>
      )}

      {pestana === "tarjetas" && (
        <div className="rounded-2xl bg-white border border-[#E2DDD2] overflow-x-auto">
          {stats.tarjetas.length > 0 ? (
            <table className="w-full text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="bg-[#F4F1EA] border-b border-[#E2DDD2] text-left text-[11px] font-bold uppercase tracking-wider text-[#4A5568]">
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">Jugador</th>
                  <th className="py-2.5 px-3">Equipo</th>
                  <th className="py-2.5 px-2 text-center">Amarillas</th>
                  <th className="py-2.5 px-2 text-center">Rojas</th>
                  <th className="py-2.5 px-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECE2]">
                {stats.tarjetas.map((t, idx) => (
                  <tr key={`${String(t.jugadorId)}-${t.club}`}>
                    <td className="py-2.5 px-3 font-bold tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-3 font-semibold">{t.nombre}</td>
                    <td className="py-2.5 px-3 text-[#5A6577]">{t.club}</td>
                    <td className="py-2.5 px-2 text-center tabular-nums">
                      {t.ta}
                    </td>
                    <td className="py-2.5 px-2 text-center tabular-nums">
                      {t.tr}
                    </td>
                    <td className="py-2.5 px-3 text-right font-extrabold tabular-nums">
                      {t.totalTarjetas}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="p-8 text-center text-sm text-[#5A6577]">
              No hay tarjetas registradas aún.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
