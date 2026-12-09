import { useEffect, useMemo, useState } from "react";
import {
  POSICIONES_JUGADOR,
  type Competicion,
  type Equipo,
  type Jugador,
  type NuevoEquipo,
  type PosicionJugador,
} from "../types/Competicion";
import {
  actualizarEstadisticasPlantilla,
  obtenerJugadoresApi,
  obtenerTemporadaActual,
} from "../services/clubMediaApi";
import { Boton } from "./Boton";
import { EscudoClub } from "./EscudoClub";
import { EstadioImagen } from "./EstadioImagen";
import { BanderaPais } from "./Visuales";

interface EquipoDetalleProps {
  equipo: Equipo;
  competiciones: Competicion[];
  onGuardarEquipo: (id: Equipo["id"], datos: NuevoEquipo) => Promise<void>;
  onEditarClick: (equipo: Equipo) => void;
  onCerrar: () => void;
}

type OrdenTabla =
  | "dorsal"
  | "partidos"
  | "goles"
  | "asistencias"
  | "minutos"
  | "amarillas"
  | "rojas";

type CampoEstadisticaEditable =
  | "partidos"
  | "goles"
  | "asistencias"
  | "minutos"
  | "tarjetasAmarillas"
  | "tarjetasRojas";

function AvatarJugador({
  nombre,
  fotoUrl,
}: {
  nombre: string;
  fotoUrl?: string;
}) {
  const [errorImg, setErrorImg] = useState(false);

  const iniciales = useMemo(() => {
    const partes = nombre.trim().split(/\s+/).filter(Boolean);
    if (partes.length >= 2) {
      return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
    }
    return nombre.slice(0, 2).toUpperCase() || "JG";
  }, [nombre]);

  if (fotoUrl && !errorImg) {
    return (
      <img
        src={fotoUrl}
        alt={nombre}
        onError={() => setErrorImg(true)}
        className="w-9 h-9 rounded-full object-cover object-top border border-[#D4CFC3] bg-[#F4F1EA] shrink-0"
      />
    );
  }

  return (
    <span className="w-9 h-9 rounded-full bg-[#1D4E6E]/15 text-[#1D4E6E] border border-[#1D4E6E]/25 text-xs font-bold flex items-center justify-center shrink-0">
      {iniciales}
    </span>
  );
}

