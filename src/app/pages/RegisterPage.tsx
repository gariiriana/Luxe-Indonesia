import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useAuth, UserRole } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import logo from "figma:asset/ae9eab705407af4cfde9de69b6a193e9e9945690.png";
import { toast } from "sonner";
import { UserPlus, Eye, EyeOff, Mail, Lock, User, Phone, ArrowLeft } from "lucide-react";

const BG_IMAGES = [
  "https://images.unsplash.com/photo-1594805938422-b330ad42a7bb?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxCYWxpJTIwdHJvcGljYWwlMjBiZWFjaCUyMGx1eHVyeSUyMHJlc29ydHxlbnwxfHx8fDE3NzIwMzU1NTJ8MA&ixlib=rb-4.1.0&q=80&w=1080",
  "https://images.unsplash.com/photo-1559628233-e9287b161a30?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxNb3VudCUyMEJyb21vJTIwc3VucmlzZSUyMHZvbGNhbm8lMjBKYXZhfGVufDF8fHx8MTc3MjAzNTU1M3ww&ixlib=rb-4.1.0&q=80&w=1080",
  "https://images.unsplash.com/photo-1696855179868-9c40f02b4706?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxSYWphJTIwQW1wYXQlMjBkaXZpbmclMjB1bmRlcndhdGVyJTIwY29yYWx8ZW58MXx8fHwxNzcyMDM1NTUyfDA&ixlib=rb-4.1.0&q=80&w=1080",
  "https://images.unsplash.com/photo-1607672390383-aa666b4761ea?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjYW1waW5nJTIwbW91bnRhaW4lMjB0ZW50JTIwbmF0dXJlfGVufDF8fHx8MTc3MjAzNTU1M3ww&ixlib=rb-4.1.0&q=80&w=1080",
  "https://images.unsplash.com/photo-1746211516723-c4cd447ec665?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzbm9ya2VsaW5nJTIwdHJvcGljYWwlMjBvY2VhbiUyMGJsdWUlMjB3YXRlcnxlbnwxfHx8fDE3NzIwMzU1NTN8MA&ixlib=rb-4.1.0&q=80&w=1080",
];

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [role, setRole] = useState<UserRole>("user");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [bgIndex, setBgIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setBgIndex((prev) => (prev + 1) % BG_IMAGES.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName || !email || !password) {
      toast.error(t("register.completeFields"));
      return;
    }
    if (password !== confirmPassword) {
      toast.error(t("register.passwordMismatch"));
      return;
    }
    if (password.length < 6) {
      toast.error(t("register.passwordMin"));
      return;
    }

    setLoading(true);
    try {
      await register(email, password, role, displayName, { phone });
      toast.success(
        role === "vendor"
          ? t("register.vendorRegisterSuccess")
          : t("register.registerSuccess")
      );
      // Vendor → dedicated pending page (bebas dari race condition VendorDashboard)
      navigate(role === "vendor" ? "/vendor-pending" : "/");
    } catch (error: any) {
      if (error.code === "auth/email-already-in-use") {
        toast.error(t("register.emailExists"));
      } else {
        toast.error(t("register.registerFailed") + (error.message || "Unknown error"));
      }
    }
    setLoading(false);
  };

  return (
    <>
      {/* Fixed background */}
      {BG_IMAGES.map((img, i) => (
        <div
          key={i}
          className="fixed inset-0 transition-opacity duration-[2000ms] ease-in-out -z-10"
          style={{
            opacity: bgIndex === i ? 1 : 0,
            backgroundImage: `url(${img})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
      ))}
      <div className="fixed inset-0 bg-black/55 backdrop-blur-[2px] -z-10" />

      {/* Scrollable page */}
      <div className="min-h-screen flex flex-col items-center justify-start px-4 py-12">
        <Link
          to="/"
          className="self-start mb-6 flex items-center gap-2 text-white/90 hover:text-white bg-white/10 hover:bg-white/20 backdrop-blur-md px-4 py-2 rounded-full transition"
        >
          <ArrowLeft className="w-4 h-4" /> {t("register.backToHome")}
        </Link>

        <div className="bg-white/20 backdrop-blur-xl rounded-3xl shadow-2xl w-full max-w-md p-8 border border-white/30 mb-12">
          <div className="text-center mb-6">
            <img src={logo} alt="Indonesia Luxe" className="h-16 mx-auto mb-3" />
            <h1 className="text-2xl text-white mb-1">{t("register.createAccount")}</h1>
            <p className="text-white/70 text-sm">{t("register.registerSubtitle")}</p>
          </div>

          {/* Role Toggle */}
          <div className="flex bg-white/10 border border-white/20 rounded-xl p-1 mb-6">
            <button
              type="button"
              onClick={() => setRole("user")}
              className={`flex-1 py-2 rounded-lg text-sm transition ${
                role === "user" ? "bg-amber-500 text-white shadow" : "text-white/70 hover:text-white"
              }`}
            >
              {t("register.traveler")}
            </button>
            <button
              type="button"
              onClick={() => setRole("vendor")}
              className={`flex-1 py-2 rounded-lg text-sm transition ${
                role === "vendor" ? "bg-amber-500 text-white shadow" : "text-white/70 hover:text-white"
              }`}
            >
              {t("register.vendor")}
            </button>
          </div>

          <form onSubmit={handleRegister} className="space-y-4">
            {/* Nama Lengkap */}
            <div>
              <label className="text-sm text-white/80 block mb-1">{t("register.fullName")}</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/50" />
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={t("register.fullNamePlaceholder")}
                  className="w-full bg-white/15 border border-white/30 rounded-xl pl-10 pr-4 py-3 outline-none focus:ring-2 focus:ring-amber-400 text-white placeholder-white/40"
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="text-sm text-white/80 block mb-1">{t("register.email")}</label>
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

            {/* WhatsApp */}
            <div>
              <label className="text-sm text-white/80 block mb-1">{t("register.whatsApp")}</label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/50" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  className="w-full bg-white/15 border border-white/30 rounded-xl pl-10 pr-4 py-3 outline-none focus:ring-2 focus:ring-amber-400 text-white placeholder-white/40"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="text-sm text-white/80 block mb-1">{t("register.password")}</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/50" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t("register.passwordPlaceholder")}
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
            </div>

            {/* Konfirmasi Password */}
            <div>
              <label className="text-sm text-white/80 block mb-1">{t("register.confirmPassword")}</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/50" />
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder={t("register.confirmPasswordPlaceholder")}
                  className="w-full bg-white/15 border border-white/30 rounded-xl pl-10 pr-4 py-3 outline-none focus:ring-2 focus:ring-amber-400 text-white placeholder-white/40"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white py-3 rounded-xl flex items-center justify-center gap-2 transition border border-amber-400 mt-2"
            >
              {loading ? (
                <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
              ) : (
                <>
                  <UserPlus className="w-5 h-5" />
                  {role === "vendor" ? t("register.registerAsVendor") : t("register.registerBtn")}
                </>
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-white/70 text-sm">
              {t("register.hasAccount")}{" "}
              <Link to="/login" className="text-amber-400 hover:text-amber-300">
                {t("register.loginLink")}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
