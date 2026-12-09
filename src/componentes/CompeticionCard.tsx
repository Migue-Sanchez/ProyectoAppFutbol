import {
  ETIQUETAS_TIPO,
  type Competicion,
  type IdEntidad,
} from "../types/Competicion";
import Boton from "./Boton";
import { BanderaPais } from "./Visuales";

interface CompeticionCardProps {
  competicion: Competicion;
  esFavorita: boolean;
  onToggleFavorita: (id: IdEntidad) => void;
  onVerDetalle: (competicion: Competicion) => void;
  onEditar: (competicion: Competicion) => void;
  onBorrar: (id: IdEntidad) => void;
}

// Tarjeta visual de una competición con acciones rápidas
export function CompeticionCard({
  competicion,
  esFavorita,
  onToggleFavorita,
  onVerDetalle,
  onEditar,
  onBorrar,
}: CompeticionCardProps) {
  return (
    <article className="flex flex-col justify-between rounded-xl border border-[#D6D1C4] bg-white p-5 shadow-xs transition hover:border-[#143D32]">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="break-words text-base font-bold text-[#1C1B18]">
              {competicion.nombre}
            </h3>
            <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[#4A473E]">
              <BanderaPais pais={competicion.pais} />{" "}
              <span className="font-medium text-[#2E2C27]">
                {competicion.pais}
              </span>{" "}
              <span aria-hidden="true">·</span>{" "}
              <span className="rounded-md border border-[#D6D1C4] bg-[#F6F4EF] px-2 py-0.5 font-medium text-[#2E2C27]">
                {ETIQUETAS_TIPO[competicion.tipo] ?? competicion.tipo}
              </span>
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                competicion.activa
                  ? "border border-[#B7D4C8] bg-[#E3EFEA] text-[#143D32]"
                  : "border border-[#D6D1C4] bg-[#EFECE6] text-[#5C584F]"
              }`}
            >
              {competicion.activa ? "Activa" : "Extinta"}
            </span>
            <button
              type="button"
              onClick={() => onToggleFavorita(competicion.id)}
              aria-label={
                esFavorita ? "Quitar de favoritas" : "Marcar como favorita"
              }
              className={`inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg border text-lg transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#143D32] sm:min-h-9 sm:min-w-9 ${
                esFavorita
                  ? "border-[#B45309] bg-[#FEF3C7] text-[#B45309]"
                  : "border-[#D6D1C4] bg-[#FAF9F6] text-[#6E6A5F] hover:border-[#B45309] hover:text-[#B45309]"
              }`}
            >
              {esFavorita ? "★" : "☆"}
            </button>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-2 rounded-lg border border-[#EAE6DC] bg-[#FAF9F6] p-3 text-xs">
          <div>
            <dt className="font-semibold tracking-wide text-[#5C584F] uppercase">
              Fundación
            </dt>
            <dd className="mt-0.5 text-sm font-bold tabular-nums text-[#1C1B18]">
              {competicion.anioFundacion}
            </dd>
          </div>
          {competicion.numeroEquipos !== undefined && (
            <div>
              <dt className="font-semibold tracking-wide text-[#5C584F] uppercase">
                Equipos
              </dt>
              <dd className="mt-0.5 text-sm font-bold tabular-nums text-[#1C1B18]">
                {competicion.numeroEquipos}
              </dd>
            </div>
          )}
        </dl>

        {competicion.notas && (
          <p className="line-clamp-2 break-words text-sm leading-relaxed text-[#4A473E]">
            {competicion.notas}
          </p>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#EAE6DC] pt-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <Boton
            type="button"
            variante="secondary"
            tamano="sm"
            onClick={() => onVerDetalle(competicion)}
          >
            Detalle
          </Boton>
          <Boton
            type="button"
            variante="primary"
            tamano="sm"
            onClick={() => onEditar(competicion)}
          >
            Editar
          </Boton>
        </div>

        <Boton
          type="button"
          variante="danger"
          tamano="sm"
          onClick={() => onBorrar(competicion.id)}
        >
          Borrar
        </Boton>
      </div>
    </article>
  );
}

export default CompeticionCard;
