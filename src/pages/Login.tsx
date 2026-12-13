import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Mail, Lock, User, MailOpen, AlertCircle } from "lucide-react";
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

  return (
    <div className="min-h-screen bg-[#FAF9F5] flex items-center justify-center px-4">
      <Card className="w-full max-w-md shadow-2xl border-[#E8DCC4]/50">
        <CardHeader className="text-center">
          <div className="flex items-center justify-center gap-2 mb-6">
            <div className="w-12 h-12 rounded-2xl bg-[#E8DCC4] flex items-center justify-center border border-[#D4C5A8]">
              <span className="text-[#3A3A3A] font-serif font-bold text-xl">P</span>
            </div>
            <div className="text-left">
              <h1 className="text-2xl font-serif font-bold text-[#3A3A3A]">Prestige Tissues</h1>
              <p className="text-xs text-[#6B7280] uppercase tracking-widest">by Laxmi Eco Ware</p>
            </div>
          </div>
          <CardTitle className="text-2xl font-serif font-bold text-[#3A3A3A]">
            {mode === "login" ? "Welcome Back" : "Create Account"}
          </CardTitle>
          <CardDescription className="text-[#6B7280]">
            {mode === "login" ? "Sign in to your account" : "Join the Prestige Tissues family"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label className="font-medium text-[#3A3A3A]">Email Address</Label>
              <div className="flex items-center">
                <Mail size={18} strokeWidth={2} className="text-[#6B7280] mr-2" />
                <Input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="pl-8 rounded-xl border-[#E8DCC4]/50 focus:border-[#2D5A4A]"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="font-medium text-[#3A3A3A]">Password</Label>
              <div className="flex items-center">
                <Lock size={18} strokeWidth={2} className="text-[#6B7280] mr-2" />
                <Input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="pl-8 rounded-xl border-[#E8DCC4]/50 focus:border-[#2D5A4A]"
                />
              </div>
            </div>
            <Button
              type="submit"
              className="w-full py-3 text-lg font-serif bg-[#3A3A3A] hover:bg-[#5A5A5A] text-white disabled:opacity-60"
              disabled={loading}
            >
              {loading ? "Processing..." : mode === "login" ? "Sign In" : "Create Account"}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex flex-col gap-3">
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
              className="text-[#2D5A4A] font-medium hover:underline"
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
