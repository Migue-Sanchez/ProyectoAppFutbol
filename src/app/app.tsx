import { useCallback, useEffect, useMemo, useState } from "react";
import type {
  AmbitoCompeticion,
  CategoriaEquipo,
  ClubCompeticionApi,
  Competicion,
  Equipo,
  NuevaCompeticion,
  NuevoEquipo,
  TipoCompeticion,
} from "../types/Competicion";
import { ETIQUETAS_TIPO, TIPOS_COMPETICION } from "../types/Competicion";
import {
  esCompeticionDeSelecciones,
  esCompeticionEliminatoria,
  obtenerAmbitoCompeticion,
  obtenerCategoriaEquipo,
  obtenerClubesDeCompeticion,
  obtenerEstadioNacionalPorPais,
} from "../utils/competicionStats";
import {
  CATALOGO_COMPETICIONES_APISPORTS,
  LIMITE_DIARIO_APISPORTS,
  leerPeticionesHoy,
  obtenerEquiposDeCompeticionApiSports,
  obtenerSeasonApiSports,
  probarCompeticionApiSports,
  tieneApiKeyConfigurada,
} from "../services/apiSportService";
import { Boton } from "../componentes/Boton";
import {
  CompeticionDetalle,
  type PestanaCompeticion,
} from "../componentes/CompeticionDetalle";
import { CompeticionCentro } from "../componentes/CompeticionCentro";
import { EquipoCard } from "../componentes/EquipoCard";
import { EquipoDetalle } from "../componentes/EquipoDetalle";
import { LogoCompeticion } from "../componentes/LogoCompeticion";
import { BanderaPais } from "../componentes/Visuales";

const API_BASE_URL =
  (import.meta.env.VITE_API_URL as string | undefined)?.trim() ||
  "http://localhost:3000";

interface ModalProps {
  abierto: boolean;
  titulo: string;
  onCerrar: () => void;
  children: React.ReactNode;
}

