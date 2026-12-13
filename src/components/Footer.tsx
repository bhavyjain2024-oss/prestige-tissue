import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Phone, MapPin, LayoutDashboard } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

/**
 * Site footer shown at the very end of every page.
 * The Owner Dashboard link lives here — at the end of the page —
 * and is only visible to the signed-in owner account.
 */
export default function Footer() {
  const [isOwner, setIsOwner] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const OWNER_EMAIL = "bhavyjain2024@gmail.com";
    const checkOwner = async (userId?: string, email?: string) => {
      if (!userId) {
        setIsOwner(false);
        return;
      }
      if (email?.toLowerCase() === OWNER_EMAIL) {
        setIsOwner(true);
        return;
      }
      const { data } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", userId)
        .single();
      setIsOwner(data?.role === "owner");
    };

    supabase.auth.getSession().then(({ data }) =>
      checkOwner(data.session?.user?.id, data.session?.user?.email)
    );

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      checkOwner(session?.user?.id, session?.user?.email);
    });
    return () => subscription.unsubscribe();
  }, []);

  return (
    <footer className="bg-[#2D5A4A] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 text-center">
        <p className="font-serif font-bold text-xl sm:text-2xl mb-1">Prestige Tissues</p>
        <p className="text-xs sm:text-sm uppercase tracking-widest text-[#E8DCC4] mb-4">
          by Laxmi Eco Ware
        </p>
        <p className="text-sm text-white/70 max-w-xl mx-auto px-2">
          Soft, premium disposable tissues crafted for your everyday comfort.
          Eco-friendly, gentle, and beautifully designed.
        </p>
        <div className="mt-8 flex flex-col items-center gap-3 text-sm">
          <a
            href="tel:+919448981880"
            className="inline-flex items-center gap-2 min-h-[44px] px-3 font-medium text-white hover:text-[#E8DCC4] transition-colors"
          >
            <Phone size={16} strokeWidth={2} />
            +91 9448981880
          </a>
          <p className="inline-flex items-start gap-2 text-white/80 max-w-md px-2">
            <MapPin size={16} strokeWidth={2} className="mt-0.5 shrink-0" />
            <span>
              Laxmi Eco Ware, 1, Hubballi - Dharwad Rd, Durgad Bail,
              New Hubli, Hubballi, Karnataka 580020
            </span>
          </p>
        </div>

        {/* Owner Dashboard — directly below the address, at the lower end of the page (owner accounts only) */}
        {isOwner && location.pathname !== "/owner" && (
          <div className="mt-5">
            <Link
              to="/owner"
              className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-full bg-white/10 border border-white/25 text-sm font-medium text-white hover:bg-white/20 transition-colors"
            >
              <LayoutDashboard size={16} strokeWidth={2} />
              Owner Dashboard
            </Link>
          </div>
        )}

        <p className="text-xs text-white/50 mt-5 pb-safe">
          © {new Date().getFullYear()} Prestige Tissues by Laxmi Eco Ware. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
