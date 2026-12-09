import type { Competicion, Equipo } from "../types/Competicion";
import { Boton } from "./Boton";
import { EscudoClub } from "./EscudoClub";
import { EstadioImagen } from "./EstadioImagen";
import { BanderaPais } from "./Visuales";

interface EquipoCardProps {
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
  const ids = new Set(
    (
      equipo.competicionesIds ??
      (equipo.competicionId !== undefined ? [equipo.competicionId] : [])
    ).map(String),
  );
  const nombresCompeticiones = competiciones
    .filter((c) => ids.has(String(c.id)))
    .map((c) => c.nombre);

  const totalJugadores = equipo.jugadores?.length ?? 0;

  return (
    <article className="rounded-2xl bg-white border border-[#E2DDD2] shadow-sm hover:shadow-md transition overflow-hidden flex flex-col">
      <EstadioImagen
        nombreEquipo={equipo.nombre}
        nombreEstadio={equipo.estadio}
        estadioUrlManual={equipo.estadioUrl}
        compacta
      />

      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <EscudoClub
                nombre={equipo.nombre}
                escudoUrlManual={equipo.escudoUrl}
              />
              <div className="min-w-0">
                <h3 className="text-lg font-bold text-[#1E242B] truncate">
                  {equipo.nombre}
                </h3>
                <p className="text-xs text-[#5A6577] flex items-center gap-1.5 mt-0.5">
                  <BanderaPais pais={equipo.pais} />
                  <span className="truncate">
                    {equipo.ciudad}, {equipo.pais}
                  </span>
                </p>
              </div>
            </div>

            <span
              className={`px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 ${
                equipo.activo
                  ? "bg-[#143D32]/15 text-[#143D32]"
                  : "bg-[#882938]/15 text-[#882938]"
              }`}
            >
              {equipo.activo ? "Activo" : "Inactivo"}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs text-[#4A5568] bg-[#F6F4EF] p-3 rounded-xl">
            <div>
              <span className="block text-[11px] text-[#6B7280]">
                Fundación
              </span>
              <strong className="text-[#1E242B]">
                {equipo.fechaFuncadion}
              </strong>
            </div>
            <div>
              <span className="block text-[11px] text-[#6B7280]">
                Plantilla
              </span>
              <strong className="text-[#1E242B]">
                {totalJugadores}{" "}
                {totalJugadores === 1 ? "jugador" : "jugadores"}
              </strong>
            </div>
          </div>

          {nombresCompeticiones.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {nombresCompeticiones.slice(0, 3).map((nombre) => (
                <span
                  key={nombre}
                  className="px-2.5 py-1 rounded-md bg-[#1D4E6E]/10 text-[#1D4E6E] text-xs font-medium"
                >
                  {nombre}
                </span>
              ))}
              {nombresCompeticiones.length > 3 && (
                <span className="px-2 py-1 rounded-md bg-[#EFECE4] text-[#4A5568] text-xs font-medium">
                  +{nombresCompeticiones.length - 3}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2 pt-3 border-t border-[#EFECE4]">
          <Boton variante="primary" onClick={() => onVerDetalle(equipo)}>
            Detalle
          </Boton>
          <Boton variante="secondary" onClick={() => onEditar(equipo)}>
            Editar
          </Boton>
          <Boton variante="danger" onClick={() => onEliminar(equipo)}>
            Borrar
          </Boton>
        </div>
      </div>
    </article>
  );
}
