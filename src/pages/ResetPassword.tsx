import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Lock, KeyRound } from "lucide-react";
import { toast } from "sonner";

const ResetPassword = () => {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    // When the user arrives from the reset email link, Supabase creates a
    // recovery session and fires PASSWORD_RECOVERY. Also accept an existing
    // session so a manual visit right after clicking the link still works.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || session) {
        setReady(true);
        setChecking(false);
      }
    });

    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        setReady(true);
      }
      setChecking(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      toast.success("Password updated! You can now sign in with your new password.");
      await supabase.auth.signOut();
      navigate("/login");
    } catch (err: any) {
      toast.error(err.message || "Could not update password. Please try the reset link again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F5] flex items-center justify-center px-4 py-8 sm:py-12">
      <Card className="w-full max-w-md shadow-2xl border-[#E8DCC4]/50">
        <CardHeader className="text-center px-4 sm:px-6">
          <div className="flex items-center justify-center mb-5 sm:mb-6">
            <img
              src="/prestige-logo.jpeg"
              alt="Prestige Tissues by Laxmi Eco Ware"
              className="h-14 sm:h-16 w-auto object-contain rounded-lg"
            />
          </div>
          <CardTitle className="text-xl sm:text-2xl font-serif font-bold text-[#3A3A3A]">
            Set New Password
          </CardTitle>
          <CardDescription className="text-[#6B7280]">
            Enter a new password for your account
          </CardDescription>
        </CardHeader>
        <CardContent className="px-4 sm:px-6 pb-6">
          {checking ? (
            <div className="py-8 flex justify-center">
              <div className="animate-pulse h-8 w-32 rounded bg-[#E8DCC4]/30" />
            </div>
          ) : !ready ? (
            <div className="text-center py-4">
              <div className="w-16 h-16 rounded-full bg-[#E8DCC4]/30 flex items-center justify-center mx-auto mb-4">
                <KeyRound size={32} strokeWidth={2} className="text-[#2D5A4A]" />
              </div>
              <p className="text-sm text-[#6B7280] mb-5 px-2">
                This reset link is invalid or has expired. Please request a new
                password reset from the sign-in page.
              </p>
              <Button
                onClick={() => navigate("/login")}
                className="w-full min-h-[48px] py-3 font-serif bg-[#3A3A3A] hover:bg-[#5A5A5A] text-white"
              >
                Back to Sign In
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="newPassword" className="font-medium text-[#3A3A3A]">New Password</Label>
                <div className="relative">
                  <Lock size={18} strokeWidth={2} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7280] pointer-events-none" />
                  <Input
                    id="newPassword"
                    type="password"
                    autoComplete="new-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                    className="pl-10 h-12 rounded-xl border-[#E8DCC4]/50 focus:border-[#2D5A4A]"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword" className="font-medium text-[#3A3A3A]">Confirm New Password</Label>
                <div className="relative">
                  <Lock size={18} strokeWidth={2} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7280] pointer-events-none" />
                  <Input
                    id="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    minLength={6}
                    className="pl-10 h-12 rounded-xl border-[#E8DCC4]/50 focus:border-[#2D5A4A]"
                  />
                </div>
              </div>
              <Button
                type="submit"
                className="w-full min-h-[48px] py-3 text-base sm:text-lg font-serif bg-[#3A3A3A] hover:bg-[#5A5A5A] text-white disabled:opacity-60"
                disabled={loading}
              >
                {loading ? "Updating..." : "Update Password"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ResetPassword;
