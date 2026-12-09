import { useMemo, useState } from "react";
import {
  POSICIONES_JUGADOR,
  type Competicion,
  type Equipo,
  type Jugador,
  type NuevoEquipo,
  type PosicionJugador,
} from "../types/Competicion";
import { obtenerJugadoresApi } from "../services/clubMediaApi";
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

export function EquipoDetalle({
  equipo,
  competiciones,
  onGuardarEquipo,
  onEditarClick,
  onCerrar,
}: EquipoDetalleProps) {
  const [jugadores, setJugadores] = useState<Jugador[]>(equipo.jugadores ?? []);
  const [filtroPosicion, setFiltroPosicion] = useState<
    PosicionJugador | "Todas"
  >("Todas");

  const [nombreJugador, setNombreJugador] = useState("");
  const [dorsalJugador, setDorsalJugador] = useState("");
  const [posicionJugador, setPosicionJugador] =
    useState<PosicionJugador>("Centrocampista");
  const [nacionalidadJugador, setNacionalidadJugador] = useState("");

  const [cargandoApi, setCargandoApi] = useState(false);
  const [guardandoPlantilla, setGuardandoPlantilla] = useState(false);
  const [mensajeEstado, setMensajeEstado] = useState<string | null>(null);
  const [hayCambiosSinGuardar, setHayCambiosSinGuardar] = useState(false);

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
      const da = a.dorsal ?? 999;
      const db = b.dorsal ?? 999;
      if (da !== db) return da - db;
      return a.nombre.localeCompare(b.nombre);
    });
  }, [jugadores, filtroPosicion]);

  async function handleImportarPlantillaApi() {
    setCargandoApi(true);
    setMensajeEstado(null);
    try {
      const encontrados = await obtenerJugadoresApi(equipo.nombre);
      if (encontrados.length === 0) {
        setMensajeEstado(
          "No se encontraron jugadores en la API para este club. Puedes añadirlos manualmente.",
        );
        return;
      }
      setJugadores(encontrados);
      setHayCambiosSinGuardar(true);
      setMensajeEstado(
        `Se cargaron ${encontrados.length} jugadores desde la API. Pulsa "Guardar plantilla" para conservarlos.`,
      );
    } finally {
      setCargandoApi(false);
    }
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
      setMensajeEstado("Plantilla guardada correctamente en la base de datos.");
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
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-[#143D32]">
              Plantilla actual ({jugadores.length})
            </h4>
            <p className="text-xs text-[#5A6577]">
              Importa la plantilla desde la API o gestiona dorsales y
              demarcaciones manualmente.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Boton
              variante="secondary"
              onClick={handleImportarPlantillaApi}
              cargando={cargandoApi}
            >
              {cargandoApi ? "Consultando API..." : "Cargar desde API"}
            </Boton>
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

        <div className="flex flex-wrap gap-1.5">
          {(["Todas", ...POSICIONES_JUGADOR] as const).map((pos) => {
            const activo = filtroPosicion === pos;
            return (
              <button
                key={pos}
                type="button"
                onClick={() => setFiltroPosicion(pos)}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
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
            className="sm:col-span-2 min-h-[42px] px-3 rounded-lg border border-[#C7C1B5] bg-white text-sm"
          />
          <input
            type="text"
            placeholder="Nombre del jugador *"
            value={nombreJugador}
            onChange={(e) => setNombreJugador(e.target.value)}
            className="sm:col-span-4 min-h-[42px] px-3 rounded-lg border border-[#C7C1B5] bg-white text-sm"
          />
          <select
            value={posicionJugador}
            onChange={(e) =>
              setPosicionJugador(e.target.value as PosicionJugador)
            }
            className="sm:col-span-3 min-h-[42px] px-3 rounded-lg border border-[#C7C1B5] bg-white text-sm"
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
            className="sm:col-span-2 min-h-[42px] px-3 rounded-lg border border-[#C7C1B5] bg-white text-sm"
          />
          <button
            type="submit"
            className="sm:col-span-1 min-h-[42px] px-3 rounded-lg bg-[#143D32] text-white font-bold text-sm hover:bg-[#0F2F26] cursor-pointer"
            title="Añadir jugador"
          >
            +
          </button>
        </form>

        {jugadoresFiltrados.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto pr-1">
            {jugadoresFiltrados.map((jugador) => (
              <div
                key={jugador.id}
                className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white border border-[#E2DDD2]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-lg bg-[#143D32] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {jugador.dorsal ?? "-"}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#1E242B] truncate">
                      {jugador.nombre}
                    </p>
                    <p className="text-xs text-[#5A6577] truncate">
                      {jugador.posicion}
                      {jugador.nacionalidad ? ` · ${jugador.nacionalidad}` : ""}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleEliminarJugador(jugador.id)}
                  className="min-w-[36px] min-h-[36px] rounded-lg text-[#882938] hover:bg-[#882938]/10 text-xs font-bold cursor-pointer shrink-0"
                  title="Quitar de la plantilla"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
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
