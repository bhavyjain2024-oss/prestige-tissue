import { Link, useNavigate } from "react-router-dom";
import { useCart } from "@/context/CartContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Trash2, ChevronLeft, CreditCard, ShieldCheck, Truck } from "lucide-react";
import { toast } from "sonner";

const Cart = () => {
  const navigate = useNavigate();
  const { items, removeItem, updateQuantity, clearCart, total, itemCount } = useCart();

  if (itemCount === 0) {
    return (
      <div className="min-h-screen bg-[#FAF9F5] flex flex-col items-center justify-center py-20 text-center">
        <div className="w-24 h-24 rounded-full bg-[#E8DCC4]/30 flex items-center justify-center mb-6">
          <Trash2 size={48} strokeWidth={2} className="text-[#6B7280]" />
        </div>
        <h3 className="text-2xl font-serif font-bold text-[#3A3A3A] mb-2">Your cart is empty</h3>
        <p className="text-[#6B7280] mb-8">Looks like you haven't added any tissues yet.</p>
        <Button asChild className="px-8 py-3 text-lg font-serif bg-[#3A3A3A] hover:bg-[#5A5A5A] text-white">
          <Link to="/products">Start Shopping</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F5]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <Button
            variant="ghost"
            size="sm"
            className="text-[#6B7280] hover:text-[#3A3A3A] flex items-center gap-2"
            asChild
          >
            <Link to="/products" onClick={() => navigate("/products")}>
              <ChevronLeft size={16} strokeWidth={2} />
              Continue Shopping
            </Link>
          </Button>
          <h2 className="text-2xl font-serif font-bold text-[#3A3A3A]">Shopping Cart ({itemCount})</h2>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            {items.map((item) => (
              <Card key={item.id} className="border-[#E8DCC4]/50">
                <CardContent className="p-0">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 p-6">
                    <div className="md:col-span-3">
                      <div className="aspect-[4/5] overflow-hidden rounded-xl bg-[#F7F3EA]">
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="w-full object-cover object-top"
                          style={{ height: "62%" }}
                        />
                      </div>
                    </div>
                    <div className="md:col-span-6 flex flex-col justify-center">
                      <h3 className="font-serif font-semibold text-[#3A3A3A]">{item.name}</h3>
                      <p className="text-sm text-[#6B7280] mt-1">₹{item.price.toFixed(0)} each</p>
                    </div>
                    <div className="md:col-span-3 flex items-center justify-end">
                      <div className="flex items-center gap-3">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          disabled={item.quantity === 1}
                        >
                          −
                        </Button>
                        <span className="w-8 text-center font-medium text-[#3A3A3A]">
                          {item.quantity}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        >
                          +
                        </Button>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-[#EF4444] hover:bg-[#EF4444]/10 mt-2"
                        onClick={() => {
                          removeItem(item.id);
                          toast.success("Item removed from cart");
                        }}
                      >
                        <Trash2 size={16} strokeWidth={2} />
                        Remove
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="font-serif font-bold text-[#3A3A3A]">Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between text-sm">
                  <span className="text-[#6B7280]">Subtotal</span>
                  <span className="font-medium text-[#3A3A3A]">₹{total.toFixed(0)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[#6B7280]">Shipping</span>
                  <span className="font-medium text-[#3A3A3A]">
                    {total >= 499 ? "Free" : "₹49"}
                  </span>
                </div>
                <div className="h-px bg-[#E8DCC4]/30 my-2" />
                <div className="flex justify-between text-lg font-serif font-bold text-[#3A3A3A]">
                  <span>Total</span>
                  <span>₹{(total + (total >= 499 ? 0 : 49)).toFixed(0)}</span>
                </div>
              </CardContent>
              <CardFooter>
                <Button
                  className="w-full py-4 text-lg font-serif bg-[#3A3A3A] hover:bg-[#5A5A5A] text-white"
                  onClick={() => navigate("/checkout")}
                >
                  Proceed to Checkout
                </Button>
                <Button
                  variant="outline"
                  className="w-full py-3 mt-3 text-[#3A3A3A] hover:bg-[#E8DCC4]/30"
                  onClick={() => {
                    clearCart();
                    toast.success("Cart cleared");
                  }}
                >
                  Clear Cart
                </Button>
              </CardFooter>
            </Card>

            <div className="mt-8 space-y-3">
              {[
                { icon: <CreditCard size={20} strokeWidth={2} className="text-[#2D5A4A]" />, text: "Secure payment" },
                { icon: <ShieldCheck size={20} strokeWidth={2} className="text-[#2D5A4A]" />, text: "SSL encrypted" },
                { icon: <Truck size={20} strokeWidth={2} className="text-[#2D5A4A]" />, text: "Fast delivery" },
              ].map((item, idx) => (
                <div key={idx} className="flex items-center gap-3 p-3 rounded-xl bg-white border border-[#E8DCC4]/50">
                  {item.icon}
                  <span className="text-sm text-[#6B7280]">{item.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Cart;
