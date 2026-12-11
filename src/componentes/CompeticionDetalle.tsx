import { idLiga, obtenerEquiposDeCompeticionApiSports } from "../services/apiSportService";
import { useEffect, useMemo, useState } from "react";
import type {
  ClubCompeticionApi,
  Competicion,
  Equipo,
  NuevaCompeticion,
} from "../types/Competicion";
import { obtenerClubesCompeticionApi } from "../services/clubMediaApi";
import {
  calcularEstadisticasCompeticion,
  esCompeticionDeSelecciones,
  obtenerClubesDeCompeticion,
} from "../utils/competicionStats";
import { GestionTemporadas } from "./GestionTemporadas";
import { Boton } from "./Boton";
import { EscudoClub } from "./EscudoClub";
import { LogoCompeticion } from "./LogoCompeticion";
import { BanderaPais } from "./Visuales";

export type PestanaCompeticion =
  | "calendario"
  | "clasificacion"
  | "goleadores"
  | "porteros"
  | "tarjetas";

interface CompeticionDetalleProps {
  competicion: Competicion;
  equipos: Equipo[];
  onGuardarCompeticion: (
    id: Competicion["id"],
    datos: NuevaCompeticion,
  ) => Promise<void>;
  onSincronizarClubesCompeticion: (
    competicion: Competicion,
    clubesApi: ClubCompeticionApi[],
    nombreClubManual?: string,
    idClubQuitar?: Equipo["id"],
  ) => Promise<void>;
  onAbrirCentroCompeticion: (
    competicion: Competicion,
    pestana?: PestanaCompeticion,
  ) => void;
  onDatosActualizados?: () => Promise<void>;
  onSeleccionarEquipo?: (equipo: Equipo) => void;
  onEditarClick: (competicion: Competicion) => void;
  onCerrar: () => void;
}

