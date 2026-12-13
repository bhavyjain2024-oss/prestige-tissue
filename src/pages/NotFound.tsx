import { useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname,
    );
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAF9F5] px-4 py-16">
      <div className="text-center max-w-md">
        <h1 className="text-5xl sm:text-6xl font-serif font-bold text-[#3A3A3A] mb-4">404</h1>
        <p className="text-lg sm:text-xl text-[#6B7280] mb-8">Oops! Page not found</p>
        <Button asChild className="min-h-[48px] px-8 bg-[#3A3A3A] hover:bg-[#5A5A5A] text-white">
          <Link to="/">Return to Home</Link>
        </Button>
      </div>
    </div>
  );
};

export default NotFound;
