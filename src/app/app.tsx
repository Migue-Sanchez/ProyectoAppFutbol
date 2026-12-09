import { useCallback, useEffect, useMemo, useState } from "react";
import { competicionesApi, equiposApi } from "../services/api";
import {
  ETIQUETAS_TIPO,
  TIPOS_COMPETICION,
  type Competicion,
  type Equipo,
  type NuevaCompeticion,
  type NuevoEquipo,
  type TipoCompeticion,
} from "../types/Competicion";
import { Boton } from "../componentes/Boton";
import { Modal } from "../componentes/Modal";
import { EquipoCard } from "../componentes/EquipoCard";
import { EquipoDetalle } from "../componentes/EquipoDetalle";
import { EquipoFormulario } from "../componentes/EquipoFormulario";
import { BanderaPais, EscudoIniciales } from "../componentes/Visuales";

type SeccionActiva = "competiciones" | "equipos";
type ModoVista = "cards" | "tabla";

const STORAGE_FAVORITAS_KEY = "competiciones_favoritas_v1";

function leerFavoritasIniciales(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_FAVORITAS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function obtenerIdsCompeticionesEquipo(equipo: Equipo): string[] {
  if (
    Array.isArray(equipo.competicionesIds) &&
    equipo.competicionesIds.length > 0
  ) {
    return equipo.competicionesIds.map(String);
  }
  if (equipo.competicionId !== undefined && equipo.competicionId !== null) {
    return [String(equipo.competicionId)];
  }
  return [];
}

export function App() {
  const [seccionActiva, setSeccionActiva] =
    useState<SeccionActiva>("competiciones");
  const [modoVista, setModoVista] = useState<ModoVista>("cards");

  const [competiciones, setCompeticiones] = useState<Competicion[]>([]);
  const [equipos, setEquipos] = useState<Equipo[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);

  const [favoritas, setFavoritas] = useState<string[]>(leerFavoritasIniciales);

  const [busquedaComp, setBusquedaComp] = useState("");
  const [filtroTipo, setFiltroTipo] = useState<TipoCompeticion | "todas">(
    "todas",
  );
  const [soloActivas, setSoloActivas] = useState(false);
  const [soloFavoritas, setSoloFavoritas] = useState(false);

  const [busquedaEquipo, setBusquedaEquipo] = useState("");
  const [filtroCompeticionEquipo, setFiltroCompeticionEquipo] =
    useState<string>("todas");
  const [soloEquiposActivos, setSoloEquiposActivos] = useState(false);

  const [modalNuevaCompAbierto, setModalNuevaCompAbierto] = useState(false);
  const [competicionEditando, setCompeticionEditando] =
    useState<Competicion | null>(null);
  const [competicionDetalle, setCompeticionDetalle] =
    useState<Competicion | null>(null);

  const [modalNuevoEquipoAbierto, setModalNuevoEquipoAbierto] = useState(false);
  const [equipoEditando, setEquipoEditando] = useState<Equipo | null>(null);
  const [equipoDetalle, setEquipoDetalle] = useState<Equipo | null>(null);

  const cargarDatos = useCallback(async (signal?: AbortSignal) => {
    setCargando(true);
    setErrorCarga(null);
    try {
      const [listaCompeticiones, listaEquipos] = await Promise.all([
        competicionesApi.getAll(signal),
        equiposApi.getAll(signal),
      ]);
      if (signal?.aborted) return;
      setCompeticiones(listaCompeticiones);
      setEquipos(listaEquipos);
    } catch (err) {
      if (signal?.aborted) return;
      setErrorCarga(
        err instanceof Error
          ? err.message
          : "No se pudieron cargar los datos de la API.",
      );
    } finally {
      if (!signal?.aborted) {
        setCargando(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void cargarDatos(controller.signal);
    return () => controller.abort();
  }, [cargarDatos]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_FAVORITAS_KEY, JSON.stringify(favoritas));
    } catch {
      // Ignorar errores de almacenamiento si el navegador restringe localStorage
    }
  }, [favoritas]);

  function toggleFavorita(id: Competicion["id"]) {
    const clave = String(id);
    setFavoritas((prev) =>
      prev.includes(clave)
        ? prev.filter((item) => item !== clave)
        : [...prev, clave],
    );
  }

  async function handleCrearCompeticion(datos: NuevaCompeticion) {
    const creada = await competicionesApi.create(datos);
    setCompeticiones((prev) => [...prev, creada]);
    setModalNuevaCompAbierto(false);
  }

  async function handleActualizarCompeticion(
    id: Competicion["id"],
    datos: NuevaCompeticion,
  ) {
    const actualizada = await competicionesApi.update(id, datos);
    setCompeticiones((prev) =>
      prev.map((c) => (String(c.id) === String(id) ? actualizada : c)),
    );
    setCompeticionEditando(null);
    setCompeticionDetalle((prev) =>
      prev && String(prev.id) === String(id) ? actualizada : prev,
    );
  }

  async function handleEliminarCompeticion(comp: Competicion) {
    if (
      !window.confirm(
        `¿Seguro que deseas eliminar la competición "${comp.nombre}"?`,
      )
    ) {
      return;
    }
    await competicionesApi.remove(comp.id);
    setCompeticiones((prev) =>
      prev.filter((c) => String(c.id) !== String(comp.id)),
    );
    setFavoritas((prev) => prev.filter((id) => id !== String(comp.id)));
    if (
      competicionDetalle &&
      String(competicionDetalle.id) === String(comp.id)
    ) {
      setCompeticionDetalle(null);
    }
  }

  async function handleCrearEquipo(datos: NuevoEquipo) {
    const creado = await equiposApi.create(datos);
    setEquipos((prev) => [...prev, creado]);
    setModalNuevoEquipoAbierto(false);
  }

  async function handleActualizarEquipo(id: Equipo["id"], datos: NuevoEquipo) {
    const actualizado = await equiposApi.update(id, datos);
    setEquipos((prev) =>
      prev.map((eq) => (String(eq.id) === String(id) ? actualizado : eq)),
    );
    setEquipoEditando(null);
    setEquipoDetalle((prev) =>
      prev && String(prev.id) === String(id) ? actualizado : prev,
    );
  }

  async function handleEliminarEquipo(equipo: Equipo) {
    if (
      !window.confirm(`¿Seguro que deseas eliminar el club "${equipo.nombre}"?`)
    ) {
      return;
    }
    await equiposApi.remove(equipo.id);
    setEquipos((prev) =>
      prev.filter((eq) => String(eq.id) !== String(equipo.id)),
    );
    if (equipoDetalle && String(equipoDetalle.id) === String(equipo.id)) {
      setEquipoDetalle(null);
    }
  }

  const competicionesFiltradas = useMemo(() => {
    const q = busquedaComp.trim().toLowerCase();
    return competiciones.filter((comp) => {
      if (soloFavoritas && !favoritas.includes(String(comp.id))) {
        return false;
      }
      if (soloActivas && !comp.activa) {
        return false;
      }
      if (filtroTipo !== "todas" && comp.tipo !== filtroTipo) {
        return false;
      }
      if (!q) return true;
      return (
        comp.nombre.toLowerCase().includes(q) ||
        comp.pais.toLowerCase().includes(q) ||
        (comp.confederacion ?? "").toLowerCase().includes(q) ||
        (comp.ultimoCampeon ?? "").toLowerCase().includes(q)
      );
    });
  }, [
    competiciones,
    busquedaComp,
    filtroTipo,
    soloActivas,
    soloFavoritas,
    favoritas,
  ]);

  const equiposFiltrados = useMemo(() => {
    const q = busquedaEquipo.trim().toLowerCase();
    return equipos.filter((equipo) => {
      if (soloEquiposActivos && !equipo.activo) {
        return false;
      }
      if (filtroCompeticionEquipo !== "todas") {
        const idsComp = obtenerIdsCompeticionesEquipo(equipo);
        if (!idsComp.includes(filtroCompeticionEquipo)) {
          return false;
        }
      }
      if (!q) return true;
      const nombresJugadores = (equipo.jugadores ?? [])
        .map((j) => j.nombre.toLowerCase())
        .join(" ");
      return (
        equipo.nombre.toLowerCase().includes(q) ||
        equipo.ciudad.toLowerCase().includes(q) ||
        equipo.pais.toLowerCase().includes(q) ||
        equipo.estadio.toLowerCase().includes(q) ||
        nombresJugadores.includes(q)
      );
    });
  }, [equipos, busquedaEquipo, filtroCompeticionEquipo, soloEquiposActivos]);

  const mapaNombresCompeticiones = useMemo(() => {
    const map = new Map<string, string>();
    for (const comp of competiciones) {
      map.set(String(comp.id), comp.nombre);
    }
    return map;
  }, [competiciones]);

  return (
    <div className="min-h-screen bg-[#F6F4EF] text-[#1E242B]">
      <header className="bg-[#143D32] text-white border-b border-black/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-white/75 font-semibold">
              Gestión deportiva · Fútbol europeo e internacional
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mt-1">
              Competiciones y Clubes
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="tablist"
              aria-label="Secciones de la aplicación"
              className="inline-flex rounded-xl bg-black/25 p-1 border border-white/15"
            >
              <button
                type="button"
                role="tab"
                aria-selected={seccionActiva === "competiciones"}
                onClick={() => setSeccionActiva("competiciones")}
                className={`min-h-[44px] px-4 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
                  seccionActiva === "competiciones"
                    ? "bg-[#F6F4EF] text-[#143D32] shadow-sm"
                    : "text-white/85 hover:text-white"
                }`}
              >
                Competiciones ({competiciones.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={seccionActiva === "equipos"}
                onClick={() => setSeccionActiva("equipos")}
                className={`min-h-[44px] px-4 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
                  seccionActiva === "equipos"
                    ? "bg-[#F6F4EF] text-[#143D32] shadow-sm"
                    : "text-white/85 hover:text-white"
                }`}
              >
                Clubes ({equipos.length})
              </button>
            </div>

            {seccionActiva === "competiciones" ? (
              <Boton
                variante="primary"
                onClick={() => setModalNuevaCompAbierto(true)}
              >
                + Nueva competición
              </Boton>
            ) : (
              <Boton
                variante="primary"
                onClick={() => setModalNuevoEquipoAbierto(true)}
              >
                + Nuevo club
              </Boton>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {errorCarga && (
          <div className="p-4 rounded-2xl bg-[#882938]/10 border border-[#882938]/30 text-[#882938] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="font-bold text-sm">Error al conectar con la API</p>
              <p className="text-xs mt-0.5">{errorCarga}</p>
            </div>
            <Boton variante="danger" onClick={() => void cargarDatos()}>
              Reintentar
            </Boton>
          </div>
        )}

        {cargando ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-64 rounded-2xl bg-white/70 border border-[#E2DDD2] animate-pulse p-5"
              />
            ))}
          </div>
        ) : seccionActiva === "competiciones" ? (
          <section className="space-y-6">
            <div className="p-4 rounded-2xl bg-white border border-[#E2DDD2] shadow-xs space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-5">
                  <label className="sr-only" htmlFor="buscar-comp">
                    Buscar competición
                  </label>
                  <input
                    id="buscar-comp"
                    type="search"
                    value={busquedaComp}
                    onChange={(e) => setBusquedaComp(e.target.value)}
                    placeholder="Buscar competición por nombre, país o confederación..."
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#C7C1B5] bg-[#F6F4EF]/60 text-sm"
                  />
                </div>

                <div className="md:col-span-4">
                  <label className="sr-only" htmlFor="filtro-tipo">
                    Filtrar por formato
                  </label>
                  <select
                    id="filtro-tipo"
                    value={filtroTipo}
                    onChange={(e) =>
                      setFiltroTipo(e.target.value as TipoCompeticion | "todas")
                    }
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#C7C1B5] bg-[#F6F4EF]/60 text-sm"
                  >
                    <option value="todas">Todos los formatos</option>
                    {TIPOS_COMPETICION.map((tipo) => (
                      <option key={tipo} value={tipo}>
                        {ETIQUETAS_TIPO[tipo]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-3 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModoVista("cards")}
                    className={`min-h-[44px] px-3.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                      modoVista === "cards"
                        ? "bg-[#143D32] text-white border-[#143D32]"
                        : "bg-[#F6F4EF] text-[#1E242B] border-[#C7C1B5]"
                    }`}
                  >
                    Tarjetas
                  </button>
                  <button
                    type="button"
                    onClick={() => setModoVista("tabla")}
                    className={`min-h-[44px] px-3.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                      modoVista === "tabla"
                        ? "bg-[#143D32] text-white border-[#143D32]"
                        : "bg-[#F6F4EF] text-[#1E242B] border-[#C7C1B5]"
                    }`}
                  >
                    Tabla
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#EFECE4]">
                <div className="flex flex-wrap items-center gap-4">
                  <label className="flex items-center gap-2 min-h-[38px] text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={soloActivas}
                      onChange={(e) => setSoloActivas(e.target.checked)}
                      className="w-4 h-4 accent-[#143D32]"
                    />
                    Solo activas
                  </label>

                  <label className="flex items-center gap-2 min-h-[38px] text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={soloFavoritas}
                      onChange={(e) => setSoloFavoritas(e.target.checked)}
                      className="w-4 h-4 accent-[#B45309]"
                    />
                    Solo favoritas ({favoritas.length})
                  </label>
                </div>

                <span className="text-xs text-[#5A6577]">
                  Mostrando <strong>{competicionesFiltradas.length}</strong> de{" "}
                  {competiciones.length} competiciones
                </span>
              </div>
            </div>

            {competicionesFiltradas.length === 0 ? (
              <div className="p-10 rounded-2xl bg-white border border-[#E2DDD2] text-center space-y-3">
                <p className="text-base font-bold text-[#1E242B]">
                  No hay competiciones que coincidan con los filtros
                </p>
                <p className="text-sm text-[#5A6577]">
                  Prueba a limpiar la búsqueda o restablecer los filtros
                  activos.
                </p>
                <Boton
                  variante="secondary"
                  onClick={() => {
                    setBusquedaComp("");
                    setFiltroTipo("todas");
                    setSoloActivas(false);
                    setSoloFavoritas(false);
                  }}
                >
                  Limpiar filtros
                </Boton>
              </div>
            ) : modoVista === "cards" ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {competicionesFiltradas.map((comp) => {
                  const esFav = favoritas.includes(String(comp.id));
                  return (
                    <article
                      key={String(comp.id)}
                      className="rounded-2xl bg-white border border-[#E2DDD2] p-5 shadow-xs hover:shadow-md transition flex flex-col justify-between space-y-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <BanderaPais pais={comp.pais} />
                            <div className="min-w-0">
                              <h2 className="text-lg font-bold text-[#1E242B] truncate">
                                {comp.nombre}
                              </h2>
                              <p className="text-xs text-[#5A6577]">
                                {comp.pais} · Desde {comp.anioFundacion}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleFavorita(comp.id)}
                            aria-label={
                              esFav
                                ? `Quitar ${comp.nombre} de favoritas`
                                : `Marcar ${comp.nombre} como favorita`
                            }
                            className={`min-w-[40px] min-h-[40px] rounded-xl border text-base flex items-center justify-center cursor-pointer transition ${
                              esFav
                                ? "bg-[#B45309]/15 border-[#B45309]/40 text-[#B45309]"
                                : "bg-[#F6F4EF] border-[#DDD7CA] text-[#6B7280] hover:text-[#B45309]"
                            }`}
                          >
                            {esFav ? "★" : "☆"}
                          </button>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <span className="px-2.5 py-1 rounded-lg bg-[#1D4E6E]/10 text-[#1D4E6E] text-xs font-semibold">
                            {ETIQUETAS_TIPO[comp.tipo]}
                          </span>
                          <span
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                              comp.activa
                                ? "bg-[#143D32]/15 text-[#143D32]"
                                : "bg-[#882938]/15 text-[#882938]"
                            }`}
                          >
                            {comp.activa ? "Activa" : "Inactiva"}
                          </span>
                        </div>

                        {comp.notas && (
                          <p className="text-xs text-[#4A5568] line-clamp-2">
                            {comp.notas}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2 pt-3 border-t border-[#EFECE4]">
                        <Boton
                          variante="primary"
                          onClick={() => setCompeticionDetalle(comp)}
                        >
                          Detalle
                        </Boton>
                        <Boton
                          variante="secondary"
                          onClick={() => setCompeticionEditando(comp)}
                        >
                          Editar
                        </Boton>
                        <Boton
                          variante="danger"
                          onClick={() => void handleEliminarCompeticion(comp)}
                        >
                          Borrar
                        </Boton>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl bg-white border border-[#E2DDD2] shadow-xs">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#E2DDD2] bg-[#F6F4EF] text-xs uppercase tracking-wider text-[#4A5568]">
                      <th className="py-3.5 px-4">Competición</th>
                      <th className="py-3.5 px-4">País</th>
                      <th className="py-3.5 px-4">Formato</th>
                      <th className="py-3.5 px-4">Estado</th>
                      <th className="py-3.5 px-4 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFECE4]">
                    {competicionesFiltradas.map((comp) => (
                      <tr
                        key={String(comp.id)}
                        className="hover:bg-[#F6F4EF]/50"
                      >
                        <td className="py-3.5 px-4 font-semibold">
                          {comp.nombre}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="inline-flex items-center gap-2">
                            <BanderaPais pais={comp.pais} />
                            <span>{comp.pais}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          {ETIQUETAS_TIPO[comp.tipo]}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                              comp.activa
                                ? "bg-[#143D32]/15 text-[#143D32]"
                                : "bg-[#882938]/15 text-[#882938]"
                            }`}
                          >
                            {comp.activa ? "Activa" : "Inactiva"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex flex-wrap justify-end gap-2">
                            <Boton
                              variante="primary"
                              onClick={() => setCompeticionDetalle(comp)}
                            >
                              Detalle
                            </Boton>
                            <Boton
                              variante="secondary"
                              onClick={() => setCompeticionEditando(comp)}
                            >
                              Editar
                            </Boton>
                            <Boton
                              variante="danger"
                              onClick={() =>
                                void handleEliminarCompeticion(comp)
                              }
                            >
                              Borrar
                            </Boton>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ) : (
          <section className="space-y-6">
            <div className="p-4 rounded-2xl bg-white border border-[#E2DDD2] shadow-xs space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-6">
                  <label className="sr-only" htmlFor="buscar-equipo">
                    Buscar club, estadio o jugador
                  </label>
                  <input
                    id="buscar-equipo"
                    type="search"
                    value={busquedaEquipo}
                    onChange={(e) => setBusquedaEquipo(e.target.value)}
                    placeholder="Buscar club, ciudad, estadio o jugador..."
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#C7C1B5] bg-[#F6F4EF]/60 text-sm"
                  />
                </div>

                <div className="md:col-span-6">
                  <label className="sr-only" htmlFor="filtro-comp-equipo">
                    Filtrar clubes por competición
                  </label>
                  <select
                    id="filtro-comp-equipo"
                    value={filtroCompeticionEquipo}
                    onChange={(e) => setFiltroCompeticionEquipo(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#C7C1B5] bg-[#F6F4EF]/60 text-sm"
                  >
                    <option value="todas">Todas las competiciones</option>
                    {competiciones.map((comp) => (
                      <option key={String(comp.id)} value={String(comp.id)}>
                        {comp.nombre}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#EFECE4]">
                <label className="flex items-center gap-2 min-h-[38px] text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={soloEquiposActivos}
                    onChange={(e) => setSoloEquiposActivos(e.target.checked)}
                    className="w-4 h-4 accent-[#143D32]"
                  />
                  Solo clubes activos
                </label>

                <span className="text-xs text-[#5A6577]">
                  Mostrando <strong>{equiposFiltrados.length}</strong> de{" "}
                  {equipos.length} clubes
                </span>
              </div>
            </div>

            {equiposFiltrados.length === 0 ? (
              <div className="p-10 rounded-2xl bg-white border border-[#E2DDD2] text-center space-y-3">
                <p className="text-base font-bold text-[#1E242B]">
                  No hay clubes registrados con estos criterios
                </p>
                <p className="text-sm text-[#5A6577]">
                  Crea tu primer club o limpia los filtros activos para ver los
                  existentes.
                </p>
                <div className="flex flex-wrap justify-center gap-3 pt-1">
                  <Boton
                    variante="secondary"
                    onClick={() => {
                      setBusquedaEquipo("");
                      setFiltroCompeticionEquipo("todas");
                      setSoloEquiposActivos(false);
                    }}
                  >
                    Limpiar filtros
                  </Boton>
                  <Boton
                    variante="primary"
                    onClick={() => setModalNuevoEquipoAbierto(true)}
                  >
                    + Añadir club
                  </Boton>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {equiposFiltrados.map((equipo) => (
                  <EquipoCard
                    key={String(equipo.id)}
                    equipo={equipo}
                    competiciones={competiciones}
                    onVerDetalle={(eq) => setEquipoDetalle(eq)}
                    onEditar={(eq) => setEquipoEditando(eq)}
                    onEliminar={(eq) => void handleEliminarEquipo(eq)}
                  />
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      <Modal
        abierto={modalNuevaCompAbierto}
        titulo="Nueva competición"
        onCerrar={() => setModalNuevaCompAbierto(false)}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            const nombre = String(fd.get("nombre") ?? "").trim();
            const pais = String(fd.get("pais") ?? "").trim();
            const anio = Number(fd.get("anioFundacion") ?? 1900);
            const tipo = (String(fd.get("tipo") ?? "liga") ||
              "liga") as TipoCompeticion;
            const activa = fd.get("activa") === "on";
            const notas = String(fd.get("notas") ?? "").trim();
            if (!nombre || !pais) return;
            void handleCrearCompeticion({
              nombre,
              pais,
              anioFundacion: Number.isFinite(anio) ? anio : 1900,
              tipo,
              activa,
              notas: notas || undefined,
              caracteristicas: [],
              equiposParticipantes: [],
            });
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-sm font-semibold mb-1">Nombre *</label>
            <input
              name="nombre"
              required
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#C7C1B5] text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold mb-1">País *</label>
              <input
                name="pais"
                required
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#C7C1B5] text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">
                Año de fundación
              </label>
              <input
                name="anioFundacion"
                type="number"
                defaultValue={1900}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#C7C1B5] text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Formato</label>
            <select
              name="tipo"
              defaultValue="liga"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#C7C1B5] text-sm"
            >
              {TIPOS_COMPETICION.map((t) => (
                <option key={t} value={t}>
                  {ETIQUETAS_TIPO[t]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Notas</label>
            <textarea
              name="notas"
              rows={3}
              className="w-full p-3.5 rounded-xl border border-[#C7C1B5] text-sm"
            />
          </div>
          <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
            <input
              name="activa"
              type="checkbox"
              defaultChecked
              className="w-4 h-4 accent-[#143D32]"
            />
            Competición activa
          </label>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2DDD2]">
            <Boton
              type="button"
              variante="secondary"
              onClick={() => setModalNuevaCompAbierto(false)}
            >
              Cancelar
            </Boton>
            <Boton type="submit" variante="primary">
              Guardar
            </Boton>
          </div>
        </form>
      </Modal>

      <Modal
        abierto={Boolean(competicionEditando)}
        titulo={
          competicionEditando
            ? `Editar ${competicionEditando.nombre}`
            : "Editar competición"
        }
        onCerrar={() => setCompeticionEditando(null)}
      >
        {competicionEditando && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              const nombre = String(fd.get("nombre") ?? "").trim();
              const pais = String(fd.get("pais") ?? "").trim();
              const anio = Number(fd.get("anioFundacion") ?? 1900);
              const tipo = (String(fd.get("tipo") ?? "liga") ||
                "liga") as TipoCompeticion;
              const activa = fd.get("activa") === "on";
              const notas = String(fd.get("notas") ?? "").trim();
              if (!nombre || !pais) return;
              const { id: _id, ...resto } = competicionEditando;
              void handleActualizarCompeticion(competicionEditando.id, {
                ...resto,
                nombre,
                pais,
                anioFundacion: Number.isFinite(anio) ? anio : 1900,
                tipo,
                activa,
                notas: notas || undefined,
              });
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-sm font-semibold mb-1">
                Nombre *
              </label>
              <input
                name="nombre"
                required
                defaultValue={competicionEditando.nombre}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#C7C1B5] text-sm"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold mb-1">
                  País *
                </label>
                <input
                  name="pais"
                  required
                  defaultValue={competicionEditando.pais}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#C7C1B5] text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">
                  Año de fundación
                </label>
                <input
                  name="anioFundacion"
                  type="number"
                  defaultValue={competicionEditando.anioFundacion}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#C7C1B5] text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">
                Formato
              </label>
              <select
                name="tipo"
                defaultValue={competicionEditando.tipo}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#C7C1B5] text-sm"
              >
                {TIPOS_COMPETICION.map((t) => (
                  <option key={t} value={t}>
                    {ETIQUETAS_TIPO[t]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Notas</label>
              <textarea
                name="notas"
                rows={3}
                defaultValue={competicionEditando.notas ?? ""}
                className="w-full p-3.5 rounded-xl border border-[#C7C1B5] text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                name="activa"
                type="checkbox"
                defaultChecked={competicionEditando.activa}
                className="w-4 h-4 accent-[#143D32]"
              />
              Competición activa
            </label>
            <div className="flex justify-end gap-2 pt-3 border-t border-[#E2DDD2]">
              <Boton
                type="button"
                variante="secondary"
                onClick={() => setCompeticionEditando(null)}
              >
                Cancelar
              </Boton>
              <Boton type="submit" variante="primary">
                Guardar cambios
              </Boton>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        abierto={Boolean(competicionDetalle)}
        titulo={competicionDetalle?.nombre ?? "Detalle de competición"}
        onCerrar={() => setCompeticionDetalle(null)}
      >
        {competicionDetalle && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center gap-3">
              <BanderaPais pais={competicionDetalle.pais} />
              <div>
                <p className="font-bold text-base">
                  {competicionDetalle.nombre}
                </p>
                <p className="text-xs text-[#5A6577]">
                  {competicionDetalle.pais} · Fundada en{" "}
                  {competicionDetalle.anioFundacion} ·{" "}
                  {ETIQUETAS_TIPO[competicionDetalle.tipo]}
                </p>
              </div>
            </div>

            {competicionDetalle.notas && (
              <p className="p-3 rounded-xl bg-[#F6F4EF] text-[#374151]">
                {competicionDetalle.notas}
              </p>
            )}

            <div className="space-y-2">
              <h4 className="font-bold text-xs uppercase tracking-wider text-[#143D32]">
                Clubes inscritos en esta competición
              </h4>
              {(() => {
                const inscritos = equipos.filter((eq) =>
                  obtenerIdsCompeticionesEquipo(eq).includes(
                    String(competicionDetalle.id),
                  ),
                );
                if (inscritos.length === 0) {
                  return (
                    <p className="text-xs text-[#5A6577]">
                      Aún no hay clubes asociados a esta competición.
                    </p>
                  );
                }
                return (
                  <div className="flex flex-wrap gap-2">
                    {inscritos.map((eq) => (
                      <button
                        key={String(eq.id)}
                        type="button"
                        onClick={() => {
                          setCompeticionDetalle(null);
                          setEquipoDetalle(eq);
                        }}
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#F6F4EF] border border-[#DDD7CA] hover:border-[#143D32] text-xs font-semibold cursor-pointer"
                      >
                        <EscudoIniciales
                          nombre={eq.nombre}
                          escudoUrl={eq.escudoUrl}
                        />
                        <span>{eq.nombre}</span>
                      </button>
                    ))}
                  </div>
                );
              })()}
            </div>
          </div>
        )}
      </Modal>

      <Modal
        abierto={modalNuevoEquipoAbierto}
        titulo="Nuevo club"
        onCerrar={() => setModalNuevoEquipoAbierto(false)}
      >
        <EquipoFormulario
          competiciones={competiciones}
          onGuardar={handleCrearEquipo}
          onCancelar={() => setModalNuevoEquipoAbierto(false)}
        />
      </Modal>

      <Modal
        abierto={Boolean(equipoEditando)}
        titulo={
          equipoEditando ? `Editar ${equipoEditando.nombre}` : "Editar club"
        }
        onCerrar={() => setEquipoEditando(null)}
      >
        {equipoEditando && (
          <EquipoFormulario
            equipoInicial={equipoEditando}
            competiciones={competiciones}
            onGuardar={(datos) =>
              handleActualizarEquipo(equipoEditando.id, datos)
            }
            onCancelar={() => setEquipoEditando(null)}
          />
        )}
      </Modal>

      <Modal
        abierto={Boolean(equipoDetalle)}
        titulo={equipoDetalle ? equipoDetalle.nombre : "Ficha del club"}
        onCerrar={() => setEquipoDetalle(null)}
      >
        {equipoDetalle && (
          <EquipoDetalle
            equipo={equipoDetalle}
            competiciones={competiciones}
            onGuardarEquipo={handleActualizarEquipo}
            onEditarClick={(eq) => setEquipoEditando(eq)}
            onCerrar={() => setEquipoDetalle(null)}
          />
        )}
      </Modal>

      {mapaNombresCompeticiones.size > 0 && (
        <footer className="max-w-7xl mx-auto px-4 sm:px-6 pb-8 text-xs text-[#6B7280] flex flex-wrap justify-between gap-2">
          <span>
            Competiciones activas en catálogo:{" "}
            {competiciones.filter((c) => c.activa).length}/
            {competiciones.length}
          </span>
          <span>
            Clubes con plantilla registrada:{" "}
            {equipos.filter((e) => (e.jugadores?.length ?? 0) > 0).length}
          </span>
        </footer>
      )}
    </div>
  );
}
