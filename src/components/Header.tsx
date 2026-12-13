import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ShoppingCart, User, Menu, Truck } from "lucide-react";
import { DELIVERY_CHARGE, FREE_DELIVERY_THRESHOLD } from "@/lib/delivery";
import { useCart } from "@/context/CartContext";
import { supabase } from "@/integrations/supabase/client";
import Logo from "./Logo";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

const Header = () => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const location = useLocation();
  const { itemCount } = useCart();

  useEffect(() => {
    const checkOwner = async (userId?: string) => {
      if (!userId) {
        setIsSignedIn(false);
        return;
      }
      setIsSignedIn(true);
    };

    supabase.auth.getSession().then(({ data }) => checkOwner(data.session?.user?.id));

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      checkOwner(session?.user?.id);
    });
    return () => subscription.unsubscribe();
  }, []);

  // Close the mobile menu whenever the page changes
  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  const navLinkClass = (path: string) =>
    `px-3 py-2 rounded-lg transition-colors ${
      location.pathname === path
        ? "text-[#3A3A3A] bg-[#E8DCC4]/30"
        : "hover:text-[#3A3A3A]"
    }`;

  return (
    <>
      {/* Delivery charge notice — visible on every page */}
      <div className="bg-[#2D5A4A] text-white">
        <p className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2 flex items-center justify-center gap-1.5 text-center text-[11px] sm:text-xs font-medium leading-snug">
          <Truck size={14} strokeWidth={2} className="shrink-0" />
          <span>
            Delivery ₹{DELIVERY_CHARGE} on orders below ₹{FREE_DELIVERY_THRESHOLD} ·{" "}
            <span className="font-bold text-[#E8DCC4]">FREE delivery on orders ₹{FREE_DELIVERY_THRESHOLD}+</span>
          </span>
        </p>
      </div>
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-[#E8DCC4]/50 pt-safe">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 sm:h-16 gap-2">
            <div className="flex items-center gap-2 sm:gap-4 min-w-0">
              <Logo />
              {/* Full navigation — PC only */}
              <nav className="hidden lg:flex items-center gap-6 xl:gap-8 text-sm font-medium text-[#6B7280]">
                <Link to="/" className={navLinkClass("/")}>
                  Home
                </Link>
                <Link to="/products" className={navLinkClass("/products")}>
                  Shop
                </Link>
              </nav>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
              {/* Cart — labelled button on PC/tablet, icon + badge on phone */}
              <Button
                asChild
                variant="outline"
                className="hidden sm:flex items-center gap-2 px-4 h-11"
              >
                <Link to="/cart" aria-label={`Cart, ${itemCount} items`}>
                  <ShoppingCart size={18} strokeWidth={2} />
                  <span>Cart ({itemCount})</span>
                </Link>
              </Button>
              <Button
                asChild
                variant="ghost"
                size="icon"
                className="relative sm:hidden h-11 w-11 text-[#3A3A3A] hover:bg-[#E8DCC4]/30"
              >
                <Link to="/cart" aria-label={`Cart, ${itemCount} items`}>
                  <ShoppingCart size={22} strokeWidth={2} />
                  {itemCount > 0 && (
                    <span className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#2D5A4A] text-white text-[10px] font-bold flex items-center justify-center">
                      {itemCount}
                    </span>
                  )}
                </Link>
              </Button>

              {/* Account — PC/tablet shortcut */}
              <Button
                asChild
                variant="ghost"
                size="icon"
                className="hidden sm:flex h-11 w-11 text-[#3A3A3A] hover:bg-[#E8DCC4]/30"
              >
                <Link
                  to={isSignedIn ? "/account" : "/login"}
                  aria-label={isSignedIn ? "My account" : "Sign in"}
                >
                  <User size={20} strokeWidth={2} />
                </Link>
              </Button>

              {/* Menu button — phone & tablet only (PC uses the nav above) */}
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden h-11 w-11 text-[#3A3A3A] hover:bg-[#E8DCC4]/30"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open menu"
              >
                <Menu size={22} strokeWidth={2} />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Side menu — slides in from the right on phone & tablet */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent side="right" className="w-[85vw] max-w-[340px] p-0 flex flex-col overflow-y-auto">
          <SheetHeader className="px-5 pt-5 pb-2 text-left">
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <Logo />
          </SheetHeader>
          <div className="px-5 pb-6 pt-2 space-y-6 flex-1">
            <nav className="space-y-1.5">
              <Link
                to="/"
                className="flex items-center px-4 py-3.5 min-h-[48px] rounded-xl text-[#3A3A3A] hover:bg-[#E8DCC4]/30 transition-colors"
              >
                Home
              </Link>
              <Link
                to="/products"
                className="flex items-center px-4 py-3.5 min-h-[48px] rounded-xl text-[#3A3A3A] hover:bg-[#E8DCC4]/30 transition-colors"
              >
                Shop All Products
              </Link>
              <Link
                to="/cart"
                className="flex items-center justify-between px-4 py-3.5 min-h-[48px] rounded-xl text-[#3A3A3A] hover:bg-[#E8DCC4]/30 transition-colors"
              >
                <span>Shopping Cart</span>
                <span className="font-medium">{itemCount} items</span>
              </Link>
              <Link
                to={isSignedIn ? "/account" : "/login"}
                className="flex items-center px-4 py-3.5 min-h-[48px] rounded-xl text-[#3A3A3A] hover:bg-[#E8DCC4]/30 transition-colors"
              >
                {isSignedIn ? "My Account" : "Sign In / Create Account"}
              </Link>
            </nav>
            <div className="pt-4 border-t border-[#E8DCC4]/30 pb-safe">
              <p className="text-xs text-[#6B7280] leading-relaxed">
                Prestige Tissues by Laxmi Eco Ware
                <br />
                Soft, premium, eco-friendly tissues for everyday comfort.
              </p>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
};

export default Header;
