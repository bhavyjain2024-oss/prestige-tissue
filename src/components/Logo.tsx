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
    </Link>
  );
};

export default Logo;
