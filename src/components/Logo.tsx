import { Link } from "react-router-dom";

interface LogoProps {
  className?: string;
}

const Logo = ({ className }: LogoProps) => {
  return (
    <Link to="/" className={`flex items-center gap-3 cursor-pointer ${className || ""}`}>
      <img
        src="/prestige-logo.jpeg"
        alt="Prestige Tissues by Laxmi Eco Ware"
        className="h-12 w-auto object-contain rounded-lg"
      />
      <span className="hidden sm:flex flex-col leading-tight">
        <span className="font-serif font-bold text-[#3A3A3A] text-base">
          Prestige Tissues
        </span>
        <span className="text-[11px] font-medium uppercase tracking-wider text-[#2D5A4A]">
          by Laxmi Eco Ware
        </span>
      </span>
    </Link>
  );
};

export default Logo;
