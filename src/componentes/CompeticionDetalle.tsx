import { ETIQUETAS_TIPO, type Competicion } from "../types/Competicion";
import { BanderaPais } from "./Visuales";

interface CompeticionDetalleProps {
  competicion: Competicion;
}

// Vista detallada de una competición mostrada dentro de un modal
export function CompeticionDetalle({ competicion }: CompeticionDetalleProps) {
  return (
    <div className="space-y-5 text-sm text-[#1C1B18]">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D6D1C4] bg-[#FAF9F6] p-4">
        <p className="flex flex-wrap items-center gap-2 text-sm text-[#2E2C27]">
          <BanderaPais pais={competicion.pais} />{" "}
          <strong className="font-semibold text-[#1C1B18]">
            {competicion.pais}
          </strong>{" "}
          <span aria-hidden="true">·</span>{" "}
          <span className="rounded-md border border-[#D6D1C4] bg-white px-2.5 py-0.5 text-xs font-medium text-[#2E2C27]">
            {ETIQUETAS_TIPO[competicion.tipo] ?? competicion.tipo}
          </span>
        </p>
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
            competicion.activa
              ? "border border-[#B7D4C8] bg-[#E3EFEA] text-[#143D32]"
              : "border border-[#D6D1C4] bg-[#EFECE6] text-[#5C584F]"
          }`}
        >
          {competicion.activa ? "Activa" : "Extinta"}
        </span>
      </div>

      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-[#EAE6DC] bg-white p-3">
          <dt className="text-xs font-semibold tracking-wide text-[#5C584F] uppercase">
            Año de fundación
          </dt>
          <dd className="mt-1 text-base font-bold tabular-nums text-[#1C1B18]">
            {competicion.anioFundacion}
          </dd>
        </div>
        {competicion.numeroEquipos !== undefined && (
          <div className="rounded-lg border border-[#EAE6DC] bg-white p-3">
            <dt className="text-xs font-semibold tracking-wide text-[#5C584F] uppercase">
              Número de equipos
            </dt>
            <dd className="mt-1 text-base font-bold tabular-nums text-[#1C1B18]">
              {competicion.numeroEquipos}
            </dd>
          </div>
        )}
        <div className="rounded-lg border border-[#EAE6DC] bg-white p-3">
          <dt className="text-xs font-semibold tracking-wide text-[#5C584F] uppercase">
            Confederación
          </dt>
          <dd className="mt-1 break-words font-semibold text-[#1C1B18]">
            {competicion.confederacion || "UEFA"}
          </dd>
        </div>
        <div className="rounded-lg border border-[#EAE6DC] bg-white p-3">
          <dt className="text-xs font-semibold tracking-wide text-[#5C584F] uppercase">
            Último campeón
          </dt>
          <dd className="mt-1 break-words font-semibold text-[#143D32]">
            {competicion.ultimoCampeon || "No registrado"}
          </dd>
        </div>
      </dl>

      {competicion.caracteristicas &&
        competicion.caracteristicas.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-xs font-semibold tracking-wide text-[#5C584F] uppercase">
              Características
            </h3>
            <ul className="flex flex-wrap gap-2">
              {competicion.caracteristicas.map((caract) => (
                <li
                  key={caract}
                  className="rounded-md border border-[#B7D4C8] bg-[#E3EFEA] px-2.5 py-1 text-xs font-semibold text-[#143D32]"
                >
                  {caract}
                </li>
              ))}
            </ul>
          </div>
        )}

      {competicion.equiposParticipantes &&
        competicion.equiposParticipantes.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-xs font-semibold tracking-wide text-[#5C584F] uppercase">
              Equipos participantes ({competicion.equiposParticipantes.length})
            </h3>
            <ul className="flex flex-wrap gap-2">
              {competicion.equiposParticipantes.map((eq) => (
                <li
                  key={eq}
                  className="rounded-md border border-[#D6D1C4] bg-[#F6F4EF] px-2.5 py-1 text-xs font-medium text-[#2E2C27]"
                >
                  {eq}
                </li>
              ))}
            </ul>
          </div>
        )}

      {competicion.notas && (
        <div className="space-y-1.5 rounded-lg border border-[#EAE6DC] bg-[#FAF9F6] p-3.5">
          <h3 className="text-xs font-semibold tracking-wide text-[#5C584F] uppercase">
            Notas
          </h3>
          <p className="break-words leading-relaxed text-[#2E2C27]">
            {competicion.notas}
          </p>
        </div>
      )}
    </div>
  );
}

export default CompeticionDetalle;
