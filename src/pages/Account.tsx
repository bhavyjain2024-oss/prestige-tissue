import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { User, Mail, Phone, Home, Clock, Package, Trash2, ChevronRight } from "lucide-react";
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
      <div className="min-h-screen bg-[#FAF9F5] flex flex-col items-center justify-center py-20 text-center">
        <div className="w-16 h-16 rounded-full bg-[#E8DCC4]/30 flex items-center justify-center mb-4">
          <User size={32} strokeWidth={2} className="text-[#6B7280]" />
        </div>
        <h3 className="text-xl font-serif font-semibold text-[#3A3A3A] mb-2">Please sign in</h3>
        <Button asChild>
          <Link to="/login" onClick={() => navigate("/login")}>
            Sign In
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F5]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-serif font-bold text-[#3A3A3A]">My Account</h2>
            <p className="text-[#6B7280]">Manage your profile and orders</p>
          </div>
          <Button variant="outline" onClick={handleSignOut} className="text-[#3A3A3A]">
            Sign Out
          </Button>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Profile Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            <Card>
              <CardContent className="p-6 text-center">
                <div className="w-20 h-20 rounded-full bg-[#E8DCC4]/30 flex items-center justify-center mx-auto mb-4">
                  <User size={40} strokeWidth={2} className="text-[#2D5A4A]" />
                </div>
                <h3 className="font-serif font-bold text-[#3A3A3A]">{profile?.first_name || ""} {profile?.last_name || ""}</h3>
                <p className="text-sm text-[#6B7280]">{user.email}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="font-serif font-bold text-[#3A3A3A]">Profile Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <form onSubmit={handleUpdateProfile} className="space-y-4">
                  <div className="space-y-2">
                    <Label className="text-xs font-medium text-[#6B7280] uppercase">First Name</Label>
                    <Input
                      placeholder="First name"
                      defaultValue={profile?.first_name || ""}
                      name="firstName"
                      className="rounded-xl border-[#E8DCC4]/50 text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs font-medium text-[#6B7280] uppercase">Last Name</Label>
                    <Input
                      placeholder="Last name"
                      defaultValue={profile?.last_name || ""}
                      name="lastName"
                      className="rounded-xl border-[#E8DCC4]/50 text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs font-medium text-[#6B7280] uppercase">Phone</Label>
                    <Input
                      placeholder="Phone"
                      defaultValue={profile?.phone || ""}
                      name="phone"
                      className="rounded-xl border-[#E8DCC4]/50 text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs font-medium text-[#6B7280] uppercase">Address</Label>
                    <Input
                      placeholder="Address"
                      defaultValue={profile?.address || ""}
                      name="address"
                      className="rounded-xl border-[#E8DCC4]/50 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-xs font-medium text-[#6B7280] uppercase">City</Label>
                      <Input
                        placeholder="City"
                        defaultValue={profile?.city || ""}
                        name="city"
                        className="rounded-xl border-[#E8DCC4]/50 text-sm"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs font-medium text-[#6B7280] uppercase">State</Label>
                      <Input
                        placeholder="State"
                        defaultValue={profile?.state || ""}
                        name="state"
                        className="rounded-xl border-[#E8DCC4]/50 text-sm"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs font-medium text-[#6B7280] uppercase">ZIP Code</Label>
                    <Input
                      placeholder="ZIP"
                      defaultValue={profile?.zip_code || ""}
                      name="zipCode"
                      className="rounded-xl border-[#E8DCC4]/50 text-sm"
                    />
                  </div>
                  <Button type="submit" className="w-full py-2 text-sm font-serif bg-[#3A3A3A] hover:bg-[#5A5A5A] text-white">
                    Save Changes
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Orders */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="font-serif font-bold text-[#3A3A3A]">Order History</CardTitle>
                <CardDescription className="text-[#6B7280]">Your past and current orders</CardDescription>
              </CardHeader>
              <CardContent>
                {orders.length === 0 ? (
                  <div className="py-12 text-center">
                    <div className="w-16 h-16 rounded-full bg-[#E8DCC4]/30 flex items-center justify-center mx-auto mb-4">
                      <Package size={32} strokeWidth={2} className="text-[#6B7280]" />
                    </div>
                    <h3 className="font-serif font-semibold text-[#3A3A3A] mb-2">No orders yet</h3>
                    <p className="text-[#6B7280]">Start shopping to see your orders here.</p>
                    <Button asChild variant="outline">
                      <Link to="/products">Start Shopping</Link>
                    </Button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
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
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                order.status === "confirmed"
                                  ? "bg-[#E8DCC4]/30 text-[#2D5A4A]"
                                  : "bg-[#F3F4F6] text-[#6B7280]"
                              }`}>
                                {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                              </span>
                            </td>
                            <td className="py-4 text-sm text-right">
                              <Button variant="ghost" size="sm" className="text-[#3A3A3A] hover:bg-[#E8DCC4]/30">
                                <ChevronRight size={16} strokeWidth={2} />
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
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
