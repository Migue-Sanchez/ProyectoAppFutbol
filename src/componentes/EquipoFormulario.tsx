import { useState } from "react";
import type { FormEvent } from "react";

import type {
  Competicion,
  Equipo,
  IdEntidad,
  NuevoEquipo,
} from "../types/Competicion";

import { Boton } from "./Boton";

interface EquipoFormularioProps {
  equipoInicial?: Equipo | null;
  competiciones: Competicion[];
  onGuardar: (datos: NuevoEquipo) => Promise<void>;
  onCancelar: () => void;
}

export function EquipoFormulario({
  equipoInicial,
  competiciones,
  onGuardar,
  onCancelar,
}: EquipoFormularioProps) {
  const [nombre, setNombre] = useState(equipoInicial?.nombre ?? "");
  const [ciudad, setCiudad] = useState(equipoInicial?.ciudad ?? "");
  const [pais, setPais] = useState(equipoInicial?.pais ?? "");

  const [fechaFundacion, setFechaFundacion] = useState(
    String(equipoInicial?.fechaFundacion ?? equipoInicial?.fechaFuncadion ?? 1900),
  );

  const [estadio, setEstadio] = useState(equipoInicial?.estadio ?? "");
  const [estadioUrl, setEstadioUrl] = useState(equipoInicial?.estadioUrl ?? "");
  const [escudoUrl, setEscudoUrl] = useState(equipoInicial?.escudoUrl ?? "");
  const [activo, setActivo] = useState(equipoInicial?.activo ?? true);

  const idsIniciales: IdEntidad[] =
    equipoInicial?.competicionesIds ??
    (equipoInicial?.competicionId !== undefined
      ? [equipoInicial.competicionId]
      : []);

  const [competicionesIds, setCompeticionesIds] =
    useState<IdEntidad[]>(idsIniciales);

  const [errorForm, setErrorForm] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  // Añade o elimina una competición de la selección
  function toggleCompeticion(id: IdEntidad) {
    setCompeticionesIds((prev) => {
      const existe = prev.some((item) => String(item) === String(id));

      if (existe) {
        return prev.filter((item) => String(item) !== String(id));
      }

      return [...prev, id];
    });
  }

  // Gestiona el envío del formulario
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorForm(null);

    // Comprobar campos obligatorios
    if (!nombre.trim() || !ciudad.trim() || !pais.trim() || !estadio.trim()) {
      setErrorForm(
        "Nombre, ciudad, país y estadio del club son campos obligatorios.",
      );
      return;
    }

    // Validar año de fundación
    const anioNum = Number(fechaFundacion);
    const anioActual = new Date().getFullYear();

    if (
      fechaFundacion.trim() === "" ||
      !Number.isInteger(anioNum) ||
      anioNum < 1850 ||
      anioNum > anioActual
    ) {
      setErrorForm(
        `El año de fundación debe estar entre 1850 y ${anioActual}.`,
      );
      return;
    }

    setEnviando(true);

    try {
      await onGuardar({
        nombre: nombre.trim(),
        ciudad: ciudad.trim(),
        pais: pais.trim(),
        fechaFundacion: anioNum,
        estadio: estadio.trim(),
        estadioUrl: estadioUrl.trim() || undefined,
        escudoUrl: escudoUrl.trim() || undefined,
        competicionesIds,
        competicionId: competicionesIds[0],
        activo,
        jugadores: equipoInicial?.jugadores ?? [],
      });
    } catch (err) {
      setErrorForm(
        err instanceof Error ? err.message : "Error al guardar el club.",
      );
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 text-[#1E242B]">
      {/* Mostrar errores */}
      {errorForm && (
        <div className="p-3 rounded-xl bg-[#882938]/10 border border-[#882938]/30 text-sm text-[#882938] font-medium">
          {errorForm}
        </div>
      )}

      {/* Datos principales del equipo */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold mb-1">
            Nombre del club *
          </label>

          <input
            type="text"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ej. Real Madrid, Arsenal, Inter..."
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#C7C1B5] bg-white text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold mb-1">
            Año de fundación *
          </label>

          <input
            type="number"
            min={1850}
            max={new Date().getFullYear()}
            step={1}
            value={fechaFundacion}
            onChange={(e) => setFechaFundacion(e.target.value)}
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#C7C1B5] bg-white text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold mb-1">Ciudad *</label>

          <input
            type="text"
            value={ciudad}
            onChange={(e) => setCiudad(e.target.value)}
            placeholder="Ej. Madrid, Londres, Milán..."
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#C7C1B5] bg-white text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold mb-1">País *</label>

          <input
            type="text"
            value={pais}
            onChange={(e) => setPais(e.target.value)}
            placeholder="Ej. España, Inglaterra, Italia..."
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#C7C1B5] bg-white text-sm"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-sm font-semibold mb-1">Estadio *</label>

          <input
            type="text"
            value={estadio}
            onChange={(e) => setEstadio(e.target.value)}
            placeholder="Ej. Santiago Bernabéu, Emirates Stadium..."
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#C7C1B5] bg-white text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold mb-1">
            URL foto del estadio (opcional)
          </label>

          <input
            type="url"
            value={estadioUrl}
            onChange={(e) => setEstadioUrl(e.target.value)}
            placeholder="Si se deja vacío, se busca en la API"
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#C7C1B5] bg-white text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold mb-1">
            URL del escudo (opcional)
          </label>

          <input
            type="url"
            value={escudoUrl}
            onChange={(e) => setEscudoUrl(e.target.value)}
            placeholder="Si se deja vacío, se busca en la API"
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#C7C1B5] bg-white text-sm"
          />
        </div>
      </div>

      {/* Selección de competiciones */}
      <div>
        <span className="block text-sm font-semibold mb-2">
          Competiciones en las que participa
        </span>

        <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto p-3 rounded-xl bg-[#F6F4EF] border border-[#DDD7CA]">
          {competiciones.map((comp) => {
            const marcada = competicionesIds.some(
              (id) => String(id) === String(comp.id),
            );

            return (
              <button
                key={String(comp.id)}
                type="button"
                onClick={() => toggleCompeticion(comp.id)}
                className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                  marcada
                    ? "bg-[#143D32] text-white border-[#143D32]"
                    : "bg-white text-[#1E242B] border-[#C7C1B5] hover:bg-[#EFECE4]"
                }`}
              >
                {marcada ? "✓ " : ""}
                {comp.nombre}
              </button>
            );
          })}
        </div>
      </div>

      {/* Estado del club */}
      <label className="flex items-center gap-3 min-h-[44px] cursor-pointer select-none">
        <input
          type="checkbox"
          checked={activo}
          onChange={(e) => setActivo(e.target.checked)}
          className="w-5 h-5 accent-[#143D32]"
        />

        <span className="text-sm font-medium">Club activo en competición</span>
      </label>

      {/* Botones */}
      <div className="flex justify-end gap-3 pt-4 border-t border-[#E2DDD2]">
        <Boton type="button" variante="secondary" onClick={onCancelar}>
          Cancelar
        </Boton>

        <Boton type="submit" variante="primary" cargando={enviando}>
          {enviando
            ? "Guardando..."
            : equipoInicial
              ? "Guardar cambios"
              : "Crear club"}
        </Boton>
      </div>
    </form>
  );
}
