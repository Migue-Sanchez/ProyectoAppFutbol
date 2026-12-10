import { useEffect, useMemo, useState } from "react";
import {
  POSICIONES_JUGADOR,
  type Competicion,
  type Equipo,
  type IdEntidad,
  type Jugador,
  type NuevoEquipo,
  type PosicionJugador,
} from "../types/Competicion";
import {
  actualizarEstadisticasPlantilla,
  obtenerJugadoresApi,
  obtenerTemporadaActual,
} from "../services/clubMediaApi";
import { obtenerCategoriaEquipo } from "../utils/competicionStats";
import { Boton } from "./Boton";
import { EscudoClub } from "./EscudoClub";
import { EstadioImagen } from "./EstadioImagen";
import { BanderaPais } from "./Visuales";

interface EquipoDetalleProps {
  equipo: Equipo;
  competiciones: Competicion[];
  onGuardarEquipo: (id: IdEntidad, datos: NuevoEquipo) => Promise<void>;
  onEditarClick: (equipo: Equipo) => void;
  onCerrar: () => void;
}

function AvatarJugador({ jugador }: { jugador: Jugador }) {
  const [errorFoto, setErrorFoto] = useState(false);
  const iniciales = jugador.nombre
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0]?.toUpperCase() ?? "")
    .join("");

  if (jugador.fotoUrl && !errorFoto) {
    return (
      <img
        src={jugador.fotoUrl}
        alt={jugador.nombre}
        onError={() => setErrorFoto(true)}
        className="w-10 h-10 rounded-full object-cover border border-[#E2DDD2] shrink-0 bg-[#FAF8F3]"
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className="w-10 h-10 rounded-full bg-[#143D32]/12 text-[#143D32] border border-[#143D32]/20 flex items-center justify-center text-xs font-extrabold shrink-0"
    >
      {iniciales || "JG"}
    </div>
  );
}

