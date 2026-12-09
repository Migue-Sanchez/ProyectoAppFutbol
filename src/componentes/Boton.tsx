import type { ButtonHTMLAttributes, ReactNode } from "react";

type VarianteBoton = "primary" | "secondary" | "danger" | "ghost" | "exito";
type TamanoBoton = "sm" | "md" | "lg";

interface BotonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: VarianteBoton;
  tamano?: TamanoBoton;
  cargando?: boolean;
  children: ReactNode;
}

const ESTILOS_VARIANTE: Record<VarianteBoton, string> = {
  primary:
    "border border-[#1D4E6E] bg-[#1D4E6E] text-white hover:bg-[#163D57] active:bg-[#102E42]",
  secondary:
    "border border-[#BFB9AA] bg-white text-[#1C1B18] hover:border-[#143D32] hover:bg-[#F6F4EF] active:bg-[#EAE6DC]",
  danger:
    "border border-[#882938] bg-[#FDF2F4] text-[#882938] hover:bg-[#882938] hover:text-white active:bg-[#6D1F2C]",
  ghost:
    "border border-transparent bg-transparent text-[#3D3A33] hover:border-[#D6D1C4] hover:bg-[#F6F4EF] active:bg-[#EAE6DC]",
  exito:
    "border border-[#B45309] bg-[#B45309] text-white hover:bg-[#92400E] active:bg-[#78350F]",
};

const ESTILOS_TAMANO: Record<TamanoBoton, string> = {
  sm: "min-h-11 sm:min-h-9 px-3.5 py-2 sm:py-1.5 text-xs font-semibold",
  md: "min-h-11 sm:min-h-10 px-4 py-2.5 sm:py-2 text-sm font-semibold",
  lg: "min-h-12 px-5 py-3 text-base font-semibold",
};

// Botón reutilizable que bloquea clics mientras está cargando
export function Boton({
  variante = "primary",
  tamano = "md",
  cargando = false,
  disabled,
  className = "",
  children,
  ...resto
}: BotonProps) {
  return (
    <button
      disabled={disabled || cargando}
      aria-busy={cargando || undefined}
      data-variante={variante}
      data-tamano={tamano}
      className={`inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg transition select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#143D32] disabled:cursor-not-allowed disabled:opacity-45 ${ESTILOS_VARIANTE[variante]} ${ESTILOS_TAMANO[tamano]} ${className}`}
      {...resto}
    >
      {children}
    </button>
  );
}

export default Boton;
