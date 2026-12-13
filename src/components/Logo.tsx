import { Link } from "react-router-dom";

interface LogoProps {
  className?: string;
}

const Logo = ({ className }: LogoProps) => {
  return (
    <Link to="/" className={`flex items-center gap-2 cursor-pointer ${className || ""}`}>
      <div className="w-10 h-10 rounded-2xl bg-[#E8DCC4] flex items-center justify-center border border-[#D4C5A8] shadow-sm">
        <span className="text-[#3A3A3A] font-serif font-bold text-xl tracking-tight">P</span>
      </div>
      <span className="text-2xl font-serif font-bold text-[#3A3A3A] tracking-wider">
        Prestige Tissues
      </span>
      <span className="text-xs font-medium text-[#6B7280] uppercase tracking-widest mt-0.5">
        by Laxmi Eco Ware
      </span>
    </Link>
  );
};

export default Logo;
