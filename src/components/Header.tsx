import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ShoppingCart, User, Menu, X, LayoutDashboard } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { supabase } from "@/integrations/supabase/client";
import Logo from "./Logo";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerHeader } from "@/components/ui/drawer";

const Header = () => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const location = useLocation();
  const { itemCount } = useCart();

  useEffect(() => {
    const checkOwner = async (userId?: string) => {
      if (!userId) {
        setIsOwner(false);
        return;
      }
      const { data } = await supabase.from("profiles").select("role").eq("id", userId).single();
      setIsOwner(data?.role === "owner");
    };

    supabase.auth.getSession().then(({ data }) => checkOwner(data.session?.user?.id));

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      checkOwner(session?.user?.id);
    });
    return () => subscription.unsubscribe();
  }, []);

  return (
    <>
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-[#E8DCC4]/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Logo />
              <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#6B7280]">
                <Link
                  to="/"
                  className={`px-3 py-2 rounded-lg transition-colors ${
                    location.pathname === "/"
                      ? "text-[#3A3A3A] bg-[#E8DCC4]/30"
                      : "hover:text-[#3A3A3A]"
                  }`}
                >
                  Home
                </Link>
                <Link
                  to="/products"
                  className={`px-3 py-2 rounded-lg transition-colors ${
                    location.pathname === "/products"
                      ? "text-[#3A3A3A] bg-[#E8DCC4]/30"
                      : "hover:text-[#3A3A3A]"
                  }`}
                >
                  Shop
                </Link>
                {isOwner && (
                  <Link
                    to="/owner"
                    className={`px-3 py-2 rounded-lg transition-colors inline-flex items-center gap-1.5 ${
                      location.pathname === "/owner"
                        ? "text-white bg-[#2D5A4A]"
                        : "text-[#2D5A4A] hover:bg-[#E8DCC4]/30"
                    }`}
                  >
                    <LayoutDashboard size={16} strokeWidth={2} />
                    Owner Dashboard
                  </Link>
                )}
              </nav>
            </div>
            <div className="flex items-center gap-4">
              <Button
                asChild
                variant="outline"
                className="hidden sm:flex items-center gap-2 px-4"
              >
                <Link to="/cart">
                  <ShoppingCart size={18} strokeWidth={2} />
                  <span>Cart ({itemCount})</span>
                </Link>
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="text-[#3A3A3A] hover:bg-[#E8DCC4]/30"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open menu"
              >
                <Menu size={20} strokeWidth={2} />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <Drawer open={drawerOpen} onOpenChange={setDrawerOpen}>
        <DrawerContent className="sm:max-w-[320px]">
          <DrawerHeader className="pb-4">
            <div className="flex items-center justify-between">
              <Logo className="w-full max-w-xs" />
              <Button variant="ghost" size="icon" onClick={() => setDrawerOpen(false)}>
                <X size={20} strokeWidth={2} />
              </Button>
            </div>
          </DrawerHeader>
          <div className="p-6 space-y-6">
            <nav className="space-y-2">
              <Link
                to="/"
                className="block px-4 py-3 rounded-xl text-[#3A3A3A] hover:bg-[#E8DCC4]/30 transition-colors"
              >
                Home
              </Link>
              <Link
                to="/products"
                className="block px-4 py-3 rounded-xl text-[#3A3A3A] hover:bg-[#E8DCC4]/30 transition-colors"
              >
                Shop All Products
              </Link>
              <Link
                to="/cart"
                className="block px-4 py-3 rounded-xl text-[#3A3A3A] hover:bg-[#E8DCC4]/30 transition-colors flex items-center justify-between"
              >
                <span>Shopping Cart</span>
                <span className="font-medium">{itemCount} items</span>
              </Link>
              {isOwner && (
                <Link
                  to="/owner"
                  onClick={() => setDrawerOpen(false)}
                  className="flex px-4 py-3 rounded-xl bg-[#2D5A4A] text-white font-medium items-center gap-2 hover:bg-[#234739] transition-colors"
                >
                  <LayoutDashboard size={18} strokeWidth={2} />
                  Owner Dashboard
                </Link>
              )}
            </nav>
            <div className="pt-4 border-t border-[#E8DCC4]/30">
              <Link
                to="/login"
                className="block w-full px-4 py-3 rounded-xl text-center text-[#3A3A3A] border border-[#E8DCC4]/50 hover:bg-[#E8DCC4]/30 transition-colors"
              >
                Sign In / Create Account
              </Link>
            </div>
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
};

export default Header;
