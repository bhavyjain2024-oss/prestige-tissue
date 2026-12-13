import { Link, useNavigate } from "react-router-dom";
import { useCart } from "@/context/CartContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Trash2, ChevronLeft, CreditCard, ShieldCheck, Truck, Minus, Plus } from "lucide-react";
import ProductImage from "@/components/ProductImage";
import DeliveryNotice from "@/components/DeliveryNotice";
import { getDeliveryCharge } from "@/lib/delivery";
import { toast } from "sonner";

const Cart = () => {
  const navigate = useNavigate();
  const { items, removeItem, updateQuantity, clearCart, total, itemCount } = useCart();

  if (itemCount === 0) {
    return (
      <div className="min-h-screen bg-[#FAF9F5] flex flex-col items-center justify-center py-20 text-center px-4">
        <div className="w-24 h-24 rounded-full bg-[#E8DCC4]/30 flex items-center justify-center mb-6">
          <Trash2 size={48} strokeWidth={2} className="text-[#6B7280]" />
        </div>
        <h3 className="text-2xl font-serif font-bold text-[#3A3A3A] mb-2">Your cart is empty</h3>
        <p className="text-[#6B7280] mb-8">Looks like you haven't added any tissues yet.</p>
        <Button asChild className="min-h-[48px] px-8 py-3 text-lg font-serif bg-[#3A3A3A] hover:bg-[#5A5A5A] text-white">
          <Link to="/products">Start Shopping</Link>
        </Button>
      </div>
    );
  }

  const shipping = getDeliveryCharge(total);

  return (
    <div className="min-h-screen bg-[#FAF9F5]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-6 sm:mb-8">
          <Button
            variant="ghost"
            size="sm"
            className="text-[#6B7280] hover:text-[#3A3A3A] flex items-center gap-1 min-h-[44px] -ml-2 px-2"
            asChild
          >
            <Link to="/products">
              <ChevronLeft size={18} strokeWidth={2} />
              Continue Shopping
            </Link>
          </Button>
          <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#3A3A3A]">
            Shopping Cart ({itemCount})
          </h2>
        </div>

        <div className="grid lg:grid-cols-3 gap-6 lg:gap-8 items-start">
          <div className="lg:col-span-2 space-y-4 sm:space-y-6">
            {items.map((item) => (
              <Card key={item.id} className="border-[#E8DCC4]/50">
                <CardContent className="p-0">
                  {/* Phone: thumb + details stacked, controls in a row below.
                      Tablet/PC: classic 3-column row. */}
                  <div className="flex gap-3 sm:gap-4 p-4 sm:p-6">
                    <div className="w-20 sm:w-28 md:w-32 shrink-0">
                      <ProductImage
                        src={item.image_url}
                        alt={item.name}
                        className="w-full rounded-xl"
                      />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-serif font-semibold text-[#3A3A3A] leading-snug">
                            {item.name}
                          </h3>
                          <p className="text-sm text-[#6B7280] mt-1">
                            ₹{item.price.toFixed(0)} each
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-10 w-10 shrink-0 text-[#EF4444] hover:bg-[#EF4444]/10"
                          onClick={() => {
                            removeItem(item.id);
                            toast.success("Item removed from cart");
                          }}
                          aria-label={`Remove ${item.name} from cart`}
                        >
                          <Trash2 size={18} strokeWidth={2} />
                        </Button>
                      </div>
                      <div className="mt-auto pt-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 sm:gap-3">
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-11 w-11 rounded-xl"
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            disabled={item.quantity === 1}
                            aria-label="Decrease quantity"
                          >
                            <Minus size={16} strokeWidth={2} />
                          </Button>
                          <span className="w-8 text-center font-medium text-[#3A3A3A]" aria-live="polite">
                            {item.quantity}
                          </span>
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-11 w-11 rounded-xl"
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            aria-label="Increase quantity"
                          >
                            <Plus size={16} strokeWidth={2} />
                          </Button>
                        </div>
                        <span className="font-serif font-bold text-[#3A3A3A]">
                          ₹{(item.price * item.quantity).toFixed(0)}
                        </span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="lg:col-span-1 lg:sticky lg:top-24">
            <Card>
              <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-3">
                <CardTitle className="font-serif font-bold text-[#3A3A3A]">Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 px-4 sm:px-6">
                <div className="flex justify-between text-sm">
                  <span className="text-[#6B7280]">Subtotal</span>
                  <span className="font-medium text-[#3A3A3A]">₹{total.toFixed(0)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[#6B7280]">Delivery Charge</span>
                  <span className="font-medium text-[#3A3A3A]">
                    {shipping === 0 ? (
                      <span className="text-[#2D5A4A] font-semibold">FREE</span>
                    ) : (
                      `₹${shipping}`
                    )}
                  </span>
                </div>
                <DeliveryNotice subtotal={total} />
                <div className="h-px bg-[#E8DCC4]/30 my-2" />
                <div className="flex justify-between text-lg font-serif font-bold text-[#3A3A3A]">
                  <span>Total</span>
                  <span>₹{(total + shipping).toFixed(0)}</span>
                </div>
              </CardContent>
              <CardFooter className="flex-col p-4 sm:p-6 pt-4">
                <Button
                  className="w-full min-h-[52px] py-4 text-lg font-serif bg-[#3A3A3A] hover:bg-[#5A5A5A] text-white"
                  onClick={() => navigate("/checkout")}
                >
                  Proceed to Checkout
                </Button>
                <Button
                  variant="outline"
                  className="w-full min-h-[48px] py-3 mt-3 text-[#3A3A3A] hover:bg-[#E8DCC4]/30"
                  onClick={() => {
                    clearCart();
                    toast.success("Cart cleared");
                  }}
                >
                  Clear Cart
                </Button>
              </CardFooter>
            </Card>

            <div className="mt-6 sm:mt-8 grid grid-cols-3 lg:grid-cols-1 gap-2 sm:gap-3">
              {[
                { icon: <CreditCard size={20} strokeWidth={2} className="text-[#2D5A4A]" />, text: "Secure payment" },
                { icon: <ShieldCheck size={20} strokeWidth={2} className="text-[#2D5A4A]" />, text: "SSL encrypted" },
                { icon: <Truck size={20} strokeWidth={2} className="text-[#2D5A4A]" />, text: "Fast delivery" },
              ].map((item, idx) => (
                <div
                  key={idx}
                  className="flex flex-col lg:flex-row items-center gap-1.5 lg:gap-3 p-3 rounded-xl bg-white border border-[#E8DCC4]/50 text-center lg:text-left"
                >
                  {item.icon}
                  <span className="text-xs sm:text-sm text-[#6B7280]">{item.text}</span>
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