export function EquipoDetalle({
  equipo,
  competiciones,
  onGuardarEquipo,
  onEditarClick,
  onCerrar,
}: EquipoDetalleProps) {
  const esSeleccion = obtenerCategoriaEquipo(equipo) === "seleccion";

  const [nombreJugador, setNombreJugador] = useState("");
  const [dorsal, setDorsal] = useState("");
  const [posicion, setPosicion] = useState<PosicionJugador>("Delantero");
  const [nacionalidad, setNacionalidad] = useState(equipo.pais || "");
  const [edad, setEdad] = useState("");
  const [fotoUrl, setFotoUrl] = useState("");

  const [cargandoPlantilla, setCargandoPlantilla] = useState(false);
  const [actualizandoStats, setActualizandoStats] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);

  useEffect(() => {
    setNacionalidad(equipo.pais || "");
    setMensaje(null);
  }, [equipo.id, equipo.pais]);

  const jugadores = useMemo(() => equipo.jugadores ?? [], [equipo.jugadores]);

  const competicionesAsociadas = useMemo(() => {
    const ids = (
      equipo.competicionesIds ??
      (equipo.competicionId !== undefined ? [equipo.competicionId] : [])
    ).map(String);
    return competiciones.filter((c) => ids.includes(String(c.id)));
  }, [competiciones, equipo]);

  async function persistirJugadores(nuevaLista: Jugador[], textoExito: string) {
    setGuardando(true);
    setMensaje(null);
    try {
      const { id: _id, ...resto } = equipo;
      await onGuardarEquipo(equipo.id, {
        ...resto,
        jugadores: nuevaLista,
      });
      setMensaje(textoExito);
    } catch (err) {
      setMensaje(
        err instanceof Error ? err.message : "No se pudo guardar la plantilla.",
      );
    } finally {
      setGuardando(false);
    }
  }

  async function handleAgregarJugador(e: React.FormEvent) {
    e.preventDefault();
    if (!nombreJugador.trim()) return;

    const nuevo: Jugador = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      nombre: nombreJugador.trim(),
      dorsal: dorsal.trim() ? Number(dorsal) : undefined,
      posicion,
      nacionalidad: nacionalidad.trim() || equipo.pais || undefined,
      edad: edad.trim() ? Number(edad) : undefined,
      fotoUrl: fotoUrl.trim() || undefined,
      estadisticas: {
        partidos: 0,
        goles: 0,
        asistencias: 0,
        golesEncajados: 0,
        tarjetasAmarillas: 0,
        tarjetasRojas: 0,
      },
    };

    await persistirJugadores(
      [...jugadores, nuevo],
      `Jugador "${nuevo.nombre}" añadido a la plantilla.`,
    );
    setNombreJugador("");
    setDorsal("");
    setEdad("");
    setFotoUrl("");
  }

  async function handleActualizarFotoJugador(
    jugadorId: IdEntidad,
    nuevaFotoUrl: string,
  ) {
    const actualizada = jugadores.map((j) =>
      String(j.id) === String(jugadorId)
        ? { ...j, fotoUrl: nuevaFotoUrl.trim() || undefined }
        : j,
    );
    await persistirJugadores(actualizada, "Foto del jugador actualizada.");
  }

  async function handleEliminarJugador(jugadorId: IdEntidad) {
    const filtrados = jugadores.filter(
      (j) => String(j.id) !== String(jugadorId),
    );
    await persistirJugadores(filtrados, "Jugador eliminado de la plantilla.");
  }

  async function handleImportarPlantillaApi() {
    setCargandoPlantilla(true);
    setMensaje(null);
    try {
      const temporada = obtenerTemporadaActual();
      const jugadoresApi = await obtenerJugadoresApi(equipo.nombre);
      if (jugadoresApi.length === 0) {
        setMensaje(
          `No se encontraron jugadores en la API gratuita para "${equipo.nombre}" (${temporada}). Puedes añadirlos manualmente.`,
        );
        return;
      }

      const existentesPorNombre = new Set(
        jugadores.map((j) => j.nombre.trim().toLowerCase()),
      );
      const combinados = [
        ...jugadores,
        ...jugadoresApi.filter(
          (j) => !existentesPorNombre.has(j.nombre.trim().toLowerCase()),
        ),
      ];

      await persistirJugadores(
        combinados,
        `Plantilla actualizada con ${jugadoresApi.length} jugadores de la API (${temporada}).`,
      );
    } catch (err) {
      setMensaje(
        err instanceof Error
          ? err.message
          : "Error al consultar la plantilla en la API.",
      );
    } finally {
      setCargandoPlantilla(false);
    }
  }

  async function handleActualizarEstadisticasApi() {
    setActualizandoStats(true);
    setMensaje(null);
    try {
      const temporada = obtenerTemporadaActual();
      const actualizada = await actualizarEstadisticasPlantilla(
        equipo.nombre,
        jugadores,
      );
      await persistirJugadores(
        actualizada,
        `Estadísticas revisadas (${temporada}). Las estadísticas detalladas por temporada se activan al conectar una API de pago.`,
      );
    } catch (err) {
      setMensaje(
        err instanceof Error
          ? err.message
          : "No se pudieron actualizar las estadísticas.",
      );
    } finally {
      setActualizandoStats(false);
    }
  }

  return (
    <div className="space-y-6 text-[#1E242B]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2DDD2]">
        <div className="flex items-center gap-4">
          <EscudoClub
            nombre={equipo.nombre}
            escudoUrlManual={equipo.escudoUrl}
            claseImagen="w-16 h-16"
          />
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-xl sm:text-2xl font-bold text-[#143D32]">
                {equipo.nombre}
              </h3>
              {esSeleccion && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#1D4E6E]/15 text-[#1D4E6E]">
                  Selección nacional
                </span>
              )}
            </div>
            <p className="text-sm text-[#4A5568] mt-1 flex items-center gap-2 flex-wrap">
              <BanderaPais pais={equipo.pais} />
              <span>
                {esSeleccion
                  ? `${equipo.pais} · ${equipo.estadio} (${equipo.ciudad})`
                  : `${equipo.ciudad}, ${equipo.pais} · ${equipo.estadio}`}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Boton
            variante="secondary"
            onClick={() => {
              onCerrar();
              onEditarClick(equipo);
            }}
          >
            Editar ficha
          </Boton>
        </div>
      </div>

      <EstadioImagen
        nombreEquipo={equipo.nombre}
        nombreEstadio={equipo.estadio}
        estadioUrlManual={equipo.estadioUrl}
      />

      {competicionesAsociadas.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {competicionesAsociadas.map((c) => (
            <span
              key={String(c.id)}
              className="px-3 py-1 rounded-xl bg-[#FAF8F3] border border-[#E2DDD2] text-xs font-semibold text-[#143D32]"
            >
              {c.nombre}
            </span>
          ))}
        </div>
      )}

      <section className="space-y-4 pt-2 border-t border-[#E2DDD2]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-[#143D32]">
              Plantilla ({jugadores.length})
            </h4>
            <p className="text-xs text-[#5A6577]">
              Añade jugadores manualmente (con foto si lo deseas) o sincroniza
              desde la API.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Boton
              variante="secondary"
              onClick={() => void handleImportarPlantillaApi()}
              cargando={cargandoPlantilla || guardando}
            >
              Cargar plantilla API
            </Boton>
            <Boton
              variante="secondary"
              onClick={() => void handleActualizarEstadisticasApi()}
              cargando={actualizandoStats || guardando}
            >
              Actualizar stats
            </Boton>
          </div>
        </div>

        {mensaje && (
          <div className="p-3 rounded-xl bg-[#1D4E6E]/10 border border-[#1D4E6E]/25 text-xs text-[#1D4E6E] font-medium">
            {mensaje}
          </div>
        )}

        <form
          onSubmit={(e) => void handleAgregarJugador(e)}
          className="grid grid-cols-1 sm:grid-cols-6 gap-2 p-3.5 rounded-xl bg-[#FAF8F3] border border-[#E2DDD2]"
        >
          <input
            type="text"
            placeholder="Nombre jugador *"
            value={nombreJugador}
            onChange={(e) => setNombreJugador(e.target.value)}
            className="sm:col-span-2 min-h-[38px] px-3 rounded-lg border border-[#C7C1B5] bg-white text-xs sm:text-sm"
          />
          <select
            value={posicion}
            onChange={(e) => setPosicion(e.target.value as PosicionJugador)}
            className="min-h-[38px] px-2.5 rounded-lg border border-[#C7C1B5] bg-white text-xs sm:text-sm"
          >
            {POSICIONES_JUGADOR.map((pos) => (
              <option key={pos} value={pos}>
                {pos}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={1}
            max={99}
            placeholder="Dorsal"
            value={dorsal}
            onChange={(e) => setDorsal(e.target.value)}
            className="min-h-[38px] px-2.5 rounded-lg border border-[#C7C1B5] bg-white text-xs sm:text-sm"
          />
          <input
            type="number"
            min={14}
            max={50}
            placeholder="Edad"
            value={edad}
            onChange={(e) => setEdad(e.target.value)}
            className="min-h-[38px] px-2.5 rounded-lg border border-[#C7C1B5] bg-white text-xs sm:text-sm"
          />
          <Boton type="submit" variante="primary" cargando={guardando}>
            Añadir
          </Boton>
          <input
            type="url"
            placeholder="URL foto jugador (opcional)"
            value={fotoUrl}
            onChange={(e) => setFotoUrl(e.target.value)}
            className="sm:col-span-6 min-h-[38px] px-3 rounded-lg border border-[#C7C1B5] bg-white text-xs sm:text-sm"
          />
        </form>

        {jugadores.length > 0 ? (
          <div className="divide-y divide-[#F0ECE2] rounded-2xl bg-white border border-[#E2DDD2]">
            {jugadores.map((jug) => (
              <div
                key={String(jug.id)}
                className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <AvatarJugador jugador={jug} />
                  <div className="min-w-0">
                    <p className="font-semibold text-[#1E242B] truncate">
                      {jug.dorsal !== undefined ? `#${jug.dorsal} ` : ""}
                      {jug.nombre}
                    </p>
                    <p className="text-xs text-[#5A6577] truncate">
                      {jug.posicion}
                      {jug.edad !== undefined ? ` · ${jug.edad} años` : ""}
                      {jug.nacionalidad ? ` · ${jug.nacionalidad}` : ""}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const url = window.prompt(
                        `URL de la foto para ${jug.nombre}:`,
                        jug.fotoUrl ?? "",
                      );
                      if (url !== null) {
                        void handleActualizarFotoJugador(jug.id, url);
                      }
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[#EFECE4] hover:bg-[#E2DDD2] text-[#1E242B] text-xs font-semibold cursor-pointer"
                    title="Cambiar foto del jugador"
                  >
                    Foto
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleEliminarJugador(jug.id)}
                    className="min-w-[32px] min-h-[32px] rounded-lg text-[#882938] hover:bg-[#882938]/10 text-xs font-bold cursor-pointer"
                    title="Quitar jugador"
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6 rounded-xl border border-dashed border-[#C7C1B5] text-center text-sm text-[#5A6577]">
            No hay jugadores cargados en esta plantilla todavía.
          </div>
        )}
      </section>
    </div>
  );
}
