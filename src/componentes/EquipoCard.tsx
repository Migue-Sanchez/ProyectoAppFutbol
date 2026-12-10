import type { Competicion, Equipo } from "../types/Competicion";
import { obtenerCategoriaEquipo } from "../utils/competicionStats";
import { Boton } from "./Boton";
import { EscudoClub } from "./EscudoClub";
import { EstadioImagen } from "./EstadioImagen";
import { BanderaPais } from "./Visuales";

interface EquipoCardProps {
  equipo: Equipo;
  competiciones?: Competicion[];
  onVerDetalle: (equipo: Equipo) => void;
  onEditar: (equipo: Equipo) => void;
  onEliminar: (equipo: Equipo) => void;
}

export function EquipoCard({
  equipo,
  competiciones = [],
  onVerDetalle,
  onEditar,
  onEliminar,
}: EquipoCardProps) {
  const esSeleccion = obtenerCategoriaEquipo(equipo) === "seleccion";

  const idsCompeticiones = (
    equipo.competicionesIds ??
    (equipo.competicionId !== undefined ? [equipo.competicionId] : [])
  ).map(String);

  const nombresCompeticiones = competiciones
    .filter((c) => idsCompeticiones.includes(String(c.id)))
    .map((c) => c.nombre);

  const totalJugadores = equipo.jugadores?.length ?? 0;

  return (
    <article className="bg-white rounded-2xl border border-[#E2DDD2] shadow-sm p-5 flex flex-col justify-between gap-4 transition hover:shadow-md">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <EscudoClub
              nombre={equipo.nombre}
              escudoUrlManual={equipo.escudoUrl}
              claseImagen="w-13 h-13"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h2 className="text-base font-bold text-[#1E242B] truncate">
                  {equipo.nombre}
                </h2>
                {esSeleccion && (
                  <span className="px-2 py-0.5 rounded-md bg-[#1D4E6E]/12 text-[#1D4E6E] text-[10px] font-bold uppercase tracking-wider">
                    Selección
                  </span>
                )}
              </div>
              <div className="text-xs text-[#5A6577] flex items-center gap-1.5 mt-1 flex-wrap">
                <BanderaPais pais={equipo.pais} />
                <span className="truncate">
                  {esSeleccion
                    ? equipo.pais
                    : `${equipo.ciudad}, ${equipo.pais}`}
                </span>
              </div>
            </div>
          </div>

          <span
            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold shrink-0 ${
              equipo.activo
                ? "bg-[#143D32]/15 text-[#143D32]"
                : "bg-[#882938]/15 text-[#882938]"
            }`}
          >
            {equipo.activo ? "Activa" : "Inactiva"}
          </span>
        </div>

        <EstadioImagen
          nombreEquipo={equipo.nombre}
          nombreEstadio={equipo.estadio}
          estadioUrlManual={equipo.estadioUrl}
          compacta
        />

        <dl className="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-[#F6F4EF] border border-[#EAE5DA] text-xs">
          <div className="min-w-0">
            <dt className="text-[#6B7280]">
              {esSeleccion ? "Estadio emblemático" : "Estadio"}
            </dt>
            <dd
              title={equipo.estadio}
              className="font-bold text-[#1E242B] mt-0.5 truncate"
            >
              {equipo.estadio}
            </dd>
          </div>
          <div>
            <dt className="text-[#6B7280]">Plantilla</dt>
            <dd className="font-bold text-[#1E242B] mt-0.5 tabular-nums">
              {totalJugadores} {totalJugadores === 1 ? "jugador" : "jugadores"}
            </dd>
          </div>
        </dl>

        {nombresCompeticiones.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {nombresCompeticiones.map((nombreComp) => (
              <span
                key={nombreComp}
                className="px-2.5 py-0.5 rounded-lg bg-[#FAF8F3] border border-[#E2DDD2] text-[11px] font-semibold text-[#143D32]"
              >
                {nombreComp}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="pt-3 border-t border-[#F0ECE2] flex items-center gap-2">
        <Boton
          variante="primary"
          onClick={() => onVerDetalle(equipo)}
          className="flex-1"
        >
          {esSeleccion ? "Ver selección" : "Detalles y plantilla"}
        </Boton>
        <Boton variante="secondary" onClick={() => onEditar(equipo)}>
          Editar
        </Boton>
        <Boton variante="danger" onClick={() => onEliminar(equipo)}>
          Borrar
        </Boton>
      </div>
    </article>
  );
}
