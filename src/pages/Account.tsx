import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { User, Package, ChevronRight, LayoutDashboard } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Order = {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  total: number;
  status: string;
  created_at: string;
};

const Account = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadAccount = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) {
          navigate("/login");
          return;
        }
        setUser(session.user);

        const { data: profileData } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", session.user.id)
          .single();
        setProfile(profileData);

        const { data: ordersData } = await supabase
          .from("orders")
          .select("*")
          .eq("user_id", session.user.id)
          .order("created_at", { ascending: false });
        setOrders(ordersData || []);
      } catch (err) {
        console.error("Error loading account:", err);
      } finally {
        setLoading(false);
      }
    };

    loadAccount();
  }, [navigate]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/login");
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          first_name: (e.target as any).elements.namedItem("firstName")?.value || profile.first_name,
          last_name: (e.target as any).elements.namedItem("lastName")?.value || profile.last_name,
          phone: (e.target as any).elements.namedItem("phone")?.value || profile.phone,
          address: (e.target as any).elements.namedItem("address")?.value || profile.address,
          city: (e.target as any).elements.namedItem("city")?.value || profile.city,
          state: (e.target as any).elements.namedItem("state")?.value || profile.state,
          zip_code: (e.target as any).elements.namedItem("zipCode")?.value || profile.zip_code,
        })
        .eq("id", profile.id);

      if (error) throw error;
      toast.success("Profile updated successfully");
    } catch (err: any) {
      toast.error(err.message || "Failed to update profile");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF9F5] flex items-center justify-center">
        <div className="animate-pulse h-8 w-32 rounded bg-[#E8DCC4]/30" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#FAF9F5] flex flex-col items-center justify-center py-20 text-center px-4">
        <div className="w-16 h-16 rounded-full bg-[#E8DCC4]/30 flex items-center justify-center mb-4">
          <User size={32} strokeWidth={2} className="text-[#6B7280]" />
        </div>
        <h3 className="text-xl font-serif font-semibold text-[#3A3A3A] mb-4">Please sign in</h3>
        <Button asChild className="min-h-[48px] px-6">
          <Link to="/login">Sign In</Link>
        </Button>
      </div>
    );
  }

  const inputClass = "h-11 rounded-xl border-[#E8DCC4]/50 text-sm";
  const isOwner =
    user?.email?.toLowerCase() === "bhavyjain2024@gmail.com" ||
    profile?.role === "owner";

  return (
    <div className="min-h-screen bg-[#FAF9F5]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6 sm:mb-8">
          <div className="min-w-0">
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#3A3A3A]">My Account</h2>
            <p className="text-sm sm:text-base text-[#6B7280]">Manage your profile and orders</p>
          </div>
          <Button
            variant="outline"
            onClick={handleSignOut}
            className="text-[#3A3A3A] min-h-[44px] px-4 shrink-0"
          >
            Sign Out
          </Button>
        </div>

        <div className="grid lg:grid-cols-3 gap-6 lg:gap-8 items-start">
          {/* Profile Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            <Card>
              <CardContent className="p-5 sm:p-6 text-center">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#E8DCC4]/30 flex items-center justify-center mx-auto mb-4">
                  <User size={36} strokeWidth={2} className="text-[#2D5A4A]" />
                </div>
                <h3 className="font-serif font-bold text-[#3A3A3A] break-words">
                  {profile?.first_name || ""} {profile?.last_name || ""}
                </h3>
                <p className="text-sm text-[#6B7280] break-all">{user.email}</p>
                {isOwner && (
                  <Button
                    asChild
                    className="mt-4 w-full min-h-[48px] bg-[#2D5A4A] hover:bg-[#234a3d] text-white font-serif"
                  >
                    <Link to="/owner">
                      <LayoutDashboard size={18} strokeWidth={2} className="mr-2" />
                      Owner Dashboard
                    </Link>
                  </Button>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-3">
                <CardTitle className="font-serif font-bold text-[#3A3A3A]">Profile Information</CardTitle>
              </CardHeader>
              <CardContent className="px-4 sm:px-6 pb-4 sm:pb-6">
                <form onSubmit={handleUpdateProfile} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="firstName" className="text-xs font-medium text-[#6B7280] uppercase">First Name</Label>
                      <Input
                        id="firstName"
                        placeholder="First name"
                        defaultValue={profile?.first_name || ""}
                        name="firstName"
                        autoComplete="given-name"
                        className={inputClass}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="lastName" className="text-xs font-medium text-[#6B7280] uppercase">Last Name</Label>
                      <Input
                        id="lastName"
                        placeholder="Last name"
                        defaultValue={profile?.last_name || ""}
                        name="lastName"
                        autoComplete="family-name"
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone" className="text-xs font-medium text-[#6B7280] uppercase">Phone</Label>
                    <Input
                      id="phone"
                      type="tel"
                      inputMode="tel"
                      placeholder="Phone"
                      defaultValue={profile?.phone || ""}
                      name="phone"
                      autoComplete="tel"
                      className={inputClass}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="address" className="text-xs font-medium text-[#6B7280] uppercase">Address</Label>
                    <Input
                      id="address"
                      placeholder="Address"
                      defaultValue={profile?.address || ""}
                      name="address"
                      autoComplete="street-address"
                      className={inputClass}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="city" className="text-xs font-medium text-[#6B7280] uppercase">City</Label>
                      <Input
                        id="city"
                        placeholder="City"
                        defaultValue={profile?.city || ""}
                        name="city"
                        autoComplete="address-level2"
                        className={inputClass}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="state" className="text-xs font-medium text-[#6B7280] uppercase">State</Label>
                      <Input
                        id="state"
                        placeholder="State"
                        defaultValue={profile?.state || ""}
                        name="state"
                        autoComplete="address-level1"
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="zipCode" className="text-xs font-medium text-[#6B7280] uppercase">PIN Code</Label>
                    <Input
                      id="zipCode"
                      inputMode="numeric"
                      placeholder="ZIP"
                      defaultValue={profile?.zip_code || ""}
                      name="zipCode"
                      autoComplete="postal-code"
                      className={inputClass}
                    />
                  </div>
                  <Button type="submit" className="w-full min-h-[48px] py-2 text-sm font-serif bg-[#3A3A3A] hover:bg-[#5A5A5A] text-white">
                    Save Changes
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Orders */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-3">
                <CardTitle className="font-serif font-bold text-[#3A3A3A]">Order History</CardTitle>
                <CardDescription className="text-[#6B7280]">Your past and current orders</CardDescription>
              </CardHeader>
              <CardContent className="px-4 sm:px-6 pb-4 sm:pb-6">
                {orders.length === 0 ? (
                  <div className="py-12 text-center px-4">
                    <div className="w-16 h-16 rounded-full bg-[#E8DCC4]/30 flex items-center justify-center mx-auto mb-4">
                      <Package size={32} strokeWidth={2} className="text-[#6B7280]" />
                    </div>
                    <h3 className="font-serif font-semibold text-[#3A3A3A] mb-2">No orders yet</h3>
                    <p className="text-[#6B7280] mb-4">Start shopping to see your orders here.</p>
                    <Button asChild variant="outline" className="min-h-[44px] px-5">
                      <Link to="/products">Start Shopping</Link>
                    </Button>
                  </div>
                ) : (
                  <>
                    {/* Order cards — phone */}
                    <div className="md:hidden space-y-3">
                      {orders.map((order) => (
                        <div
                          key={order.id}
                          className="flex items-center justify-between gap-3 border border-[#E8DCC4]/50 rounded-2xl px-4 py-3.5 bg-white"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#3A3A3A]">
                              #{order.id.slice(0, 8).toUpperCase()}
                            </p>
                            <p className="text-xs text-[#6B7280]">
                              {new Date(order.created_at).toLocaleDateString("en-IN", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })}
                            </p>
                            <span
                              className={`inline-block mt-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium capitalize ${
                                order.status === "confirmed"
                                  ? "bg-[#E8DCC4]/30 text-[#2D5A4A]"
                                  : "bg-[#F3F4F6] text-[#6B7280]"
                              }`}
                            >
                              {order.status}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="text-sm font-bold text-[#3A3A3A]">
                              ₹{order.total.toFixed(0)}
                            </span>
                            <ChevronRight size={18} strokeWidth={2} className="text-[#6B7280]" />
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Order table — tablet & PC */}
                    <div className="hidden md:block overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-[#E8DCC4]/30">
                            <th className="py-4 text-xs font-medium text-[#6B7280] uppercase tracking-wider">Order #</th>
                            <th className="py-4 text-xs font-medium text-[#6B7280] uppercase tracking-wider">Date</th>
                            <th className="py-4 text-xs font-medium text-[#6B7280] uppercase tracking-wider">Total</th>
                            <th className="py-4 text-xs font-medium text-[#6B7280] uppercase tracking-wider">Status</th>
                            <th className="py-4 text-xs font-medium text-[#6B7280] uppercase tracking-wider text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {orders.map((order) => (
                            <tr key={order.id} className="border-b border-[#E8DCC4]/30 hover:bg-[#FAF9F5] transition-colors">
                              <td className="py-4 text-sm text-[#3A3A3A]">
                                #{order.id.slice(0, 8).toUpperCase()}
                              </td>
                              <td className="py-4 text-sm text-[#6B7280]">
                                {new Date(order.created_at).toLocaleDateString()}
                              </td>
                              <td className="py-4 text-sm font-medium text-[#3A3A3A]">
                                ₹{order.total.toFixed(0)}
                              </td>
                              <td className="py-4 text-sm">
                                <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${
                                  order.status === "confirmed"
                                    ? "bg-[#E8DCC4]/30 text-[#2D5A4A]"
                                    : "bg-[#F3F4F6] text-[#6B7280]"
                                }`}>
                                  {order.status}
                                </span>
                              </td>
                              <td className="py-4 text-sm text-right">
                                <Button variant="ghost" size="icon" className="h-10 w-10 text-[#3A3A3A] hover:bg-[#E8DCC4]/30" aria-label="View order">
                                  <ChevronRight size={16} strokeWidth={2} />
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Account;
