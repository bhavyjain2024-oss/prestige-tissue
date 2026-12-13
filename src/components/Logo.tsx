import { Link } from "react-router-dom";

interface LogoProps {
  className?: string;
}

const Logo = ({ className }: LogoProps) => {
  return (
    <Link
      to="/"
      className={`flex items-center gap-2 sm:gap-3 cursor-pointer min-w-0 ${className || ""}`}
      aria-label="Prestige Tissues by Laxmi Eco Ware — home"
    >
      <img
        src="/prestige-logo.jpeg"
        alt="Prestige Tissues by Laxmi Eco Ware"
        className="h-10 sm:h-12 w-auto object-contain rounded-lg shrink-0"
      />
      <span className="hidden min-[420px]:flex flex-col leading-tight min-w-0">
        <span className="font-serif font-bold text-[#3A3A3A] text-sm sm:text-base truncate">
          Prestige Tissues
        </span>
        <span className="text-[10px] sm:text-[11px] font-medium uppercase tracking-wider text-[#2D5A4A] truncate">
          by Laxmi Eco Ware
        </span>
      </span>
    </Link>
  );
};

export default Logo;
