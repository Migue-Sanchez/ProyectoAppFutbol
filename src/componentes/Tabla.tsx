import type { ReactNode } from "react";

export interface Columna<T> {
  key: string;
  titulo: string;
  render?: (fila: T) => ReactNode;
}

interface TablaProps<T> {
  datos: T[];
  columnas: Columna<T>[];
  keyExtractor: (fila: T) => string | number;
  mensajeVacio?: string;
}

// Tabla genérica reutilizable para mostrar listas de cualquier entidad
export function Tabla<T>({
  datos,
  columnas,
  keyExtractor,
  mensajeVacio = "No hay elementos para mostrar.",
}: TablaProps<T>) {
  if (datos.length === 0) {
    return (
      <p className="rounded-xl border border-[#D6D1C4] bg-white p-8 text-center text-sm font-medium text-[#3D3A33]">
        {mensajeVacio}
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-[#D6D1C4] bg-white shadow-xs">
      <table className="w-full border-collapse text-left text-sm">
        <thead className="border-b border-[#D6D1C4] bg-[#EDE9DF] text-xs font-bold tracking-wider text-[#2E2C27] uppercase">
          <tr>
            {columnas.map((col) => (
              <th key={col.key} scope="col" className="px-4 py-3.5">
                {col.titulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#EAE6DC]">
          {datos.map((fila) => (
            <tr
              key={keyExtractor(fila)}
              className="transition-colors hover:bg-[#FAF8F3]"
            >
              {columnas.map((col) => (
                <td
                  key={col.key}
                  className="px-4 py-3.5 align-middle text-[#1C1B18]"
                >
                  {col.render
                    ? col.render(fila)
                    : String((fila as Record<string, unknown>)[col.key] ?? "")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default Tabla;
