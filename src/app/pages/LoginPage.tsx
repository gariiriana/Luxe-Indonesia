import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import logo from "figma:asset/ae9eab705407af4cfde9de69b6a193e9e9945690.png";
import { toast } from "sonner";
import { LogIn, Eye, EyeOff, Mail, Lock, ArrowLeft, Send, CheckCircle2, KeyRound } from "lucide-react";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "../lib/firebase";

const BG_IMAGES = [
  "https://images.unsplash.com/photo-1594805938422-b330ad42a7bb?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxCYWxpJTIwdHJvcGljYWwlMjBiZWFjaCUyMGx1eHVyeSUyMHJlc29ydHxlbnwxfHx8fDE3NzIwMzU1NTJ8MA&ixlib=rb-4.1.0&q=80&w=1080",
  "https://images.unsplash.com/photo-1559628233-e9287b161a30?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxNb3VudCUyMEJyb21vJTIwc3VucmlzZSUyMHZvbGNhbm8lMjBKYXZhfGVufDF8fHx8MTc3MjAzNTU1M3ww&ixlib=rb-4.1.0&q=80&w=1080",
  "https://images.unsplash.com/photo-1696855179868-9c40f02b4706?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxSYWphJTIwQW1wYXQlMjBkaXZpbmclMjB1bmRlcndhdGVyJTIwY29yYWx8ZW58MXx8fHwxNzcyMDM1NTUyfDA&ixlib=rb-4.1.0&q=80&w=1080",
  "https://images.unsplash.com/photo-1694271486260-1a1859d4c745?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxLb21vZG8lMjBpc2xhbmQlMjBhZHZlbnR1cmUlMjBoa2ltaW5n8ZW58MXx8fHwxNzcyMDM1NTUzfDA&ixlib=rb-4.1.0&q=80&w=1080",
  "https://images.unsplash.com/photo-1607672390383-aa666b4761ea?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjYW1waW5nJTIwbW91bnRhaW4lMjB0ZW50JTIwbmF0dXJlfGVufDF8fHx8MTc3MjAzNTU1M3ww&ixlib=rb-4.1.0&q=80&w=1080",
  "https://images.unsplash.com/photo-1746211516723-c4cd447ec665?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzbm9ya2VsaW5nJTIwdHJvcGljYWwlMjBvY2VhbiUyMGJsdWUlMjB3YXRlcnxlbnwxfHx8fDE3NzIwMzU1NTN8MA&ixlib=rb-4.1.0&q=80&w=1080",
];

// ─── View states ──────────────────────────────────────────────────────────────
type View = "login" | "forgot" | "forgot-sent";

