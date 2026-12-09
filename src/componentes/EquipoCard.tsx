import type { Competicion, Equipo } from "../types/Competicion";
import { Boton } from "./Boton";
import { EscudoClub } from "./EscudoClub";
import { EstadioImagen } from "./EstadioImagen";
import { BanderaPais } from "./Visuales";

export interface EquipoCardProps {
  equipo: Equipo;
  competiciones: Competicion[];
  onVerDetalle: (equipo: Equipo) => void;
  onEditar: (equipo: Equipo) => void;
  onEliminar: (equipo: Equipo) => void;
}

export function EquipoCard({
  equipo,
  competiciones,
  onVerDetalle,
  onEditar,
  onEliminar,
}: EquipoCardProps) {
  const idsCompeticion = new Set(
    (
      equipo.competicionesIds ??
      (equipo.competicionId !== undefined ? [equipo.competicionId] : [])
    ).map(String),
  );

  const competicionesAsociadas = competiciones.filter((comp) =>
    idsCompeticion.has(String(comp.id)),
  );

  const cantidadJugadores = Array.isArray(equipo.jugadores)
    ? equipo.jugadores.length
    : 0;

  return (
    <article className="bg-white rounded-2xl border border-[#E2DDD2] shadow-sm overflow-hidden flex flex-col justify-between transition hover:shadow-md">
      <div>
        <div className="relative">
          <EstadioImagen
            nombreEquipo={equipo.nombre}
            nombreEstadio={equipo.estadio}
            estadioUrlManual={equipo.estadioUrl}
          />
          <span className="absolute top-3 right-3 px-2.5 py-1 rounded-md bg-[#143D32]/90 text-white text-[11px] font-semibold tracking-wide">
            Estadio
          </span>
        </div>

        <div className="p-4 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <EscudoClub
                nombre={equipo.nombre}
                escudoUrlManual={equipo.escudoUrl}
                claseImagen="w-11 h-11"
              />
              <div className="min-w-0">
                <h3 className="text-base font-bold text-[#1E242B] truncate">
                  {equipo.nombre}
                </h3>
                <div className="flex items-center gap-1.5 text-xs text-[#5A6577] mt-0.5 flex-wrap">
                  <BanderaPais pais={equipo.pais} />
                  <span className="truncate">
                    {equipo.ciudad}, {equipo.pais}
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
              {equipo.activo ? "Activo" : "Inactivo"}
            </span>
          </div>

          <dl className="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-[#F6F4EF] border border-[#EAE5DA] text-xs">
            <div>
              <dt className="text-[#6B7280]">Fundación</dt>
              <dd className="font-bold text-[#1E242B] mt-0.5 tabular-nums">
                {equipo.fechaFuncadion}
              </dd>
            </div>
            <div>
              <dt className="text-[#6B7280]">Plantilla</dt>
              <dd className="font-bold text-[#1E242B] mt-0.5 tabular-nums">
                {cantidadJugadores}{" "}
                {cantidadJugadores === 1 ? "jugador" : "jugadores"}
              </dd>
            </div>
          </dl>

          {competicionesAsociadas.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {competicionesAsociadas.map((comp) => (
                <span
                  key={String(comp.id)}
                  className="px-2.5 py-1 rounded-md bg-[#EFECE4] text-[#374151] text-[11px] font-medium"
                >
                  {comp.nombre}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="px-4 pb-4 pt-2 flex items-center gap-2 border-t border-[#F0ECE2]">
        <Boton
          variante="primary"
          onClick={() => onVerDetalle(equipo)}
          className="flex-1"
        >
          Detalle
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

export default EquipoCard;
