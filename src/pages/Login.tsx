import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Mail, Lock } from "lucide-react";
import { toast } from "sonner";

const Login = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"login" | "signup">("login");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Welcome back!");
        navigate("/");
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: new URL("/", window.location.origin).href,
          },
        });
        if (error) throw error;
        toast.success("Account created! Please check your email to confirm.");
        navigate("/");
      }
    } catch (err: any) {
      toast.error(err.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      toast.error("Please enter your email address above first, then tap Forgot Password");
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: new URL("/reset-password", window.location.origin).href,
      });
      if (error) throw error;
      toast.success("Password reset email sent! Check your inbox for bhavyjain2024@gmail.com");
    } catch (err: any) {
      toast.error(err.message || "Could not send reset email. Please try again.");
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
            {mode === "login" ? "Welcome Back" : "Create Account"}
          </CardTitle>
          <CardDescription className="text-[#6B7280]">
            {mode === "login" ? "Sign in to your account" : "Join the Prestige Tissues family"}
          </CardDescription>
        </CardHeader>
        <CardContent className="px-4 sm:px-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="font-medium text-[#3A3A3A]">Email Address</Label>
              <div className="relative">
                <Mail size={18} strokeWidth={2} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7280] pointer-events-none" />
                <Input
                  id="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="pl-10 h-12 rounded-xl border-[#E8DCC4]/50 focus:border-[#2D5A4A]"
                />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="password" className="font-medium text-[#3A3A3A]">Password</Label>
                {mode === "login" && (
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    disabled={loading}
                    className="text-sm text-[#2D5A4A] font-medium hover:underline inline-flex items-center min-h-[44px] px-1 disabled:opacity-60"
                  >
                    Forgot Password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock size={18} strokeWidth={2} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7280] pointer-events-none" />
                <Input
                  id="password"
                  type="password"
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="pl-10 h-12 rounded-xl border-[#E8DCC4]/50 focus:border-[#2D5A4A]"
                />
              </div>
            </div>
            <Button
              type="submit"
              className="w-full min-h-[48px] py-3 text-base sm:text-lg font-serif bg-[#3A3A3A] hover:bg-[#5A5A5A] text-white disabled:opacity-60"
              disabled={loading}
            >
              {loading ? "Processing..." : mode === "login" ? "Sign In" : "Create Account"}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex flex-col gap-3 px-4 sm:px-6 pb-safe">
          <p className="text-sm text-[#6B7280] text-center">
            {mode === "login"
              ? "Don't have an account? "
              : "Already have an account? "}
            <Link
              to={mode === "login" ? "/signup" : "/login"}
              onClick={(e) => {
                e.preventDefault();
                setMode(mode === "login" ? "signup" : "login");
              }}
              className="text-[#2D5A4A] font-medium hover:underline inline-flex items-center min-h-[44px] px-1"
            >
              {mode === "login" ? "Sign up" : "Sign in"}
            </Link>
          </p>
          <hr className="border-[#E8DCC4]/50" />
          <p className="text-xs text-[#6B7280] text-center">
            By creating an account, you agree to our Terms and Privacy Policy.
          </p>
        </CardFooter>
      </Card>
    </div>
  );
};

export default Login;
