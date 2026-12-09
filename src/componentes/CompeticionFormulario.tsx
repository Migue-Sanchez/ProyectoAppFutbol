import { useState } from "react";
import Boton from "./Boton";
import {
  ETIQUETAS_TIPO,
  TIPOS_COMPETICION,
  type NuevaCompeticion,
  type TipoCompeticion,
} from "../types/Competicion";

interface CompeticionFormProps {
  inicial?: NuevaCompeticion;
  modo: "crear" | "editar";
  onGuardar: (datos: NuevaCompeticion) => Promise<void> | void;
  onCancelar: () => void;
}

// Formulario para crear o editar una competición (todos los campos obligatorios)
export function CompeticionForm({
  inicial,
  modo,
  onGuardar,
  onCancelar,
}: CompeticionFormProps) {
  const [nombre, setNombre] = useState(inicial?.nombre ?? "");
  const [pais, setPais] = useState(inicial?.pais ?? "");
  const [anioFundacion, setAnioFundacion] = useState(
    inicial?.anioFundacion ?? 1955,
  );
  const [tipo, setTipo] = useState<TipoCompeticion>(inicial?.tipo ?? "liga");
  const [activa, setActiva] = useState(inicial?.activa ?? true);
  const [notas, setNotas] = useState(inicial?.notas ?? "");
  const [caracteristicasTexto, setCaracteristicasTexto] = useState(
    (inicial?.caracteristicas ?? []).join(", "),
  );
  const [enviando, setEnviando] = useState(false);
  const [errorForm, setErrorForm] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    // Convierte el texto separado por comas en un array limpio
    const caracteristicas = caracteristicasTexto
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    if (
      !nombre.trim() ||
      !pais.trim() ||
      !anioFundacion ||
      Number(anioFundacion) <= 0 ||
      !tipo ||
      caracteristicas.length === 0 ||
      !notas.trim()
    ) {
      setErrorForm(
        "Todos los campos (nombre, país, año de fundación, formato, características y notas) son obligatorios.",
      );
      return;
    }

    setErrorForm(null);
    setEnviando(true);
    try {
      await onGuardar({
        nombre: nombre.trim(),
        pais: pais.trim(),
        anioFundacion: Number(anioFundacion),
        tipo,
        activa,
        notas: notas.trim(),
        caracteristicas,
        equiposParticipantes: inicial?.equiposParticipantes ?? [],
      });
    } catch (err: unknown) {
      setErrorForm(
        err instanceof Error
          ? err.message
          : "No se pudo guardar la competición.",
      );
    } finally {
      setEnviando(false);
    }
  }

  const estiloInput =
    "mt-1.5 w-full min-h-11 sm:min-h-10 rounded-lg border border-[#BFB9AA] bg-white px-3 py-2 text-sm text-[#1C1B18] placeholder-[#787368] transition hover:border-[#143D32] focus-visible:border-[#143D32] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#143D32]";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {errorForm && (
        <p
          role="alert"
          className="rounded-lg border border-[#C98A94] bg-[#FDF2F4] p-3 text-sm font-medium text-[#7A1F2D]"
        >
          {errorForm}
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold tracking-wide text-[#3D3A33] uppercase">
            Nombre de la competición
            <input
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              required
              className={estiloInput}
            />
          </label>
        </div>

        <div>
          <label className="block text-xs font-semibold tracking-wide text-[#3D3A33] uppercase">
            País / Ámbito
            <input
              type="text"
              value={pais}
              onChange={(e) => setPais(e.target.value)}
              required
              className={estiloInput}
            />
          </label>
        </div>

        <div>
          <label className="block text-xs font-semibold tracking-wide text-[#3D3A33] uppercase">
            Año de fundación
            <input
              type="number"
              min={1850}
              value={anioFundacion}
              onChange={(e) => setAnioFundacion(Number(e.target.value))}
              required
              className={estiloInput}
            />
          </label>
        </div>

        <div>
          <label className="block text-xs font-semibold tracking-wide text-[#3D3A33] uppercase">
            Formato
            <select
              value={tipo}
              onChange={(e) => setTipo(e.target.value as TipoCompeticion)}
              required
              className={`${estiloInput} cursor-pointer`}
            >
              {TIPOS_COMPETICION.map((t) => (
                <option key={t} value={t}>
                  {ETIQUETAS_TIPO[t] ?? t}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold tracking-wide text-[#3D3A33] uppercase">
          Características (separadas por coma)
          <input
            type="text"
            value={caracteristicasTexto}
            onChange={(e) => setCaracteristicasTexto(e.target.value)}
            placeholder="VAR, Fase de grupos, Ascensos..."
            required
            className={estiloInput}
          />
        </label>
      </div>

      <div>
        <label className="block text-xs font-semibold tracking-wide text-[#3D3A33] uppercase">
          Notas
          <textarea
            rows={3}
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            required
            className="mt-1.5 w-full rounded-lg border border-[#BFB9AA] bg-white px-3 py-2 text-sm text-[#1C1B18] placeholder-[#787368] transition hover:border-[#143D32] focus-visible:border-[#143D32] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#143D32]"
          />
        </label>
      </div>

      <div>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-[#D6D1C4] bg-[#FAF9F6] px-3.5 py-2 text-sm font-medium text-[#1C1B18]">
          <input
            type="checkbox"
            checked={activa}
            onChange={(e) => setActiva(e.target.checked)}
            className="h-4 w-4 cursor-pointer accent-[#143D32]"
          />
          Competición activa
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#EAE6DC] pt-4">
        <Boton type="button" variante="ghost" onClick={onCancelar}>
          Cancelar
        </Boton>
        <Boton
          type="submit"
          variante="primary"
          disabled={enviando}
          cargando={enviando}
        >
          {enviando
            ? "Guardando..."
            : modo === "crear"
              ? "Crear competición"
              : "Guardar cambios"}
        </Boton>
      </div>
    </form>
  );
}

export default CompeticionForm;