export function EquipoDetalle({
  equipo,
  competiciones,
  onGuardarEquipo,
  onEditarClick,
  onCerrar,
}: EquipoDetalleProps) {
  const temporadaActual = useMemo(() => obtenerTemporadaActual(), []);

  const [jugadores, setJugadores] = useState<Jugador[]>(equipo.jugadores ?? []);
  const [filtroPosicion, setFiltroPosicion] = useState<
    PosicionJugador | "Todas"
  >("Todas");
  const [vistaPlantilla, setVistaPlantilla] = useState<"tabla" | "tarjetas">(
    "tabla",
  );
  const [ordenTabla, setOrdenTabla] = useState<OrdenTabla>("dorsal");

  const [nombreJugador, setNombreJugador] = useState("");
  const [dorsalJugador, setDorsalJugador] = useState("");
  const [posicionJugador, setPosicionJugador] =
    useState<PosicionJugador>("Centrocampista");
  const [nacionalidadJugador, setNacionalidadJugador] = useState("");

  const [cargandoApi, setCargandoApi] = useState(false);
  const [actualizandoStats, setActualizandoStats] = useState(false);
  const [guardandoPlantilla, setGuardandoPlantilla] = useState(false);
  const [mensajeEstado, setMensajeEstado] = useState<string | null>(null);
  const [hayCambiosSinGuardar, setHayCambiosSinGuardar] = useState(false);

  useEffect(() => {
    setJugadores(equipo.jugadores ?? []);
    setHayCambiosSinGuardar(false);
    setMensajeEstado(null);
  }, [equipo.id]);

  const nombresCompeticiones = useMemo(() => {
    const ids = new Set(
      (
        equipo.competicionesIds ??
        (equipo.competicionId !== undefined ? [equipo.competicionId] : [])
      ).map(String),
    );
    return competiciones
      .filter((c) => ids.has(String(c.id)))
      .map((c) => c.nombre);
  }, [equipo, competiciones]);

  const jugadoresFiltrados = useMemo(() => {
    const lista =
      filtroPosicion === "Todas"
        ? jugadores
        : jugadores.filter((j) => j.posicion === filtroPosicion);

    return [...lista].sort((a, b) => {
      if (ordenTabla === "partidos") {
        return (
          (b.estadisticas?.partidos ?? 0) - (a.estadisticas?.partidos ?? 0)
        );
      }
      if (ordenTabla === "goles") {
        return (b.estadisticas?.goles ?? 0) - (a.estadisticas?.goles ?? 0);
      }
      if (ordenTabla === "asistencias") {
        return (
          (b.estadisticas?.asistencias ?? 0) -
          (a.estadisticas?.asistencias ?? 0)
        );
      }
      if (ordenTabla === "minutos") {
        return (b.estadisticas?.minutos ?? 0) - (a.estadisticas?.minutos ?? 0);
      }
      if (ordenTabla === "amarillas") {
        return (
          (b.estadisticas?.tarjetasAmarillas ?? 0) -
          (a.estadisticas?.tarjetasAmarillas ?? 0)
        );
      }
      if (ordenTabla === "rojas") {
        return (
          (b.estadisticas?.tarjetasRojas ?? 0) -
          (a.estadisticas?.tarjetasRojas ?? 0)
        );
      }

      const da = a.dorsal ?? 999;
      const db = b.dorsal ?? 999;
      if (da !== db) return da - db;
      return a.nombre.localeCompare(b.nombre);
    });
  }, [jugadores, filtroPosicion, ordenTabla]);

  const resumenTemporada = useMemo(() => {
    return jugadores.reduce(
      (acc, j) => {
        acc.goles += j.estadisticas?.goles ?? 0;
        acc.asistencias += j.estadisticas?.asistencias ?? 0;
        acc.minutos += j.estadisticas?.minutos ?? 0;
        acc.amarillas += j.estadisticas?.tarjetasAmarillas ?? 0;
        acc.rojas += j.estadisticas?.tarjetasRojas ?? 0;
        return acc;
      },
      { goles: 0, asistencias: 0, minutos: 0, amarillas: 0, rojas: 0 },
    );
  }, [jugadores]);

  async function handleImportarPlantillaApi(forzar = false) {
    setCargandoApi(true);
    setMensajeEstado(null);
    try {
      const encontrados = await obtenerJugadoresApi(equipo.nombre, forzar);
      if (encontrados.length === 0) {
        setMensajeEstado(
          "No se pudo recuperar la plantilla desde las fuentes gratuitas para este club. Puedes añadir jugadores manualmente.",
        );
        return;
      }
      setJugadores(encontrados);
      setHayCambiosSinGuardar(true);
      setMensajeEstado(
        `Plantilla cargada (${encontrados.length} jugadores · temporada ${temporadaActual}). Pulsa "Guardar plantilla" para conservar los datos.`,
      );
    } finally {
      setCargandoApi(false);
    }
  }

  async function handleActualizarEstadisticas() {
    if (jugadores.length === 0) return;
    setActualizandoStats(true);
    setMensajeEstado(null);
    try {
      const actualizados = await actualizarEstadisticasPlantilla(
        equipo.nombre,
        jugadores,
      );
      setJugadores(actualizados);
      setHayCambiosSinGuardar(true);
      setMensajeEstado(
        `Estadísticas consultadas para la temporada ${temporadaActual} (PJ, Goles, Asist., Min., TA, TR). Si la fuente gratuita no devuelve tarjetas o goles, puedes editarlos directamente en la tabla y pulsar "Guardar plantilla".`,
      );
    } finally {
      setActualizandoStats(false);
    }
  }

  function handleEditarCampoEstadistica(
    idJugador: string,
    campo: CampoEstadisticaEditable,
    valorStr: string,
  ) {
    const valorNum = Math.max(0, Number(valorStr) || 0);
    setJugadores((prev) =>
      prev.map((j) => {
        if (j.id !== idJugador) return j;
        const actual = j.estadisticas ?? {
          temporada: temporadaActual,
          partidos: 0,
          goles: 0,
          asistencias: 0,
          minutos: 0,
          tarjetasAmarillas: 0,
          tarjetasRojas: 0,
        };
        return {
          ...j,
          estadisticas: {
            ...actual,
            temporada: temporadaActual,
            [campo]: valorNum,
          },
        };
      }),
    );
    setHayCambiosSinGuardar(true);
  }

  function handleAgregarJugador(e: React.FormEvent) {
    e.preventDefault();
    const nombreLimpio = nombreJugador.trim();
    if (!nombreLimpio) return;

    const dorsalNum = dorsalJugador.trim() ? Number(dorsalJugador) : undefined;
    const nuevo: Jugador = {
      id: `jug-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      nombre: nombreLimpio,
      dorsal:
        dorsalNum !== undefined && Number.isFinite(dorsalNum) && dorsalNum > 0
          ? dorsalNum
          : undefined,
      posicion: posicionJugador,
      nacionalidad: nacionalidadJugador.trim() || undefined,
      estadisticas: {
        temporada: temporadaActual,
        partidos: 0,
        goles: 0,
        asistencias: 0,
        minutos: 0,
        tarjetasAmarillas: 0,
        tarjetasRojas: 0,
      },
    };

    setJugadores((prev) => [...prev, nuevo]);
    setNombreJugador("");
    setDorsalJugador("");
    setNacionalidadJugador("");
    setHayCambiosSinGuardar(true);
    setMensajeEstado(null);
  }

  function handleEliminarJugador(idJugador: string) {
    setJugadores((prev) => prev.filter((j) => j.id !== idJugador));
    setHayCambiosSinGuardar(true);
  }

  async function handlePersistirPlantilla() {
    setGuardandoPlantilla(true);
    setMensajeEstado(null);
    try {
      const { id: _id, ...resto } = equipo;
      await onGuardarEquipo(equipo.id, {
        ...resto,
        jugadores,
      });
      setHayCambiosSinGuardar(false);
      setMensajeEstado(
        "Plantilla y estadísticas de la temporada guardadas en la base de datos.",
      );
    } catch (err) {
      setMensajeEstado(
        err instanceof Error ? err.message : "No se pudo guardar la plantilla.",
      );
    } finally {
      setGuardandoPlantilla(false);
    }
  }

  return (
    <div className="space-y-6 text-[#1E242B]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2DDD2]">
        <div className="flex items-center gap-4">
          <EscudoClub
            nombre={equipo.nombre}
            escudoUrlManual={equipo.escudoUrl}
            claseImagen="w-14 h-14"
          />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-xl sm:text-2xl font-bold text-[#143D32]">
                {equipo.nombre}
              </h3>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  equipo.activo
                    ? "bg-[#143D32]/15 text-[#143D32]"
                    : "bg-[#882938]/15 text-[#882938]"
                }`}
              >
                {equipo.activo ? "Activo" : "Inactivo"}
              </span>
            </div>
            <p className="text-sm text-[#4A5568] mt-1 flex items-center gap-2 flex-wrap">
              <BanderaPais pais={equipo.pais} />
              <span>
                {equipo.ciudad}, {equipo.pais}
              </span>
              <span>•</span>
              <span>Fundado en {equipo.fechaFuncadion}</span>
            </p>
          </div>
        </div>

        <Boton
          variante="secondary"
          onClick={() => {
            onCerrar();
            onEditarClick(equipo);
          }}
        >
          Editar datos del club
        </Boton>
      </div>

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-bold uppercase tracking-wider text-[#143D32]">
            Campo de fútbol
          </h4>
          {equipo.estadio && (
            <span className="text-xs text-[#5A6577]">{equipo.estadio}</span>
          )}
        </div>
        <EstadioImagen
          nombreEquipo={equipo.nombre}
          nombreEstadio={equipo.estadio}
          estadioUrlManual={equipo.estadioUrl}
        />
      </section>

      <section className="space-y-2">
        <h4 className="text-sm font-bold uppercase tracking-wider text-[#143D32]">
          Competiciones inscritas
        </h4>
        {nombresCompeticiones.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {nombresCompeticiones.map((nombre) => (
              <span
                key={nombre}
                className="px-3 py-1.5 rounded-lg bg-[#1D4E6E]/10 text-[#1D4E6E] text-xs font-semibold border border-[#1D4E6E]/20"
              >
                {nombre}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-sm text-[#5A6577]">
            Este club aún no tiene competiciones asignadas.
          </p>
        )}
      </section>

      <section className="space-y-4 pt-2 border-t border-[#E2DDD2]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-[#143D32]">
              Plantilla y estadísticas ({jugadores.length}) · Temporada{" "}
              {temporadaActual}
            </h4>
            <p className="text-xs text-[#5A6577]">
              Totales temporada: <strong>{resumenTemporada.goles}</strong> goles
              · <strong>{resumenTemporada.asistencias}</strong> asist. ·{" "}
              <strong>
                {resumenTemporada.minutos.toLocaleString("es-ES")}
              </strong>{" "}
              min. · <strong>{resumenTemporada.amarillas}</strong> TA ·{" "}
              <strong>{resumenTemporada.rojas}</strong> TR
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Boton
              variante="secondary"
              onClick={() =>
                void handleImportarPlantillaApi(jugadores.length > 0)
              }
              cargando={cargandoApi}
            >
              {cargandoApi
                ? "Consultando API..."
                : jugadores.length > 0
                  ? "Recargar plantilla API"
                  : "Cargar desde API"}
            </Boton>

            {jugadores.length > 0 && (
              <Boton
                variante="secondary"
                onClick={() => void handleActualizarEstadisticas()}
                cargando={actualizandoStats}
              >
                {actualizandoStats
                  ? "Actualizando..."
                  : "Actualizar estadísticas"}
              </Boton>
            )}

            {hayCambiosSinGuardar && (
              <Boton
                variante="primary"
                onClick={handlePersistirPlantilla}
                cargando={guardandoPlantilla}
              >
                {guardandoPlantilla ? "Guardando..." : "Guardar plantilla"}
              </Boton>
            )}
          </div>
        </div>

        {mensajeEstado && (
          <div className="p-3 rounded-lg bg-[#1D4E6E]/10 border border-[#1D4E6E]/25 text-xs text-[#1D4E6E] font-medium">
            {mensajeEstado}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(["Todas", ...POSICIONES_JUGADOR] as const).map((pos) => {
              const activo = filtroPosicion === pos;
              return (
                <button
                  key={pos}
                  type="button"
                  onClick={() => setFiltroPosicion(pos)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    activo
                      ? "bg-[#143D32] text-white"
                      : "bg-[#EFECE4] text-[#1E242B] hover:bg-[#E2DDD2]"
                  }`}
                >
                  {pos}
                </button>
              );
            })}
          </div>

          <div className="inline-flex rounded-lg bg-[#EFECE4] p-1 border border-[#DDD7CA]">
            <button
              type="button"
              onClick={() => setVistaPlantilla("tabla")}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition cursor-pointer ${
                vistaPlantilla === "tabla"
                  ? "bg-white text-[#143D32] shadow-xs"
                  : "text-[#5A6577] hover:text-[#1E242B]"
              }`}
            >
              Tabla estadísticas
            </button>
            <button
              type="button"
              onClick={() => setVistaPlantilla("tarjetas")}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition cursor-pointer ${
                vistaPlantilla === "tarjetas"
                  ? "bg-white text-[#143D32] shadow-xs"
                  : "text-[#5A6577] hover:text-[#1E242B]"
              }`}
            >
              Tarjetas
            </button>
          </div>
        </div>

        <form
          onSubmit={handleAgregarJugador}
          className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-3 rounded-xl bg-[#EFECE4]/70 border border-[#DDD7CA]"
        >
          <input
            type="number"
            min={1}
            max={99}
            placeholder="Dorsal"
            value={dorsalJugador}
            onChange={(e) => setDorsalJugador(e.target.value)}
            className="sm:col-span-2 min-h-[40px] px-3 rounded-lg border border-[#C7C1B5] bg-white text-sm"
          />
          <input
            type="text"
            placeholder="Nombre del jugador *"
            value={nombreJugador}
            onChange={(e) => setNombreJugador(e.target.value)}
            className="sm:col-span-4 min-h-[40px] px-3 rounded-lg border border-[#C7C1B5] bg-white text-sm"
          />
          <select
            value={posicionJugador}
            onChange={(e) =>
              setPosicionJugador(e.target.value as PosicionJugador)
            }
            className="sm:col-span-3 min-h-[40px] px-3 rounded-lg border border-[#C7C1B5] bg-white text-sm"
          >
            {POSICIONES_JUGADOR.map((pos) => (
              <option key={pos} value={pos}>
                {pos}
              </option>
            ))}
          </select>
          <input
            type="text"
            placeholder="País (opcional)"
            value={nacionalidadJugador}
            onChange={(e) => setNacionalidadJugador(e.target.value)}
            className="sm:col-span-2 min-h-[40px] px-3 rounded-lg border border-[#C7C1B5] bg-white text-sm"
          />
          <button
            type="submit"
            className="sm:col-span-1 min-h-[40px] px-3 rounded-lg bg-[#143D32] text-white font-bold text-sm hover:bg-[#0F2F26] cursor-pointer"
            title="Añadir jugador"
          >
            +
          </button>
        </form>

        {jugadoresFiltrados.length > 0 ? (
          vistaPlantilla === "tabla" ? (
            <div className="overflow-x-auto rounded-xl border border-[#E2DDD2] bg-white max-h-96 overflow-y-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead className="bg-[#F6F4EF] text-[#4A5568] uppercase text-[11px] tracking-wider sticky top-0 z-10 border-b border-[#E2DDD2]">
                  <tr>
                    <th className="py-2.5 px-3">
                      <button
                        type="button"
                        onClick={() => setOrdenTabla("dorsal")}
                        className="font-bold hover:text-[#143D32] cursor-pointer"
                      >
                        # {ordenTabla === "dorsal" ? "↓" : ""}
                      </button>
                    </th>
                    <th className="py-2.5 px-3">Jugador</th>
                    <th className="py-2.5 px-3">Posición</th>
                    <th className="py-2.5 px-2 text-center">
                      <button
                        type="button"
                        onClick={() => setOrdenTabla("partidos")}
                        className="font-bold hover:text-[#143D32] cursor-pointer"
                      >
                        PJ {ordenTabla === "partidos" ? "↓" : ""}
                      </button>
                    </th>
                    <th className="py-2.5 px-2 text-center">
                      <button
                        type="button"
                        onClick={() => setOrdenTabla("goles")}
                        className="font-bold hover:text-[#143D32] cursor-pointer"
                      >
                        Goles {ordenTabla === "goles" ? "↓" : ""}
                      </button>
                    </th>
                    <th className="py-2.5 px-2 text-center">
                      <button
                        type="button"
                        onClick={() => setOrdenTabla("asistencias")}
                        className="font-bold hover:text-[#143D32] cursor-pointer"
                      >
                        Asist. {ordenTabla === "asistencias" ? "↓" : ""}
                      </button>
                    </th>
                    <th className="py-2.5 px-2 text-center">
                      <button
                        type="button"
                        onClick={() => setOrdenTabla("minutos")}
                        className="font-bold hover:text-[#143D32] cursor-pointer"
                      >
                        Min. {ordenTabla === "minutos" ? "↓" : ""}
                      </button>
                    </th>
                    <th className="py-2.5 px-2 text-center">
                      <button
                        type="button"
                        onClick={() => setOrdenTabla("amarillas")}
                        className="font-bold hover:text-[#143D32] cursor-pointer"
                      >
                        TA {ordenTabla === "amarillas" ? "↓" : ""}
                      </button>
                    </th>
                    <th className="py-2.5 px-2 text-center">
                      <button
                        type="button"
                        onClick={() => setOrdenTabla("rojas")}
                        className="font-bold hover:text-[#143D32] cursor-pointer"
                      >
                        TR {ordenTabla === "rojas" ? "↓" : ""}
                      </button>
                    </th>
                    <th className="py-2.5 px-2 text-right"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE4]">
                  {jugadoresFiltrados.map((jugador) => {
                    const stats = jugador.estadisticas ?? {
                      temporada: temporadaActual,
                      partidos: 0,
                      goles: 0,
                      asistencias: 0,
                      minutos: 0,
                      tarjetasAmarillas: 0,
                      tarjetasRojas: 0,
                    };
                    return (
                      <tr
                        key={jugador.id}
                        className="hover:bg-[#FAF8F3] transition-colors"
                      >
                        <td className="py-2 px-3 font-bold text-[#143D32] tabular-nums">
                          {jugador.dorsal ?? "-"}
                        </td>
                        <td className="py-2 px-3">
                          <div className="flex items-center gap-2.5 min-w-[160px]">
                            <AvatarJugador
                              nombre={jugador.nombre}
                              fotoUrl={jugador.fotoUrl}
                            />
                            <div className="min-w-0">
                              <p className="font-semibold text-[#1E242B] truncate">
                                {jugador.nombre}
                              </p>
                              {jugador.nacionalidad && (
                                <p className="text-[11px] text-[#6B7280] truncate">
                                  {jugador.nacionalidad}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-2 px-3 text-xs text-[#4A5568]">
                          <span className="px-2 py-0.5 rounded-md bg-[#EFECE4] font-medium">
                            {jugador.posicion}
                          </span>
                        </td>
                        <td className="py-2 px-1.5 text-center">
                          <input
                            type="number"
                            min={0}
                            value={stats.partidos}
                            onChange={(e) =>
                              handleEditarCampoEstadistica(
                                jugador.id,
                                "partidos",
                                e.target.value,
                              )
                            }
                            className="w-12 text-center py-1 rounded border border-[#DDD7CA] bg-[#FAF8F3] font-semibold tabular-nums"
                          />
                        </td>
                        <td className="py-2 px-1.5 text-center">
                          <input
                            type="number"
                            min={0}
                            value={stats.goles}
                            onChange={(e) =>
                              handleEditarCampoEstadistica(
                                jugador.id,
                                "goles",
                                e.target.value,
                              )
                            }
                            className="w-12 text-center py-1 rounded border border-[#DDD7CA] bg-[#FAF8F3] font-bold text-[#143D32] tabular-nums"
                          />
                        </td>
                        <td className="py-2 px-1.5 text-center">
                          <input
                            type="number"
                            min={0}
                            value={stats.asistencias}
                            onChange={(e) =>
                              handleEditarCampoEstadistica(
                                jugador.id,
                                "asistencias",
                                e.target.value,
                              )
                            }
                            className="w-12 text-center py-1 rounded border border-[#DDD7CA] bg-[#FAF8F3] font-bold text-[#1D4E6E] tabular-nums"
                          />
                        </td>
                        <td className="py-2 px-1.5 text-center">
                          <input
                            type="number"
                            min={0}
                            value={stats.minutos}
                            onChange={(e) =>
                              handleEditarCampoEstadistica(
                                jugador.id,
                                "minutos",
                                e.target.value,
                              )
                            }
                            className="w-16 text-center py-1 rounded border border-[#DDD7CA] bg-[#FAF8F3] tabular-nums"
                          />
                        </td>
                        <td className="py-2 px-1.5 text-center">
                          <input
                            type="number"
                            min={0}
                            value={stats.tarjetasAmarillas}
                            onChange={(e) =>
                              handleEditarCampoEstadistica(
                                jugador.id,
                                "tarjetasAmarillas",
                                e.target.value,
                              )
                            }
                            className="w-12 text-center py-1 rounded border border-[#E6D699] bg-[#FFFBEB] font-bold text-[#92400E] tabular-nums"
                          />
                        </td>
                        <td className="py-2 px-1.5 text-center">
                          <input
                            type="number"
                            min={0}
                            value={stats.tarjetasRojas}
                            onChange={(e) =>
                              handleEditarCampoEstadistica(
                                jugador.id,
                                "tarjetasRojas",
                                e.target.value,
                              )
                            }
                            className="w-12 text-center py-1 rounded border border-[#E7B5BC] bg-[#FEF2F2] font-bold text-[#882938] tabular-nums"
                          />
                        </td>
                        <td className="py-2 px-2 text-right">
                          <button
                            type="button"
                            onClick={() => handleEliminarJugador(jugador.id)}
                            className="w-7 h-7 rounded-md text-[#882938] hover:bg-[#882938]/10 text-xs font-bold cursor-pointer"
                            title="Quitar de la plantilla"
                          >
                            ✕
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-80 overflow-y-auto pr-1">
              {jugadoresFiltrados.map((jugador) => {
                const stats = jugador.estadisticas;
                return (
                  <div
                    key={jugador.id}
                    className="p-3 rounded-xl bg-white border border-[#E2DDD2] space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AvatarJugador
                          nombre={jugador.nombre}
                          fotoUrl={jugador.fotoUrl}
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#1E242B] truncate">
                            {jugador.dorsal ? `#${jugador.dorsal} ` : ""}
                            {jugador.nombre}
                          </p>
                          <p className="text-xs text-[#5A6577] truncate">
                            {jugador.posicion}
                            {jugador.nacionalidad
                              ? ` · ${jugador.nacionalidad}`
                              : ""}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleEliminarJugador(jugador.id)}
                        className="min-w-[34px] min-h-[34px] rounded-lg text-[#882938] hover:bg-[#882938]/10 text-xs font-bold cursor-pointer shrink-0"
                        title="Quitar de la plantilla"
                      >
                        ✕
                      </button>
                    </div>

                    {stats && (
                      <div className="grid grid-cols-6 gap-1 pt-2 border-t border-[#EFECE4] text-center text-[11px]">
                        <div className="bg-[#F6F4EF] rounded-md py-1">
                          <span className="block text-[#6B7280]">PJ</span>
                          <strong className="text-[#1E242B]">
                            {stats.partidos}
                          </strong>
                        </div>
                        <div className="bg-[#F6F4EF] rounded-md py-1">
                          <span className="block text-[#6B7280]">Goles</span>
                          <strong className="text-[#143D32]">
                            {stats.goles}
                          </strong>
                        </div>
                        <div className="bg-[#F6F4EF] rounded-md py-1">
                          <span className="block text-[#6B7280]">Asist.</span>
                          <strong className="text-[#1D4E6E]">
                            {stats.asistencias}
                          </strong>
                        </div>
                        <div className="bg-[#F6F4EF] rounded-md py-1">
                          <span className="block text-[#6B7280]">Min.</span>
                          <strong className="text-[#1E242B]">
                            {stats.minutos}
                          </strong>
                        </div>
                        <div className="bg-[#FFFBEB] rounded-md py-1">
                          <span className="block text-[#92400E]">TA</span>
                          <strong className="text-[#92400E]">
                            {stats.tarjetasAmarillas}
                          </strong>
                        </div>
                        <div className="bg-[#FEF2F2] rounded-md py-1">
                          <span className="block text-[#882938]">TR</span>
                          <strong className="text-[#882938]">
                            {stats.tarjetasRojas}
                          </strong>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )
        ) : (
          <div className="p-6 rounded-xl border border-dashed border-[#C7C1B5] text-center text-sm text-[#5A6577]">
            No hay jugadores en esta vista. Pulsa{" "}
            <strong className="text-[#143D32]">Cargar desde API</strong> o añade
            el primer jugador arriba.
          </div>
        )}
      </section>
    </div>
  );
}