export function CompeticionDetalle({
  competicion,
  equipos,
  onGuardarCompeticion,
  onSincronizarClubesCompeticion,
  onAbrirCentroCompeticion,
  onSeleccionarEquipo,
  onDatosActualizados,
  onEditarClick,
  onCerrar,
}: CompeticionDetalleProps) {
  const esDeSelecciones = esCompeticionDeSelecciones(competicion);
  const etiquetaSingular = esDeSelecciones ? "selección" : "club";
  const etiquetaPlural = esDeSelecciones ? "selecciones" : "equipos";

  const [nombreClubManual, setNombreClubManual] = useState("");
  const [textoFijarLote, setTextoFijarLote] = useState(() =>
    (competicion.equiposParticipantes ?? []).join(", "),
  );
  const [anioApi, setAnioApi] = useState(2024);
  const [cargandoApi, setCargandoApi] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);

  useEffect(() => {
    setMensaje(null);
    setNombreClubManual("");
    setTextoFijarLote((competicion.equiposParticipantes ?? []).join(", "));
  }, [competicion.id, competicion.equiposParticipantes]);

  const clubesDeCompeticion = useMemo(
    () => obtenerClubesDeCompeticion(competicion, equipos),
    [competicion, equipos],
  );

  const statsCompeticion = useMemo(
    () => calcularEstadisticasCompeticion(clubesDeCompeticion),
    [clubesDeCompeticion],
  );

  const maximoGoleadorMostrado =
    competicion.maximoGoleadorActual?.trim() ||
    statsCompeticion.liderGoleadorTexto ||
    (statsCompeticion.tieneEstadisticasReales
      ? "Sin goles registrados"
      : "Pendiente de estadísticas de temporada (API de pago)");

  async function handleCargarClubesDesdeApi() {
    setCargandoApi(true);
    setMensaje(null);
    try {
      const liga = idLiga(competicion);
      const encontrados = liga ? (await obtenerEquiposDeCompeticionApiSports(liga, anioApi)).equipos : await obtenerClubesCompeticionApi(competicion.nombre, competicion.pais);
      if (encontrados.length === 0) {
        setMensaje(
          `No se encontraron ${etiquetaPlural} automáticamente en la API gratuita para esta competición. Puedes fijarlas manualmente.`,
        );
        return;
      }

      const marcados = encontrados.map((item) => ({
        ...item,
        esSeleccion: esDeSelecciones,
      }));

      setGuardando(true);
      await onSincronizarClubesCompeticion(competicion, marcados);

      const nombresActualizados = marcados.map((c) => c.nombre);
      const { id: _id, ...resto } = competicion;
      await onGuardarCompeticion(competicion.id, {
        ...resto,
        equiposParticipantes: nombresActualizados,
        numeroEquipos: nombresActualizados.length,
      });

      setMensaje(
        `Se importaron y fijaron ${marcados.length} ${etiquetaPlural} desde la API.`,
      );
    } catch (err) {
      setMensaje(
        err instanceof Error
          ? err.message
          : `No se pudieron importar las ${etiquetaPlural} desde la API.`,
      );
    } finally {
      setCargandoApi(false);
      setGuardando(false);
    }
  }

  async function handleFijarListadoEquipos(e: React.FormEvent) {
    e.preventDefault();
    const nombres = textoFijarLote
      .split(/[\n,;]+/)
      .map((n) => n.trim())
      .filter(Boolean);

    setGuardando(true);
    setMensaje(null);
    try {
      const candidatosApi: ClubCompeticionApi[] = nombres.map((nombre) => ({
        nombre,
        pais: esDeSelecciones ? nombre : competicion.pais,
        esSeleccion: esDeSelecciones,
      }));
      if (candidatosApi.length > 0) {
        await onSincronizarClubesCompeticion(competicion, candidatosApi);
      }

      const { id: _id, ...resto } = competicion;
      await onGuardarCompeticion(competicion.id, {
        ...resto,
        equiposParticipantes: nombres,
        numeroEquipos:
          nombres.length > 0 ? nombres.length : resto.numeroEquipos,
      });

      setMensaje(
        `Se fijaron ${nombres.length} ${etiquetaPlural} participantes en la competición.`,
      );
    } finally {
      setGuardando(false);
    }
  }

  async function handleAgregarClubManual(e: React.FormEvent) {
    e.preventDefault();
    const limpio = nombreClubManual.trim();
    if (!limpio) return;

    setGuardando(true);
    setMensaje(null);
    try {
      await onSincronizarClubesCompeticion(competicion, [], limpio);

      const yaIncluido = (competicion.equiposParticipantes ?? []).some(
        (n) => n.trim().toLowerCase() === limpio.toLowerCase(),
      );
      const nuevosParticipantes = yaIncluido
        ? competicion.equiposParticipantes
        : [...(competicion.equiposParticipantes ?? []), limpio];

      const { id: _id, ...resto } = competicion;
      await onGuardarCompeticion(competicion.id, {
        ...resto,
        equiposParticipantes: nuevosParticipantes,
        numeroEquipos: nuevosParticipantes?.length ?? resto.numeroEquipos,
      });

      setNombreClubManual("");
      setMensaje(
        `${esDeSelecciones ? "Selección" : "Club"} "${limpio}" fijado a la competición y sincronizado.`,
      );
    } finally {
      setGuardando(false);
    }
  }

  async function handleQuitarClubDeCompeticion(equipo: Equipo) {
    setGuardando(true);
    setMensaje(null);
    try {
      await onSincronizarClubesCompeticion(
        competicion,
        [],
        undefined,
        equipo.id,
      );

      const restantes = (competicion.equiposParticipantes ?? []).filter(
        (n) => n.trim().toLowerCase() !== equipo.nombre.trim().toLowerCase(),
      );

      const { id: _id, ...resto } = competicion;
      await onGuardarCompeticion(competicion.id, {
        ...resto,
        equiposParticipantes: restantes,
        numeroEquipos: restantes.length,
      });

      setMensaje(`Se quitó "${equipo.nombre}" de esta competición.`);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="space-y-6 text-[#1E242B]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2DDD2]">
        <div className="flex items-center gap-4">
          <LogoCompeticion
            nombre={competicion.nombre}
            logoUrlManual={competicion.logoUrl}
            claseImagen="w-16 h-16"
          />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-xl sm:text-2xl font-bold text-[#143D32]">
                {competicion.nombre}
              </h3>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  competicion.activa
                    ? "bg-[#143D32]/15 text-[#143D32]"
                    : "bg-[#882938]/15 text-[#882938]"
                }`}
              >
                {competicion.activa ? "Activa" : "Inactiva"}
              </span>
              {esDeSelecciones && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#1D4E6E]/15 text-[#1D4E6E]">
                  Selecciones nacionales
                </span>
              )}
            </div>
            <p className="text-sm text-[#4A5568] mt-1 flex items-center gap-2 flex-wrap">
              <BanderaPais pais={competicion.pais} />
              <span>{competicion.pais}</span>
              <span>•</span>
              <span>Fundada en {competicion.anioFundacion}</span>
              {competicion.confederacion && (
                <>
                  <span>•</span>
                  <span>{competicion.confederacion}</span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Boton
            variante="primary"
            onClick={() => {
              onAbrirCentroCompeticion(competicion, "calendario");
            }}
          >
            Calendario y tablas
          </Boton>
          <Boton
            variante="secondary"
            onClick={() => {
              onCerrar();
              onEditarClick(competicion);
            }}
          >
            Editar
          </Boton>
        </div>
      </div>

      <label className="block">Año de consulta API <input type="number" className="border rounded p-2" value={anioApi} onChange={e => setAnioApi(Number(e.target.value))}/></label>
      <GestionTemporadas key={String(competicion.id)} competicion={competicion} equipos={equipos} onDatosActualizados={onDatosActualizados} onSeleccionarEquipo={onSeleccionarEquipo ? (equipo) => { onSeleccionarEquipo(equipo); } : undefined} />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="p-3.5 rounded-xl bg-[#FAF8F3] border border-[#E2DDD2]">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#5A6577]">
            Último campeón
          </p>
          <p className="text-base font-bold text-[#143D32] mt-1">
            {competicion.ultimoCampeon?.trim() || "Por confirmar"}
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-[#FAF8F3] border border-[#E2DDD2]">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#5A6577]">
            Máximo goleador actual
          </p>
          <p className="text-base font-bold text-[#1D4E6E] mt-1">
            {maximoGoleadorMostrado}
          </p>
        </div>
      </div>

      {competicion.notas && (
        <p className="text-sm text-[#4A5568] bg-[#FAF8F3] p-3 rounded-xl border border-[#E2DDD2]">
          {competicion.notas}
        </p>
      )}

      <section className="space-y-4 pt-2 border-t border-[#E2DDD2]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-[#143D32]">
              {esDeSelecciones
                ? "Selecciones participantes"
                : "Equipos participantes"}{" "}
              ({clubesDeCompeticion.length}
              {competicion.numeroEquipos
                ? ` / ${competicion.numeroEquipos} previstos`
                : ""}
              )
            </h4>
            <p className="text-xs text-[#5A6577]">
              Haz clic en {esDeSelecciones ? "una selección" : "un club"} para
              abrir su ficha completa, o fija participantes de la competición.
            </p>
          </div>

          <Boton
            variante="primary"
            onClick={() => void handleCargarClubesDesdeApi()}
            cargando={cargandoApi || guardando}
          >
            {cargandoApi
              ? "Cargando..."
              : esDeSelecciones
                ? "Cargar selecciones desde API"
                : "Cargar clubes desde API"}
          </Boton>
        </div>

        {mensaje && (
          <div className="p-3 rounded-lg bg-[#1D4E6E]/10 border border-[#1D4E6E]/25 text-xs text-[#1D4E6E] font-medium">
            {mensaje}
          </div>
        )}

        <form
          onSubmit={(e) => void handleFijarListadoEquipos(e)}
          className="space-y-2 p-3.5 rounded-xl bg-[#FAF8F3] border border-[#E2DDD2]"
        >
          <label className="block text-xs font-bold uppercase tracking-wider text-[#4A5568]">
            Fijar listado de {etiquetaPlural} participantes (separadas por coma
            o salto de línea)
          </label>
          <textarea
            rows={2}
            value={textoFijarLote}
            onChange={(e) => setTextoFijarLote(e.target.value)}
            placeholder={
              esDeSelecciones
                ? "Ej. España, Francia, Inglaterra, Alemania, Argentina, Brasil..."
                : "Ej. Real Madrid, FC Barcelona, Atlético de Madrid..."
            }
            className="w-full p-2.5 rounded-lg border border-[#C7C1B5] bg-white text-sm"
          />
          <div className="flex justify-end">
            <Boton type="submit" variante="secondary" cargando={guardando}>
              Fijar {etiquetaPlural} participantes
            </Boton>
          </div>
        </form>

        <form
          onSubmit={handleAgregarClubManual}
          className="flex flex-col sm:flex-row gap-2 p-3 rounded-xl bg-[#EFECE4]/70 border border-[#DDD7CA]"
        >
          <input
            type="text"
            placeholder={
              esDeSelecciones
                ? "Añadir una selección nacional (ej. Inglaterra)..."
                : "Añadir un equipo más a esta competición..."
            }
            value={nombreClubManual}
            onChange={(e) => setNombreClubManual(e.target.value)}
            className="flex-1 min-h-[40px] px-3 rounded-lg border border-[#C7C1B5] bg-white text-sm"
          />
          <Boton type="submit" variante="secondary" cargando={guardando}>
            Añadir {etiquetaSingular}
          </Boton>
        </form>

        {clubesDeCompeticion.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-80 overflow-y-auto pr-1">
            {clubesDeCompeticion.map((eq) => (
              <div
                key={String(eq.id)}
                className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white border border-[#E2DDD2] hover:border-[#143D32]/50 transition"
              >
                <button
                  type="button"
                  onClick={() => {
                    if (onSeleccionarEquipo) {
                      onSeleccionarEquipo(eq);
                    }
                  }}
                  className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer group"
                  title={`Ver ficha de ${eq.nombre}`}
                >
                  <EscudoClub
                    nombre={eq.nombre}
                    escudoUrlManual={eq.escudoUrl}
                    claseImagen="w-10 h-10"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#1E242B] group-hover:text-[#143D32] group-hover:underline truncate">
                      {eq.nombre}
                    </p>
                    <p className="text-xs text-[#5A6577] truncate">
                      {esDeSelecciones
                        ? `${eq.pais} · ${eq.estadio}`
                        : `${eq.ciudad}, ${eq.pais} · ${eq.estadio}`}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => void handleQuitarClubDeCompeticion(eq)}
                  className="min-w-[34px] min-h-[34px] rounded-lg text-[#882938] hover:bg-[#882938]/10 text-xs font-bold cursor-pointer shrink-0"
                  title="Quitar de esta competición"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6 rounded-xl border border-dashed border-[#C7C1B5] text-center text-sm text-[#5A6577]">
            Aún no hay {etiquetaPlural} fijadas en esta competición. Puedes
            fijar el listado arriba o pulsar{" "}
            <strong className="text-[#143D32]">
              {esDeSelecciones
                ? "Cargar selecciones desde API"
                : "Cargar clubes desde API"}
            </strong>
            .
          </div>
        )}
      </section>
    </div>
  );
}