function Modal({ abierto, titulo, onCerrar, children }: ModalProps) {
  useEffect(() => {
    if (!abierto) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onCerrar();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [abierto, onCerrar]);

  if (!abierto) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E242B]/60 backdrop-blur-[1px]"
      onClick={onCerrar}
      role="dialog"
      aria-modal="true"
      aria-label={titulo}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#FAF8F3] border border-[#E2DDD2] shadow-2xl p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 pb-4 mb-5 border-b border-[#E2DDD2]">
          <h2 className="text-lg sm:text-xl font-bold text-[#143D32]">
            {titulo}
          </h2>
          <button
            type="button"
            onClick={onCerrar}
            className="w-9 h-9 rounded-lg bg-[#EFECE4] hover:bg-[#E2DDD2] text-[#1E242B] font-bold flex items-center justify-center cursor-pointer"
            aria-label="Cerrar ventana"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

interface FormularioCompeticionProps {
  inicial?: Competicion | null;
  onGuardar: (datos: NuevaCompeticion) => Promise<void>;
  onCancelar: () => void;
}

function FormularioCompeticion({
  inicial,
  onGuardar,
  onCancelar,
}: FormularioCompeticionProps) {
  const tipoInicial: TipoCompeticion = inicial?.tipo ?? "liga";
  const ambitoInicial: AmbitoCompeticion = inicial
    ? obtenerAmbitoCompeticion(inicial)
    : "clubes";

  const [nombre, setNombre] = useState(inicial?.nombre ?? "");
  const [pais, setPais] = useState(inicial?.pais ?? "España");
  const [confederacion, setConfederacion] = useState(
    inicial?.confederacion ?? "UEFA",
  );
  const [anioFundacion, setAnioFundacion] = useState(
    String(inicial?.anioFundacion ?? 1929),
  );
  const [numeroEquipos, setNumeroEquipos] = useState(
    inicial?.numeroEquipos !== undefined
      ? String(inicial.numeroEquipos)
      : tipoInicial === "liga"
        ? "20"
        : "",
  );
  const [tipo, setTipo] = useState<TipoCompeticion>(tipoInicial);
  const [ambito, setAmbito] = useState<AmbitoCompeticion>(ambitoInicial);
  const [activa, setActiva] = useState<boolean>(inicial?.activa ?? true);
  const [logoUrl, setLogoUrl] = useState(inicial?.logoUrl ?? "");
  const [ultimoCampeon, setUltimoCampeon] = useState(
    inicial?.ultimoCampeon ?? "",
  );
  const [maximoGoleadorActual, setMaximoGoleadorActual] = useState(
    inicial?.maximoGoleadorActual ?? "",
  );
  const [notas, setNotas] = useState(inicial?.notas ?? "");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!nombre.trim()) {
      setError("El nombre de la competición es obligatorio.");
      return;
    }
    setGuardando(true);
    setError(null);
    try {
      const cantidadParseada = numeroEquipos.trim()
        ? Math.max(0, Number(numeroEquipos))
        : undefined;

      await onGuardar({
        nombre: nombre.trim(),
        pais: pais.trim() || "Internacional",
        confederacion: confederacion.trim() || undefined,
        anioFundacion: Number(anioFundacion) || 1900,
        numeroEquipos: cantidadParseada,
        tipo,
        ambito,
        activa,
        logoUrl: logoUrl.trim() || undefined,
        ultimoCampeon: ultimoCampeon.trim() || undefined,
        maximoGoleadorActual: maximoGoleadorActual.trim() || undefined,
        notas: notas.trim() || undefined,
        caracteristicas: inicial?.caracteristicas,
        equiposParticipantes: inicial?.equiposParticipantes,
        calendario: inicial?.calendario,
        eliminatorias: inicial?.eliminatorias,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo guardar la competición.",
      );
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
      {error && (
        <div className="p-3 rounded-lg bg-[#882938]/10 border border-[#882938]/30 text-sm text-[#882938] font-medium">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#4A5568] mb-1">
            Nombre *
          </label>
          <input
            type="text"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ej. Primera División / Mundial / Eurocopa"
            className="w-full min-h-[42px] px-3 rounded-xl border border-[#C7C1B5] bg-white text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#4A5568] mb-1">
            Participantes de la competición
          </label>
          <select
            value={ambito}
            onChange={(e) => {
              const nuevoAmbito = e.target.value as AmbitoCompeticion;
              setAmbito(nuevoAmbito);
              if (nuevoAmbito === "selecciones" && tipo === "liga") {
                setTipo("torneo_selecciones");
              } else if (
                nuevoAmbito === "clubes" &&
                (tipo === "torneo_selecciones" ||
                  tipo === "clasificatorio_selecciones")
              ) {
                setTipo("liga");
              }
            }}
            className="w-full min-h-[42px] px-3 rounded-xl border border-[#C7C1B5] bg-white text-sm"
          >
            <option value="clubes">Clubes</option>
            <option value="selecciones">Selecciones nacionales</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#4A5568] mb-1">
            País / Ámbito geográfico
          </label>
          <input
            type="text"
            value={pais}
            onChange={(e) => setPais(e.target.value)}
            placeholder="Ej. España / Europa / Mundial"
            className="w-full min-h-[42px] px-3 rounded-xl border border-[#C7C1B5] bg-white text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#4A5568] mb-1">
            Tipo de competición
          </label>
          <select
            value={tipo}
            onChange={(e) => {
              const nuevoTipo = e.target.value as TipoCompeticion;
              setTipo(nuevoTipo);
              if (
                nuevoTipo === "torneo_selecciones" ||
                nuevoTipo === "clasificatorio_selecciones"
              ) {
                setAmbito("selecciones");
              }
              if (
                (nuevoTipo === "liga" ||
                  nuevoTipo === "clasificatorio_selecciones") &&
                !numeroEquipos.trim()
              ) {
                setNumeroEquipos(nuevoTipo === "liga" ? "20" : "10");
              }
            }}
            className="w-full min-h-[42px] px-3 rounded-xl border border-[#C7C1B5] bg-white text-sm"
          >
            {TIPOS_COMPETICION.map((t) => (
              <option key={t} value={t}>
                {ETIQUETAS_TIPO[t]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#4A5568] mb-1">
            Número de {ambito === "selecciones" ? "selecciones" : "equipos"}
          </label>
          <input
            type="number"
            min={2}
            value={numeroEquipos}
            onChange={(e) => setNumeroEquipos(e.target.value)}
            placeholder="Ej. 20 / 32 / 48"
            className="w-full min-h-[42px] px-3 rounded-xl border border-[#C7C1B5] bg-white text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#4A5568] mb-1">
            Año de fundación
          </label>
          <input
            type="number"
            value={anioFundacion}
            onChange={(e) => setAnioFundacion(e.target.value)}
            className="w-full min-h-[42px] px-3 rounded-xl border border-[#C7C1B5] bg-white text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#4A5568] mb-1">
            Último campeón
          </label>
          <input
            type="text"
            value={ultimoCampeon}
            onChange={(e) => setUltimoCampeon(e.target.value)}
            placeholder="Ej. España / Argentina / Real Madrid"
            className="w-full min-h-[42px] px-3 rounded-xl border border-[#C7C1B5] bg-white text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#4A5568] mb-1">
            Confederación
          </label>
          <input
            type="text"
            value={confederacion}
            onChange={(e) => setConfederacion(e.target.value)}
            placeholder="Ej. FIFA / UEFA / CONMEBOL"
            className="w-full min-h-[42px] px-3 rounded-xl border border-[#C7C1B5] bg-white text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#4A5568] mb-1">
            Máximo goleador actual
          </label>
          <input
            type="text"
            value={maximoGoleadorActual}
            onChange={(e) => setMaximoGoleadorActual(e.target.value)}
            placeholder="Opcional"
            className="w-full min-h-[42px] px-3 rounded-xl border border-[#C7C1B5] bg-white text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#4A5568] mb-1">
            URL del logo (opcional)
          </label>
          <input
            type="url"
            value={logoUrl}
            onChange={(e) => setLogoUrl(e.target.value)}
            placeholder="https://..."
            className="w-full min-h-[42px] px-3 rounded-xl border border-[#C7C1B5] bg-white text-sm"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-[#4A5568] mb-1">
          Notas
        </label>
        <textarea
          rows={3}
          value={notas}
          onChange={(e) => setNotas(e.target.value)}
          placeholder="Formato, clasificación, observaciones..."
          className="w-full p-3 rounded-xl border border-[#C7C1B5] bg-white text-sm"
        />
      </div>

      <label className="inline-flex items-center gap-2 text-sm font-medium text-[#1E242B] cursor-pointer">
        <input
          type="checkbox"
          checked={activa}
          onChange={(e) => setActiva(e.target.checked)}
          className="rounded border-[#C7C1B5]"
        />
        Competición activa en la temporada actual
      </label>

      <div className="flex justify-end gap-2 pt-3 border-t border-[#E2DDD2]">
        <Boton type="button" variante="secondary" onClick={onCancelar}>
          Cancelar
        </Boton>
        <Boton type="submit" variante="primary" cargando={guardando}>
          {guardando ? "Guardando..." : "Guardar competición"}
        </Boton>
      </div>
    </form>
  );
}

interface FormularioEquipoProps {
  inicial?: Equipo | null;
  categoriaPorDefecto: CategoriaEquipo;
  competiciones: Competicion[];
  onGuardar: (datos: NuevoEquipo) => Promise<void>;
  onCancelar: () => void;
}

function FormularioEquipo({
  inicial,
  categoriaPorDefecto,
  competiciones,
  onGuardar,
  onCancelar,
}: FormularioEquipoProps) {
  const categoria: CategoriaEquipo = inicial
    ? obtenerCategoriaEquipo(inicial)
    : categoriaPorDefecto;
  const esSeleccion = categoria === "seleccion";

  const [nombre, setNombre] = useState(inicial?.nombre ?? "");
  const [ciudad, setCiudad] = useState(inicial?.ciudad ?? "");
  const [pais, setPais] = useState(inicial?.pais ?? "España");
  const [estadio, setEstadio] = useState(() => {
    if (inicial?.estadio) return inicial.estadio;
    if (esSeleccion) {
      return obtenerEstadioNacionalPorPais("España")?.estadio ?? "";
    }
    return "";
  });
  const [fechaFuncadion, setFechaFuncadion] = useState(
    String(inicial?.fechaFundacion ?? (esSeleccion ? 1904 : 1900)),
  );
  const [activo, setActivo] = useState<boolean>(inicial?.activo ?? true);
  const [escudoUrl, setEscudoUrl] = useState(inicial?.escudoUrl ?? "");
  const [estadioUrl, setEstadioUrl] = useState(inicial?.estadioUrl ?? "");
  const [seleccionadas, setSeleccionadas] = useState<string[]>(() => {
    const base =
      inicial?.competicionesIds ??
      (inicial?.competicionId !== undefined ? [inicial.competicionId] : []);
    return base.map(String);
  });
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const competicionesCompatibles = useMemo(
    () =>
      competiciones.filter((c) =>
        esSeleccion
          ? esCompeticionDeSelecciones(c)
          : !esCompeticionDeSelecciones(c),
      ),
    [competiciones, esSeleccion],
  );

  function handleCambiarPaisSeleccion(nuevoPais: string) {
    setPais(nuevoPais);
    if (!esSeleccion) return;

    if (
      !nombre.trim() ||
      nombre.trim().toLowerCase() === pais.trim().toLowerCase()
    ) {
      setNombre(nuevoPais);
    }
    const sugerido = obtenerEstadioNacionalPorPais(nuevoPais);
    if (sugerido) {
      setEstadio(sugerido.estadio);
      setCiudad(sugerido.ciudad);
    }
  }

  function alternarCompeticion(idStr: string) {
    setSeleccionadas((prev) =>
      prev.includes(idStr) ? prev.filter((x) => x !== idStr) : [...prev, idStr],
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!nombre.trim()) {
      setError(
        esSeleccion
          ? "El nombre de la selección es obligatorio."
          : "El nombre del club es obligatorio.",
      );
      return;
    }
    setGuardando(true);
    setError(null);
    try {
      const idsComp: Competicion["id"][] = seleccionadas.map((s) => {
        const encontrada = competiciones.find((c) => String(c.id) === s);
        return encontrada ? encontrada.id : s;
      });

      const sugeridoNacional = esSeleccion
        ? obtenerEstadioNacionalPorPais(pais || nombre)
        : null;

      await onGuardar({
        nombre: nombre.trim(),
        categoria,
        ciudad:
          ciudad.trim() ||
          sugeridoNacional?.ciudad ||
          (esSeleccion ? pais.trim() || nombre.trim() : "Por confirmar"),
        pais: pais.trim() || (esSeleccion ? nombre.trim() : "España"),
        estadio:
          estadio.trim() ||
          sugeridoNacional?.estadio ||
          (esSeleccion
            ? `Estadio Nacional de ${nombre.trim()}`
            : `Estadio de ${nombre.trim()}`),
        fechaFundacion: Number(fechaFuncadion) || 1900,
        activo,
        escudoUrl: escudoUrl.trim() || undefined,
        estadioUrl: estadioUrl.trim() || undefined,
        competicionId: idsComp[0],
        competicionesIds: idsComp,
        jugadores: inicial?.jugadores ?? [],
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : `No se pudo guardar ${esSeleccion ? "la selección" : "el club"}.`,
      );
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
      {error && (
        <div className="p-3 rounded-lg bg-[#882938]/10 border border-[#882938]/30 text-sm text-[#882938] font-medium">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#4A5568] mb-1">
            {esSeleccion ? "Nombre de la selección *" : "Nombre del club *"}
          </label>
          <input
            type="text"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder={
              esSeleccion ? "Ej. Inglaterra / España" : "Ej. Real Madrid CF"
            }
            className="w-full min-h-[42px] px-3 rounded-xl border border-[#C7C1B5] bg-white text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#4A5568] mb-1">
            País
          </label>
          <input
            type="text"
            value={pais}
            onChange={(e) =>
              esSeleccion
                ? handleCambiarPaisSeleccion(e.target.value)
                : setPais(e.target.value)
            }
            placeholder="Ej. Inglaterra"
            className="w-full min-h-[42px] px-3 rounded-xl border border-[#C7C1B5] bg-white text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#4A5568] mb-1">
            {esSeleccion ? "Estadio emblemático del país" : "Estadio"}
          </label>
          <input
            type="text"
            value={estadio}
            onChange={(e) => setEstadio(e.target.value)}
            placeholder={
              esSeleccion
                ? "Ej. Wembley Stadium (se sugiere según país)"
                : "Ej. Santiago Bernabéu"
            }
            className="w-full min-h-[42px] px-3 rounded-xl border border-[#C7C1B5] bg-white text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#4A5568] mb-1">
            {esSeleccion ? "Sede / Ciudad del estadio" : "Ciudad"}
          </label>
          <input
            type="text"
            value={ciudad}
            onChange={(e) => setCiudad(e.target.value)}
            placeholder={esSeleccion ? "Ej. Londres" : "Ej. Madrid"}
            className="w-full min-h-[42px] px-3 rounded-xl border border-[#C7C1B5] bg-white text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#4A5568] mb-1">
            {esSeleccion
              ? "Año de fundación de la federación"
              : "Año de fundación"}
          </label>
          <input
            type="number"
            value={fechaFuncadion}
            onChange={(e) => setFechaFuncadion(e.target.value)}
            className="w-full min-h-[42px] px-3 rounded-xl border border-[#C7C1B5] bg-white text-sm"
          />
        </div>

        <div className="flex items-end pb-2">
          <label className="inline-flex items-center gap-2 text-sm font-medium text-[#1E242B] cursor-pointer">
            <input
              type="checkbox"
              checked={activo}
              onChange={(e) => setActivo(e.target.checked)}
              className="rounded border-[#C7C1B5]"
            />
            {esSeleccion ? "Selección activa" : "Club activo"}
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#4A5568] mb-1">
            {esSeleccion
              ? "URL escudo de la federación (opcional)"
              : "URL escudo (opcional)"}
          </label>
          <input
            type="url"
            value={escudoUrl}
            onChange={(e) => setEscudoUrl(e.target.value)}
            placeholder="https://..."
            className="w-full min-h-[42px] px-3 rounded-xl border border-[#C7C1B5] bg-white text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#4A5568] mb-1">
            {esSeleccion
              ? "URL foto estadio emblemático (opcional)"
              : "URL foto estadio (opcional)"}
          </label>
          <input
            type="url"
            value={estadioUrl}
            onChange={(e) => setEstadioUrl(e.target.value)}
            placeholder="https://..."
            className="w-full min-h-[42px] px-3 rounded-xl border border-[#C7C1B5] bg-white text-sm"
          />
        </div>
      </div>

      {competicionesCompatibles.length > 0 && (
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#4A5568] mb-2">
            Competiciones asociadas
          </label>
          <div className="flex flex-wrap gap-2">
            {competicionesCompatibles.map((comp) => {
              const idStr = String(comp.id);
              const marcada = seleccionadas.includes(idStr);
              return (
                <button
                  key={idStr}
                  type="button"
                  onClick={() => alternarCompeticion(idStr)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                    marcada
                      ? "bg-[#143D32] text-white border-[#143D32]"
                      : "bg-white text-[#1E242B] border-[#D4CFC3] hover:bg-[#EFECE4]"
                  }`}
                >
                  {comp.nombre}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex justify-end gap-2 pt-3 border-t border-[#E2DDD2]">
        <Boton type="button" variante="secondary" onClick={onCancelar}>
          Cancelar
        </Boton>
        <Boton type="submit" variante="primary" cargando={guardando}>
          {guardando
            ? "Guardando..."
            : esSeleccion
              ? "Guardar selección"
              : "Guardar club"}
        </Boton>
      </div>
    </form>
  );
}

export function App() {
  const [seccionActiva, setSeccionActiva] = useState<
    "competiciones" | "clubes" | "selecciones"
  >("competiciones");
  const [competiciones, setCompeticiones] = useState<Competicion[]>([]);
  const [equipos, setEquipos] = useState<Equipo[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorGlobal, setErrorGlobal] = useState<string | null>(null);

  // Estado del panel de prueba de API-Sports
  const [apiSportsIdSeleccionado, setApiSportsIdSeleccionado] =
    useState<number>(CATALOGO_COMPETICIONES_APISPORTS[0]?.apiId ?? 140);
  const [temporadaPrueba, setTemporadaPrueba] = useState<number>(() =>
    obtenerSeasonApiSports(),
  );
  const [sincronizandoApiSports, setSincronizandoApiSports] = useState(false);
  const [mensajeApiSports, setMensajeApiSports] = useState<string | null>(null);
  const [peticionesHoy, setPeticionesHoy] = useState<number>(() =>
    leerPeticionesHoy(),
  );

  const [busqueda, setBusqueda] = useState("");
  const [filtroCompeticionClub, setFiltroCompeticionClub] =
    useState<string>("todas");

  const [competicionDetalle, setCompeticionDetalle] =
    useState<Competicion | null>(null);
  const [competicionCentro, setCompeticionCentro] = useState<{
    competicion: Competicion;
    pestana: PestanaCompeticion;
  } | null>(null);
  const [competicionEditando, setCompeticionEditando] = useState<
    Competicion | null | "nueva"
  >(null);

  const [equipoDetalle, setEquipoDetalle] = useState<Equipo | null>(null);
  const [equipoEditando, setEquipoEditando] = useState<
    Equipo | null | "nuevo_club" | "nueva_seleccion"
  >(null);

  const cargarDatos = useCallback(async () => {
    setCargando(true);
    setErrorGlobal(null);
    try {
      const [resComp, resEq] = await Promise.all([
        fetch(`${API_BASE_URL}/competiciones`),
        fetch(`${API_BASE_URL}/equipos`),
      ]);
      if (!resComp.ok || !resEq.ok) {
        throw new Error(
          `No se pudo conectar con la API (${API_BASE_URL}). Comprueba que json-server esté ejecutándose.`,
        );
      }
      const [dataComp, dataEq] = (await Promise.all([
        resComp.json(),
        resEq.json(),
      ])) as [Competicion[], Equipo[]];

      setCompeticiones(Array.isArray(dataComp) ? dataComp : []);
      setEquipos(Array.isArray(dataEq) ? dataEq : []);
    } catch (err) {
      setErrorGlobal(
        err instanceof Error ? err.message : "Error cargando datos iniciales.",
      );
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargarDatos();
  }, [cargarDatos]);

  useEffect(() => {
    if (!equipoDetalle) return;
    const actualizado = equipos.find(
      (e) => String(e.id) === String(equipoDetalle.id),
    );
    if (actualizado) {
      setEquipoDetalle(actualizado);
    }
  }, [equipos, equipoDetalle]);

  useEffect(() => {
    if (!competicionDetalle) return;
    const actualizada = competiciones.find(
      (c) => String(c.id) === String(competicionDetalle.id),
    );
    if (actualizada) {
      setCompeticionDetalle(actualizada);
    }
  }, [competiciones, competicionDetalle]);

  useEffect(() => {
    if (!competicionCentro) return;
    const actualizada = competiciones.find(
      (c) => String(c.id) === String(competicionCentro.competicion.id),
    );
    if (actualizada) {
      setCompeticionCentro((prev) =>
        prev ? { ...prev, competicion: actualizada } : null,
      );
    }
  }, [competiciones, competicionCentro]);

  const totalClubes = useMemo(
    () => equipos.filter((e) => obtenerCategoriaEquipo(e) === "club").length,
    [equipos],
  );

  const totalSelecciones = useMemo(
    () =>
      equipos.filter((e) => obtenerCategoriaEquipo(e) === "seleccion").length,
    [equipos],
  );

  async function handleCrearCompeticion(datos: NuevaCompeticion) {
    const res = await fetch(`${API_BASE_URL}/competiciones`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    });
    if (!res.ok) throw new Error("Error al crear la competición.");
    const creada = (await res.json()) as Competicion;
    setCompeticiones((prev) => [...prev, creada]);
    setCompeticionEditando(null);
    return creada;
  }

  async function handleGuardarCompeticion(
    id: Competicion["id"],
    datos: NuevaCompeticion,
  ) {
    const res = await fetch(`${API_BASE_URL}/competiciones/${String(id)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    });
    if (!res.ok) throw new Error("Error al actualizar la competición.");
    const actualizada = (await res.json()) as Competicion;
    setCompeticiones((prev) =>
      prev.map((c) => (String(c.id) === String(id) ? actualizada : c)),
    );
    if (
      competicionEditando &&
      competicionEditando !== "nueva" &&
      String(competicionEditando.id) === String(id)
    ) {
      setCompeticionEditando(null);
    }
    return actualizada;
  }

  async function handleEliminarCompeticion(comp: Competicion) {
    const res = await fetch(
      `${API_BASE_URL}/competiciones/${String(comp.id)}`,
      { method: "DELETE" },
    );
    if (!res.ok) return;
    setCompeticiones((prev) =>
      prev.filter((c) => String(c.id) !== String(comp.id)),
    );
    if (
      competicionDetalle &&
      String(competicionDetalle.id) === String(comp.id)
    ) {
      setCompeticionDetalle(null);
    }
    if (
      competicionCentro &&
      String(competicionCentro.competicion.id) === String(comp.id)
    ) {
      setCompeticionCentro(null);
    }
  }

  async function handleCrearEquipo(datos: NuevoEquipo): Promise<Equipo> {
    const res = await fetch(`${API_BASE_URL}/equipos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    });
    if (!res.ok) throw new Error("Error al crear el equipo.");
    const creado = (await res.json()) as Equipo;
    setEquipos((prev) => [...prev, creado]);
    return creado;
  }

  async function handleGuardarEquipo(
    id: Equipo["id"],
    datos: NuevoEquipo,
  ): Promise<Equipo> {
    const res = await fetch(`${API_BASE_URL}/equipos/${String(id)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    });
    if (!res.ok) throw new Error("Error al actualizar el equipo.");
    const actualizado = (await res.json()) as Equipo;
    setEquipos((prev) =>
      prev.map((e) => (String(e.id) === String(id) ? actualizado : e)),
    );
    return actualizado;
  }

  async function handleEliminarEquipo(equipo: Equipo) {
    const res = await fetch(`${API_BASE_URL}/equipos/${String(equipo.id)}`, {
      method: "DELETE",
    });
    if (!res.ok) return;
    setEquipos((prev) =>
      prev.filter((e) => String(e.id) !== String(equipo.id)),
    );
    if (equipoDetalle && String(equipoDetalle.id) === String(equipo.id)) {
      setEquipoDetalle(null);
    }
  }

  function limpiarCacheImagenesViejas() {
    const clavesBorrar: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (
        k &&
        (k.startsWith("escudo_api_") ||
          k.startsWith("club_media_") ||
          k.startsWith("logo_comp_") ||
          k.startsWith("clubes_comp_"))
      ) {
        clavesBorrar.push(k);
      }
    }
    clavesBorrar.forEach((k) => localStorage.removeItem(k));
    setMensajeApiSports(
      `Caché de imágenes antiguas limpiada (${clavesBorrar.length} entradas). Recarga la página si quieres ver los cambios de caché.`,
    );
  }

  async function handleProbarSincronizarApiSports() {
    const entrada = CATALOGO_COMPETICIONES_APISPORTS.find(
      (c) => c.apiId === apiSportsIdSeleccionado,
    );
    if (!entrada) return;

    setSincronizandoApiSports(true);
    setMensajeApiSports(null);
    try {
      // 1) Traer competición desde API-Sports (1 petición o 0 si está en caché)
      const resLeague = await probarCompeticionApiSports(
        entrada,
        temporadaPrueba,
      );
      setPeticionesHoy(resLeague.peticionesHoy);

      // Buscar si ya existe en json-server por nombre similar
      const normEntrada = entrada.nombre.toLowerCase();
      const normApi = resLeague.competicion.nombre.toLowerCase();
      const existenteComp = competiciones.find((c) => {
        const n = c.nombre.toLowerCase();
        return (
          n === normEntrada ||
          n === normApi ||
          (entrada.apiId === 140 &&
            (n.includes("laliga") ||
              n.includes("la liga") ||
              n.includes("primera división"))) ||
          (entrada.apiId === 2 && n.includes("champions"))
        );
      });

      let compGuardada: Competicion;
      if (existenteComp) {
        const { id: _id, ...resto } = existenteComp;
        compGuardada = await handleGuardarCompeticion(existenteComp.id, {
          ...resto,
          logoUrl: resLeague.competicion.logoUrl || existenteComp.logoUrl,
          confederacion:
            existenteComp.confederacion || resLeague.competicion.confederacion,
          ambito: existenteComp.ambito || resLeague.competicion.ambito,
        });
      } else {
        compGuardada = await handleCrearCompeticion(resLeague.competicion);
      }

      // 2) Traer equipos/selecciones de esa competición desde API-Sports (1 petición o 0 si caché)
      const resTeams = await obtenerEquiposDeCompeticionApiSports(
        entrada.apiId,
        temporadaPrueba,
      );
      setPeticionesHoy(resTeams.peticionesHoy);

      if (resTeams.equipos.length > 0) {
        await handleSincronizarClubesCompeticion(
          compGuardada,
          resTeams.equipos,
          undefined,
          undefined,
          true, // sobrescribir URLs viejas de escudo/estadio con las reales de API-Sports
        );
      }

      setMensajeApiSports(
        `Sincronizado "${compGuardada.nombre}" (${resTeams.equipos.length} ${
          entrada.ambito === "selecciones" ? "selecciones" : "equipos"
        }). ${
          resLeague.desdeCache && resTeams.desdeCache
            ? "Leído desde caché (0 peticiones gastadas)."
            : `Peticiones usadas hoy: ${resTeams.peticionesHoy}/${LIMITE_DIARIO_APISPORTS}.`
        }`,
      );
    } catch (err) {
      setMensajeApiSports(
        err instanceof Error
          ? err.message
          : "Error al probar la conexión con API-Sports.",
      );
    } finally {
      setSincronizandoApiSports(false);
    }
  }

  async function handleSincronizarClubesCompeticion(
    competicion: Competicion,
    clubesApi: ClubCompeticionApi[],
    nombreClubManual?: string,
    idClubQuitar?: Equipo["id"],
    sobrescribirMediaApiSports = false,
  ) {
    const compId = competicion.id;
    const compIdStr = String(compId);
    const deSelecciones = esCompeticionDeSelecciones(competicion);
    const categoriaObjetivo: CategoriaEquipo = deSelecciones
      ? "seleccion"
      : "club";

    if (idClubQuitar !== undefined) {
      const objetivo = equipos.find(
        (e) => String(e.id) === String(idClubQuitar),
      );
      if (!objetivo) return;
      const restantes = (
        objetivo.competicionesIds ??
        (objetivo.competicionId !== undefined ? [objetivo.competicionId] : [])
      ).filter((id) => String(id) !== compIdStr);

      const { id: _id, ...resto } = objetivo;
      await handleGuardarEquipo(objetivo.id, {
        ...resto,
        competicionesIds: restantes,
        competicionId: restantes[0],
      });
      return;
    }

    const candidatos: ClubCompeticionApi[] =
      clubesApi.length > 0
        ? clubesApi
        : nombreClubManual?.trim()
          ? [
              {
                nombre: nombreClubManual.trim(),
                pais: deSelecciones
                  ? nombreClubManual.trim()
                  : competicion.pais,
                esSeleccion: deSelecciones,
              },
            ]
          : [];

    let listaActual = [...equipos];

    for (const cand of candidatos) {
      const esSel = cand.esSeleccion ?? deSelecciones;
      const catBuscada: CategoriaEquipo = esSel ? "seleccion" : "club";

      const existente = listaActual.find(
        (e) =>
          obtenerCategoriaEquipo(e) === catBuscada &&
          e.nombre.trim().toLowerCase() === cand.nombre.trim().toLowerCase(),
      );

      if (existente) {
        const idsActuales = new Set(
          (
            existente.competicionesIds ??
            (existente.competicionId !== undefined
              ? [existente.competicionId]
              : [])
          ).map(String),
        );
        idsActuales.add(compIdStr);

        const { id: _id, ...resto } = existente;
        const actualizado = await handleGuardarEquipo(existente.id, {
          ...resto,
          categoria: catBuscada,
          competicionId: existente.competicionId ?? compId,
          competicionesIds: Array.from(idsActuales),
          escudoUrl: sobrescribirMediaApiSports
            ? cand.escudoUrl || existente.escudoUrl
            : existente.escudoUrl || cand.escudoUrl,
          estadioUrl: sobrescribirMediaApiSports
            ? cand.estadioUrl || existente.estadioUrl
            : existente.estadioUrl || cand.estadioUrl,
        });
        listaActual = listaActual.map((item) =>
          String(item.id) === String(actualizado.id) ? actualizado : item,
        );
      } else {
        const paisCand =
          cand.pais?.trim() ||
          (esSel ? cand.nombre.trim() : competicion.pais || "España");
        const estadioNacional = esSel
          ? obtenerEstadioNacionalPorPais(paisCand)
          : null;

        const creado = await handleCrearEquipo({
          nombre: cand.nombre.trim(),
          categoria: categoriaObjetivo,
          ciudad:
            cand.ciudad?.trim() ||
            estadioNacional?.ciudad ||
            paisCand ||
            "Por confirmar",
          pais: paisCand,
          estadio:
            cand.estadio?.trim() ||
            estadioNacional?.estadio ||
            (esSel
              ? `Estadio Nacional de ${cand.nombre.trim()}`
              : `Estadio de ${cand.nombre.trim()}`),
          fechaFundacion: cand.fechaFundacion ?? (esSel ? 1904 : 1900),
          activo: true,
          escudoUrl: cand.escudoUrl,
          estadioUrl: cand.estadioUrl || estadioNacional?.estadioUrl,
          competicionId: compId,
          competicionesIds: [compId],
          jugadores: [],
        });
        listaActual = [...listaActual, creado];
      }
    }
  }

  const competicionesFiltradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return competiciones;
    return competiciones.filter(
      (c) =>
        c.nombre.toLowerCase().includes(q) ||
        c.pais.toLowerCase().includes(q) ||
        (c.confederacion ?? "").toLowerCase().includes(q),
    );
  }, [competiciones, busqueda]);

  const equiposFiltrados = useMemo(() => {
    const categoriaObjetivo: CategoriaEquipo =
      seccionActiva === "selecciones" ? "seleccion" : "club";
    const q = busqueda.trim().toLowerCase();

    return equipos.filter((eq) => {
      if (obtenerCategoriaEquipo(eq) !== categoriaObjetivo) return false;

      if (filtroCompeticionClub !== "todas") {
        const ids = (
          eq.competicionesIds ??
          (eq.competicionId !== undefined ? [eq.competicionId] : [])
        ).map(String);
        if (!ids.includes(filtroCompeticionClub)) return false;
      }

      if (!q) return true;
      return (
        eq.nombre.toLowerCase().includes(q) ||
        eq.ciudad.toLowerCase().includes(q) ||
        eq.pais.toLowerCase().includes(q) ||
        eq.estadio.toLowerCase().includes(q)
      );
    });
  }, [equipos, seccionActiva, busqueda, filtroCompeticionClub]);

  const competicionesParaFiltro = useMemo(() => {
    if (seccionActiva === "selecciones") {
      return competiciones.filter((c) => esCompeticionDeSelecciones(c));
    }
    return competiciones.filter((c) => !esCompeticionDeSelecciones(c));
  }, [competiciones, seccionActiva]);

  function contarClubesEnCompeticion(comp: Competicion): number {
    const vinculados = obtenerClubesDeCompeticion(comp, equipos);
    if (vinculados.length > 0) return vinculados.length;
    if (
      Array.isArray(comp.equiposParticipantes) &&
      comp.equiposParticipantes.length > 0
    ) {
      return comp.equiposParticipantes.length;
    }
    return comp.numeroEquipos ?? 0;
  }

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#1E242B]">
      <header className="sticky top-0 z-30 bg-[#143D32] text-white border-b border-[#0E2B23] shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              Gestión de Competiciones, Clubes y Selecciones
            </h1>
            <p className="text-xs text-[#D1FAE5]">
              Logos, banderas, calendarios, clasificaciones/cuadros y
              estadísticas por competición
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl bg-[#0D2921] p-1 border border-white/15">
              <button
                type="button"
                onClick={() => {
                  setSeccionActiva("competiciones");
                  setFiltroCompeticionClub("todas");
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer ${
                  seccionActiva === "competiciones"
                    ? "bg-[#FAF8F3] text-[#143D32]"
                    : "text-white/85 hover:text-white"
                }`}
              >
                Competiciones ({competiciones.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setSeccionActiva("clubes");
                  setFiltroCompeticionClub("todas");
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer ${
                  seccionActiva === "clubes"
                    ? "bg-[#FAF8F3] text-[#143D32]"
                    : "text-white/85 hover:text-white"
                }`}
              >
                Clubes ({totalClubes})
              </button>
              <button
                type="button"
                onClick={() => {
                  setSeccionActiva("selecciones");
                  setFiltroCompeticionClub("todas");
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer ${
                  seccionActiva === "selecciones"
                    ? "bg-[#FAF8F3] text-[#143D32]"
                    : "text-white/85 hover:text-white"
                }`}
              >
                Selecciones ({totalSelecciones})
              </button>
            </div>

            {seccionActiva === "competiciones" && (
              <Boton
                variante="primary"
                onClick={() => setCompeticionEditando("nueva")}
              >
                + Nueva competición
              </Boton>
            )}
            {seccionActiva === "clubes" && (
              <Boton
                variante="primary"
                onClick={() => setEquipoEditando("nuevo_club")}
              >
                + Nuevo club
              </Boton>
            )}
            {seccionActiva === "selecciones" && (
              <Boton
                variante="primary"
                onClick={() => setEquipoEditando("nueva_seleccion")}
              >
                + Nueva selección
              </Boton>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Panel de pruebas controlado para API-Sports (cuida las 100 peticiones/día) */}
        <section className="bg-white p-4 rounded-2xl border border-[#E2DDD2] shadow-2xs space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-bold text-[#143D32]">
                  Sincronización de prueba · API-Sports
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#143D32]/10 text-[#143D32] tabular-nums">
                  Peticiones hoy: {peticionesHoy}/{LIMITE_DIARIO_APISPORTS}
                </span>
                {!tieneApiKeyConfigurada() && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#882938]/15 text-[#882938]">
                    Sin VITE_APISPORTS_KEY (reinicia npm run dev)
                  </span>
                )}
              </div>
              <p className="text-xs text-[#5A6577] mt-0.5">
                Trae logo oficial, equipos, escudos y estadios desde API-Sports
                y los guarda en tu JSON local con caché diaria.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={apiSportsIdSeleccionado}
                onChange={(e) =>
                  setApiSportsIdSeleccionado(Number(e.target.value))
                }
                className="min-h-[38px] px-3 rounded-xl border border-[#C7C1B5] bg-[#FAF8F3] text-xs sm:text-sm font-medium"
                aria-label="Competición del catálogo API-Sports"
              >
                {CATALOGO_COMPETICIONES_APISPORTS.map((item) => (
                  <option key={item.apiId} value={item.apiId}>
                    {item.nombre} ({item.confederacion})
                    {item.habilitadaParaPruebas ? " ★" : ""}
                  </option>
                ))}
              </select>

              <select
                value={temporadaPrueba}
                onChange={(e) => setTemporadaPrueba(Number(e.target.value))}
                className="min-h-[38px] px-2.5 rounded-xl border border-[#C7C1B5] bg-[#FAF8F3] text-xs sm:text-sm font-medium"
                aria-label="Temporada API-Sports"
              >
                <option value={2024}>Temp. 2024 (Plan gratis)</option>
                <option value={2023}>Temp. 2023 (Plan gratis)</option>
                <option value={2022}>Temp. 2022 (Plan gratis)</option>
                <option value={2025}>Temp. 2025</option>
                <option value={2026}>Temp. 2026</option>
              </select>

              <Boton
                variante="primary"
                cargando={sincronizandoApiSports}
                onClick={() => void handleProbarSincronizarApiSports()}
              >
                {sincronizandoApiSports
                  ? "Sincronizando..."
                  : "Sincronizar API-Sports"}
              </Boton>

              <Boton variante="secondary" onClick={limpiarCacheImagenesViejas}>
                Limpiar caché imágenes
              </Boton>
            </div>
          </div>

          {mensajeApiSports && (
            <div className="p-3 rounded-xl bg-[#FAF8F3] border border-[#E2DDD2] text-xs text-[#1E242B] font-medium">
              {mensajeApiSports}
            </div>
          )}
        </section>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-[#E2DDD2] shadow-2xs">
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder={
              seccionActiva === "competiciones"
                ? "Buscar competición por nombre, país o confederación..."
                : seccionActiva === "selecciones"
                  ? "Buscar selección por país o estadio emblemático..."
                  : "Buscar club por nombre, ciudad, país o estadio..."
            }
            className="flex-1 min-h-[42px] px-3.5 rounded-xl border border-[#C7C1B5] bg-[#FAF8F3] text-sm"
          />

          {(seccionActiva === "clubes" || seccionActiva === "selecciones") &&
            competicionesParaFiltro.length > 0 && (
              <select
                value={filtroCompeticionClub}
                onChange={(e) => setFiltroCompeticionClub(e.target.value)}
                className="min-h-[42px] px-3.5 rounded-xl border border-[#C7C1B5] bg-[#FAF8F3] text-sm font-medium"
              >
                <option value="todas">
                  {seccionActiva === "selecciones"
                    ? "Todos los torneos de selecciones"
                    : "Todas las competiciones de clubes"}
                </option>
                {competicionesParaFiltro.map((c) => (
                  <option key={String(c.id)} value={String(c.id)}>
                    {c.nombre}
                  </option>
                ))}
              </select>
            )}
        </div>

        {errorGlobal && (
          <div className="p-4 rounded-2xl bg-[#882938]/10 border border-[#882938]/30 text-sm text-[#882938] flex items-center justify-between gap-4">
            <span>{errorGlobal}</span>
            <Boton variante="secondary" onClick={() => void cargarDatos()}>
              Reintentar
            </Boton>
          </div>
        )}

        {cargando ? (
          <div className="p-12 text-center text-sm text-[#5A6577] bg-white rounded-2xl border border-[#E2DDD2]">
            Cargando datos...
          </div>
        ) : seccionActiva === "competiciones" ? (
          competicionesFiltradas.length > 0 ? (
            <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {competicionesFiltradas.map((comp) => {
                const totalClubes = contarClubesEnCompeticion(comp);
                const esElim = esCompeticionEliminatoria(comp.tipo);
                const esDeSel = esCompeticionDeSelecciones(comp);

                return (
                  <article
                    key={String(comp.id)}
                    className="bg-white rounded-2xl border border-[#E2DDD2] shadow-sm p-5 flex flex-col justify-between gap-4 transition hover:shadow-md"
                  >
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <LogoCompeticion
                            nombre={comp.nombre}
                            logoUrlManual={comp.logoUrl}
                            claseImagen="w-13 h-13"
                          />
                          <div className="min-w-0">
                            <h2 className="text-base font-bold text-[#1E242B] truncate">
                              {comp.nombre}
                            </h2>
                            <div className="text-xs text-[#5A6577] flex items-center gap-1.5 mt-1 flex-wrap">
                              <BanderaPais pais={comp.pais} />
                              <span className="truncate">{comp.pais}</span>
                              <span>·</span>
                              <span>{ETIQUETAS_TIPO[comp.tipo]}</span>
                            </div>
                          </div>
                        </div>

                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold shrink-0 ${
                            comp.activa
                              ? "bg-[#143D32]/15 text-[#143D32]"
                              : "bg-[#882938]/15 text-[#882938]"
                          }`}
                        >
                          {comp.activa ? "Activa" : "Inactiva"}
                        </span>
                      </div>

                      <dl className="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-[#F6F4EF] border border-[#EAE5DA] text-xs">
                        <div>
                          <dt className="text-[#6B7280]">Fundación</dt>
                          <dd className="font-bold text-[#1E242B] mt-0.5 tabular-nums">
                            {comp.anioFundacion}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[#6B7280]">
                            {esDeSel ? "Selecciones" : "Equipos"}
                          </dt>
                          <dd className="font-bold text-[#1E242B] mt-0.5 tabular-nums">
                            {totalClubes}{" "}
                            {esDeSel
                              ? totalClubes === 1
                                ? "selección"
                                : "selecciones"
                              : totalClubes === 1
                                ? "equipo"
                                : "equipos"}
                          </dd>
                        </div>
                      </dl>

                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setCompeticionCentro({
                              competicion: comp,
                              pestana: "calendario",
                            })
                          }
                          className="px-2.5 py-1 rounded-lg bg-[#FAF8F3] hover:bg-[#EFECE4] border border-[#E2DDD2] text-[11px] font-semibold text-[#1E242B] cursor-pointer"
                        >
                          Calendario
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setCompeticionCentro({
                              competicion: comp,
                              pestana: "clasificacion",
                            })
                          }
                          className="px-2.5 py-1 rounded-lg bg-[#FAF8F3] hover:bg-[#EFECE4] border border-[#E2DDD2] text-[11px] font-semibold text-[#1E242B] cursor-pointer"
                        >
                          {esElim ? "Cuadro" : "Clasificación"}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setCompeticionCentro({
                              competicion: comp,
                              pestana: "goleadores",
                            })
                          }
                          className="px-2.5 py-1 rounded-lg bg-[#FAF8F3] hover:bg-[#EFECE4] border border-[#E2DDD2] text-[11px] font-semibold text-[#1E242B] cursor-pointer"
                        >
                          Goleadores
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setCompeticionCentro({
                              competicion: comp,
                              pestana: "porteros",
                            })
                          }
                          className="px-2.5 py-1 rounded-lg bg-[#FAF8F3] hover:bg-[#EFECE4] border border-[#E2DDD2] text-[11px] font-semibold text-[#1E242B] cursor-pointer"
                        >
                          Porteros
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setCompeticionCentro({
                              competicion: comp,
                              pestana: "tarjetas",
                            })
                          }
                          className="px-2.5 py-1 rounded-lg bg-[#FAF8F3] hover:bg-[#EFECE4] border border-[#E2DDD2] text-[11px] font-semibold text-[#1E242B] cursor-pointer"
                        >
                          Tarjetas
                        </button>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#F0ECE2] flex items-center gap-2">
                      <Boton
                        variante="primary"
                        onClick={() => setCompeticionDetalle(comp)}
                        className="flex-1"
                      >
                        {esDeSel
                          ? "Detalles y selecciones"
                          : "Detalles y clubes"}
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
            </section>
          ) : (
            <div className="p-10 text-center bg-white rounded-2xl border border-dashed border-[#C7C1B5] text-sm text-[#5A6577]">
              No hay competiciones que coincidan con el filtro.
            </div>
          )
        ) : equiposFiltrados.length > 0 ? (
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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
          </section>
        ) : (
          <div className="p-10 text-center bg-white rounded-2xl border border-dashed border-[#C7C1B5] text-sm text-[#5A6577]">
            {seccionActiva === "selecciones"
              ? "No hay selecciones nacionales que coincidan con el filtro."
              : "No hay clubes que coincidan con el filtro."}
          </div>
        )}
      </main>

      <Modal
        abierto={Boolean(competicionDetalle)}
        titulo={competicionDetalle?.nombre ?? "Detalle de competición"}
        onCerrar={() => setCompeticionDetalle(null)}
      >
        {competicionDetalle && (
          <CompeticionDetalle
            competicion={competicionDetalle}
            equipos={equipos}
            onGuardarCompeticion={async (id, datos) => {
              await handleGuardarCompeticion(id, datos);
            }}
            onSincronizarClubesCompeticion={handleSincronizarClubesCompeticion}
            onAbrirCentroCompeticion={(comp, pestana = "calendario") =>
              setCompeticionCentro({ competicion: comp, pestana })
            }
            onSeleccionarEquipo={(eq) => setEquipoDetalle(eq)}
            onEditarClick={(c) => setCompeticionEditando(c)}
            onCerrar={() => setCompeticionDetalle(null)}
          />
        )}
      </Modal>

      <Modal
        abierto={Boolean(competicionCentro)}
        titulo={
          competicionCentro
            ? `${competicionCentro.competicion.nombre} · Datos y estadísticas`
            : "Centro de competición"
        }
        onCerrar={() => setCompeticionCentro(null)}
      >
        {competicionCentro && (
          <CompeticionCentro
            competicion={competicionCentro.competicion}
            equipos={equipos}
            pestanaInicial={competicionCentro.pestana}
            onGuardarCompeticion={async (id, datos) => {
              await handleGuardarCompeticion(id, datos);
            }}
          />
        )}
      </Modal>

      <Modal
        abierto={Boolean(competicionEditando)}
        titulo={
          competicionEditando === "nueva"
            ? "Nueva competición"
            : "Editar competición"
        }
        onCerrar={() => setCompeticionEditando(null)}
      >
        {competicionEditando && (
          <FormularioCompeticion
            inicial={
              competicionEditando === "nueva" ? null : competicionEditando
            }
            onGuardar={async (datos) => {
              if (competicionEditando === "nueva") {
                await handleCrearCompeticion(datos);
              } else {
                await handleGuardarCompeticion(competicionEditando.id, datos);
              }
            }}
            onCancelar={() => setCompeticionEditando(null)}
          />
        )}
      </Modal>

      <Modal
        abierto={Boolean(equipoDetalle)}
        titulo={
          equipoDetalle
            ? obtenerCategoriaEquipo(equipoDetalle) === "seleccion"
              ? `Selección de ${equipoDetalle.nombre}`
              : equipoDetalle.nombre
            : "Detalle del equipo"
        }
        onCerrar={() => setEquipoDetalle(null)}
      >
        {equipoDetalle && (
          <EquipoDetalle
            equipo={equipoDetalle}
            competiciones={competiciones}
            onGuardarEquipo={async (id, datos) => {
              await handleGuardarEquipo(id, datos);
            }}
            onEditarClick={(eq) => setEquipoEditando(eq)}
            onCerrar={() => setEquipoDetalle(null)}
          />
        )}
      </Modal>

      <Modal
        abierto={Boolean(equipoEditando)}
        titulo={
          equipoEditando === "nueva_seleccion"
            ? "Nueva selección nacional"
            : equipoEditando === "nuevo_club"
              ? "Nuevo club"
              : equipoEditando &&
                  obtenerCategoriaEquipo(equipoEditando) === "seleccion"
                ? "Editar selección nacional"
                : "Editar club"
        }
        onCerrar={() => setEquipoEditando(null)}
      >
        {equipoEditando && (
          <FormularioEquipo
            inicial={
              equipoEditando === "nuevo_club" ||
              equipoEditando === "nueva_seleccion"
                ? null
                : equipoEditando
            }
            categoriaPorDefecto={
              equipoEditando === "nueva_seleccion" ? "seleccion" : "club"
            }
            competiciones={competiciones}
            onGuardar={async (datos) => {
              if (
                equipoEditando === "nuevo_club" ||
                equipoEditando === "nueva_seleccion"
              ) {
                await handleCrearEquipo(datos);
                setEquipoEditando(null);
              } else {
                await handleGuardarEquipo(equipoEditando.id, datos);
                setEquipoEditando(null);
              }
            }}
            onCancelar={() => setEquipoEditando(null)}
          />
        )}
      </Modal>
    </div>
  );
}

export default App;