export function LoginPage() {
  const { login, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const { t } = useLanguage();

  const [view, setView] = useState<View>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [bgIndex, setBgIndex] = useState(0);

  // Forgot password
  const [resetEmail, setResetEmail] = useState("");
  const [resetLoading, setResetLoading] = useState(false);

  // Cycle background images
  useEffect(() => {
    const interval = setInterval(() => {
      setBgIndex((prev) => (prev + 1) % BG_IMAGES.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error(t("login.completeFields"));
      return;
    }
    setLoading(true);
    try {
      const profile = await login(email, password);
      toast.success(t("login.loginSuccess"));
      const role = profile?.role;
      if (role === "admin") navigate("/admin");
      else if (role === "vendor") navigate("/vendor");
      else navigate("/");
    } catch (error: any) {
      if (error.code === "auth/invalid-credential") {
        toast.error(t("login.wrongCredentials"));
      } else if (error.code === "auth/user-not-found") {
        toast.error(t("login.accountNotFound"));
      } else {
        toast.error(t("login.loginFailed") + (error.message || "Unknown error"));
      }
    }
    setLoading(false);
  };

  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    try {
      const profile = await loginWithGoogle();
      toast.success("Berhasil masuk dengan Google!");
      const role = profile?.role;
      if (role === "admin") navigate("/admin");
      else if (role === "vendor") navigate("/vendor");
      else navigate("/");
    } catch (error: any) {
      if (error.code === "auth/popup-closed-by-user") {
        // user menutup popup, tidak perlu error
      } else {
        toast.error("Login Google gagal. Coba lagi.");
      }
    }
    setGoogleLoading(false);
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim()) {
      toast.error("Masukkan alamat email kamu.");
      return;
    }
    setResetLoading(true);
    try {
      await sendPasswordResetEmail(auth, resetEmail.trim());
      setView("forgot-sent");
    } catch (error: any) {
      toast.error(t("login.forgotError"));
    }
    setResetLoading(false);
  };

  const switchToForgot = () => {
    // Pre-fill reset email if login email already typed
    setResetEmail(email);
    setView("forgot");
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center px-4">
      {/* Animated Background */}
      {BG_IMAGES.map((img, i) => (
        <div
          key={i}
          className="absolute inset-0 transition-opacity duration-[2000ms] ease-in-out"
          style={{
            opacity: bgIndex === i ? 1 : 0,
            backgroundImage: `url(${img})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
      ))}
      {/* Dark overlay */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" />

      {/* Back to home button */}
      <Link
        to="/"
        className="absolute top-6 left-6 z-20 flex items-center gap-2 text-white/90 hover:text-white bg-white/10 hover:bg-white/20 backdrop-blur-md px-4 py-2 rounded-full transition"
      >
        <ArrowLeft className="w-4 h-4" /> {t("login.backToHome")}
      </Link>

      {/* Card */}
      <div className="relative z-10 bg-white/20 backdrop-blur-xl rounded-3xl shadow-2xl max-w-md w-full p-8 border border-white/30">

        {/* ── Logo & heading ── */}
        <div className="text-center mb-8">
          <img src={logo} alt="Indonesia Luxe" className="h-20 mx-auto mb-4" />
          {view === "login" && (
            <>
              <h1 className="text-2xl text-white mb-1">{t("login.welcomeBack")}</h1>
              <p className="text-white/70 text-sm">{t("login.loginSubtitle")}</p>
            </>
          )}
          {(view === "forgot" || view === "forgot-sent") && (
            <>
              <h1 className="text-2xl text-white mb-1">{t("login.forgotTitle")}</h1>
              <p className="text-white/70 text-sm">{t("login.forgotSubtitle")}</p>
            </>
          )}
        </div>

        {/* ══════════════ VIEW: LOGIN ══════════════ */}
        {view === "login" && (
          <>
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="text-sm text-white/80 block mb-1">{t("login.email")}</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/50" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="email@example.com"
                    className="w-full bg-white/15 border border-white/30 rounded-xl pl-10 pr-4 py-3 outline-none focus:ring-2 focus:ring-amber-400 text-white placeholder-white/40"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-sm text-white/80">{t("login.password")}</label>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/50" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t("login.passwordPlaceholder")}
                    className="w-full bg-white/15 border border-white/30 rounded-xl pl-10 pr-12 py-3 outline-none focus:ring-2 focus:ring-amber-400 text-white placeholder-white/40"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white/80"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                {/* Lupa Password */}
                <div className="flex justify-end mt-1.5">
                  <button
                    type="button"
                    onClick={switchToForgot}
                    className="text-xs text-amber-300 hover:text-amber-200 transition"
                  >
                    {t("login.forgotPassword")}
                  </button>
                </div>
              </div>

              {/* ── Divider ── */}
              <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-white/25" />
                <span className="text-white/50 text-xs">atau masuk dengan Google</span>
                <div className="flex-1 h-px bg-white/25" />
              </div>

              {/* ── Google Sign-In Button ── */}
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={googleLoading}
                className="w-full flex items-center justify-center gap-3 bg-white hover:bg-gray-50 active:bg-gray-100 disabled:opacity-70 text-gray-700 py-3 rounded-xl border border-white/60 shadow-sm transition group"
              >
                {googleLoading ? (
                  <div className="w-5 h-5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                  </svg>
                )}
                <span className="text-sm">
                  {googleLoading ? "Menghubungkan..." : "Masuk dengan Google"}
                </span>
              </button>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-amber-500 hover:bg-amber-600 disabled:bg-gray-300 text-white py-3 rounded-xl flex items-center justify-center gap-2 transition border border-amber-400"
              >
                {loading ? (
                  <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
                ) : (
                  <><LogIn className="w-5 h-5" /> {t("login.loginBtn")}</>
                )}
              </button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-white/70 text-sm">
                {t("login.noAccount")}{" "}
                <Link to="/register" className="text-amber-400 hover:text-amber-300">
                  {t("login.registerNow")}
                </Link>
              </p>
            </div>
          </>
        )}

        {/* ══════════════ VIEW: FORGOT PASSWORD ══════════════ */}
        {view === "forgot" && (
          <>
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div>
                <label className="text-sm text-white/80 block mb-1">{t("login.email")}</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/50" />
                  <input
                    type="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="email@example.com"
                    autoFocus
                    className="w-full bg-white/15 border border-white/30 rounded-xl pl-10 pr-4 py-3 outline-none focus:ring-2 focus:ring-amber-400 text-white placeholder-white/40"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={resetLoading}
                className="w-full bg-amber-500 hover:bg-amber-600 disabled:bg-amber-300 text-white py-3 rounded-xl flex items-center justify-center gap-2 transition border border-amber-400"
              >
                {resetLoading ? (
                  <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
                ) : (
                  <><Send className="w-4 h-4" /> {t("login.forgotSendBtn")}</>
                )}
              </button>
            </form>

            <div className="mt-5 text-center">
              <button
                onClick={() => setView("login")}
                className="text-sm text-white/70 hover:text-white flex items-center gap-1.5 mx-auto transition"
              >
                <ArrowLeft className="w-4 h-4" /> {t("login.backToLogin")}
              </button>
            </div>
          </>
        )}

        {/* ══════════════ VIEW: EMAIL SENT ══════════════ */}
        {view === "forgot-sent" && (
          <div className="text-center space-y-5">
            {/* Success icon */}
            <div className="flex justify-center">
              <div className="w-20 h-20 rounded-full bg-green-400/20 border-2 border-green-400/50 flex items-center justify-center">
                <CheckCircle2 className="w-10 h-10 text-green-300" />
              </div>
            </div>

            {/* Message */}
            <div className="bg-white/10 border border-white/20 rounded-2xl px-5 py-4">
              <p className="text-white text-sm leading-relaxed">{t("login.forgotSent")}</p>
              <p className="text-amber-300 text-sm mt-2 break-all">{resetEmail}</p>
            </div>

            {/* Hint */}
            <div className="flex items-start gap-2 text-left bg-amber-500/10 border border-amber-400/30 rounded-xl px-4 py-3">
              <KeyRound className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
              <p className="text-white/70 text-xs leading-relaxed">
                Link reset hanya berlaku <span className="text-amber-300">1 jam</span>. Jika tidak masuk di inbox, cek folder <span className="text-amber-300">Spam/Junk</span>.
              </p>
            </div>

            {/* Back to login */}
            <button
              onClick={() => { setView("login"); setResetEmail(""); }}
              className="w-full bg-white/15 hover:bg-white/25 border border-white/30 text-white py-3 rounded-xl flex items-center justify-center gap-2 transition"
            >
              <ArrowLeft className="w-4 h-4" /> {t("login.backToLogin")}
            </button>

            {/* Resend */}
            <button
              onClick={() => setView("forgot")}
              className="text-xs text-white/50 hover:text-white/80 transition"
            >
              Tidak menerima email? Kirim ulang
            </button>
          </div>
        )}
      </div>
    </div>
  );
}