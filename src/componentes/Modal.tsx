import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Boton from "./Boton";

interface ModalProps {
  abierto: boolean;
  titulo: string;
  onCerrar: () => void;
  children: ReactNode;
}

// Ventana modal superpuesta encima de toda la página mediante Portal
export function Modal({ abierto, titulo, onCerrar, children }: ModalProps) {
  // Permite cerrar el modal pulsando la tecla Escape
  useEffect(() => {
    if (!abierto) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onCerrar();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [abierto, onCerrar]);

  // Evita que se haga scroll en la página de fondo mientras el modal está abierto
  useEffect(() => {
    if (!abierto) return;
    const scrollAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = scrollAnterior;
    };
  }, [abierto]);

  if (!abierto) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-titulo"
      onClick={onCerrar}
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#1C1B18]/65 p-4 backdrop-blur-xs"
    >
      {/* Evita que hacer clic dentro del contenido cierre el modal */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[#D6D1C4] bg-white text-[#1C1B18] shadow-2xl"
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#D6D1C4] bg-[#FAF9F6] px-6 py-4">
          <h2
            id="modal-titulo"
            className="break-words text-lg font-bold text-[#1C1B18]"
          >
            {titulo}
          </h2>
          <Boton
            type="button"
            variante="ghost"
            tamano="sm"
            onClick={onCerrar}
            aria-label="Cerrar ventana"
          >
            ✕
          </Boton>
        </div>

        <div className="overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

export default Modal;
