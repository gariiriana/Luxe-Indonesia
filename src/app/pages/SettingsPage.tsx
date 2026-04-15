import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import {
  ChevronLeft, Bell, Globe, Lock, Shield, Info,
  Trash2, ChevronRight, Check, Eye, EyeOff, AlertTriangle,
  Moon, Volume2, Smartphone, Monitor, Laptop, X, RefreshCw,
  FileText, ExternalLink,
} from "lucide-react";
import {
  updatePassword, EmailAuthProvider, reauthenticateWithCredential,
  deleteUser, signOut,
} from "firebase/auth";
import { auth, db } from "../lib/firebase";
import { doc, deleteDoc } from "firebase/firestore";

// ─── Helpers ──────────────────────────────────────────────────────────────────
const loadPref = (key: string, def: boolean): boolean => {
  const v = localStorage.getItem(`setting_${key}`);
  return v !== null ? v === "true" : def;
};
const savePref = (key: string, val: boolean) => localStorage.setItem(`setting_${key}`, String(val));

// ─── Toggle ───────────────────────────────────────────────────────────────────
function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={e => { e.stopPropagation(); onChange(!value); }}
      className={`relative w-12 h-6 rounded-full transition-colors duration-200 shrink-0 ${value ? "bg-amber-500" : "bg-gray-200"}`}
    >
      <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 ${value ? "translate-x-6" : "translate-x-0"}`} />
    </button>
  );
}

// ─── SectionTitle ─────────────────────────────────────────────────────────────
function SectionTitle({ children }: { children: React.ReactNode }) {
  return <p className="text-xs text-gray-400 px-1 pt-5 pb-2 uppercase tracking-wider">{children}</p>;
}

// ─── SettingRow ───────────────────────────────────────────────────────────────
function SettingRow({
  icon: Icon, label, sublabel, toggle, toggleValue, onToggle, onClick, danger, rightLabel,
}: {
  icon: React.ElementType; label: string; sublabel?: string;
  toggle?: boolean; toggleValue?: boolean; onToggle?: (v: boolean) => void;
  onClick?: () => void; danger?: boolean; rightLabel?: string;
}) {
  return (
    <div
      role={toggle ? undefined : "button"}
      tabIndex={toggle ? undefined : 0}
      onClick={toggle ? undefined : onClick}
      onKeyDown={toggle ? undefined : (e) => { if (e.key === "Enter" || e.key === " ") onClick?.(); }}
      className={`w-full flex items-center gap-4 px-5 py-4 transition border-b border-gray-50 last:border-0 text-left ${
        danger ? "hover:bg-red-50 active:bg-red-100" :
        toggle ? "cursor-default" :
        "hover:bg-amber-50 active:bg-amber-100 cursor-pointer"
      }`}
    >
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${danger ? "bg-red-50" : "bg-gray-50"}`}>
        <Icon style={{ width: 18, height: 18 }} className={danger ? "text-red-500" : "text-gray-500"} />
      </div>
      <div className="flex-1 min-w-0">
        <p className={`text-sm ${danger ? "text-red-500" : "text-gray-800"}`}>{label}</p>
        {sublabel && <p className="text-xs text-gray-400 mt-0.5 leading-snug">{sublabel}</p>}
      </div>
      {toggle ? (
        <Toggle value={toggleValue!} onChange={onToggle!} />
      ) : (
        <div className="flex items-center gap-1.5 shrink-0">
          {rightLabel && <span className="text-xs text-gray-400 max-w-[120px] truncate text-right">{rightLabel}</span>}
          <ChevronRight className={`w-4 h-4 ${danger ? "text-red-300" : "text-gray-300"}`} />
        </div>
      )}
    </div>
  );
}

// ─── Modal Shell ──────────────────────────────────────────────────────────────
function ModalShell({ onClose, children, title }: { onClose: () => void; children: React.ReactNode; title?: string }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center px-0 sm:px-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-md shadow-2xl">
        {title && (
          <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-gray-100">
            <h2 className="text-gray-900">{title}</h2>
            <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-full transition">
              <X className="w-4 h-4 text-gray-500" />
            </button>
          </div>
        )}
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

// ─── Change Password Modal ────────────────────────────────────────────────────
function ChangePasswordModal({ onClose }: { onClose: () => void }) {
  const [currentPass, setCurrentPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const strength = newPass.length === 0 ? 0 : newPass.length < 6 ? 1 : newPass.length < 10 ? 2 : 3;
  const strengthLabel = ["", "Lemah", "Sedang", "Kuat"][strength];
  const strengthColor = ["", "bg-red-400", "bg-amber-400", "bg-green-500"][strength];

  const handleSubmit = async () => {
    setError("");
    if (!currentPass) { setError("Password saat ini wajib diisi."); return; }
    if (newPass.length < 8) { setError("Password baru minimal 8 karakter."); return; }
    if (newPass !== confirmPass) { setError("Konfirmasi password tidak cocok."); return; }
    setLoading(true);
    try {
      const user = auth.currentUser!;
      const cred = EmailAuthProvider.credential(user.email!, currentPass);
      await reauthenticateWithCredential(user, cred);
      await updatePassword(user, newPass);
      setSuccess(true);
      setTimeout(() => { setSuccess(false); onClose(); }, 2000);
    } catch (e: any) {
      if (e.code === "auth/wrong-password" || e.code === "auth/invalid-credential") {
        setError("Password saat ini salah.");
      } else {
        setError("Gagal mengubah password. Coba beberapa saat lagi.");
      }
    } finally { setLoading(false); }
  };

  return (
    <ModalShell onClose={onClose} title="Ubah Password">
      {success ? (
        <div className="flex flex-col items-center py-8 gap-3">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
            <Check className="w-8 h-8 text-green-500" />
          </div>
          <p className="text-gray-900">Password berhasil diubah!</p>
          <p className="text-sm text-gray-500 text-center">Kamu akan diarahkan kembali ke pengaturan.</p>
        </div>
      ) : (
        <>
          {error && (
            <div className="flex items-center gap-2 text-red-600 bg-red-50 border border-red-100 px-3 py-2.5 rounded-xl mb-4 text-sm">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          <div className="space-y-3 mb-2">
            <div className="relative">
              <input
                type={showCurrent ? "text" : "password"}
                placeholder="Password saat ini"
                value={currentPass}
                onChange={e => setCurrentPass(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-amber-400 pr-11 transition"
              />
              <button type="button" onClick={() => setShowCurrent(!showCurrent)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <div className="relative">
              <input
                type={showNew ? "text" : "password"}
                placeholder="Password baru (min. 8 karakter)"
                value={newPass}
                onChange={e => setNewPass(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-amber-400 pr-11 transition"
              />
              <button type="button" onClick={() => setShowNew(!showNew)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {newPass.length > 0 && (
              <div className="flex items-center gap-2">
                <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full transition-all ${strengthColor}`} style={{ width: `${(strength / 3) * 100}%` }} />
                </div>
                <span className="text-xs text-gray-500">{strengthLabel}</span>
              </div>
            )}
            <input
              type="password"
              placeholder="Konfirmasi password baru"
              value={confirmPass}
              onChange={e => setConfirmPass(e.target.value)}
              className={`w-full border rounded-xl px-4 py-3 text-sm focus:outline-none transition ${
                confirmPass && confirmPass !== newPass ? "border-red-300 focus:border-red-400" : "border-gray-200 focus:border-amber-400"
              }`}
            />
            {confirmPass && confirmPass !== newPass && (
              <p className="text-xs text-red-500">Password tidak cocok</p>
            )}
          </div>
          <div className="flex gap-2 mt-5">
            <button onClick={onClose} className="flex-1 border border-gray-200 rounded-xl py-3 text-sm text-gray-600 hover:bg-gray-50 transition">Batal</button>
            <button
              onClick={handleSubmit}
              disabled={loading || !currentPass || !newPass || !confirmPass || newPass !== confirmPass}
              className="flex-1 bg-amber-500 hover:bg-amber-600 disabled:bg-amber-200 text-white rounded-xl py-3 text-sm transition flex items-center justify-center gap-2"
            >
              {loading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
              {loading ? "Menyimpan..." : "Simpan Password"}
            </button>
          </div>
        </>
      )}
    </ModalShell>
  );
}

// ─── Active Sessions Modal ────────────────────────────────────────────────────
function ActiveSessionsModal({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [loading, setLoading] = useState(false);

  const currentSession = {
    device: "Perangkat ini",
    browser: navigator.userAgent.includes("Chrome") ? "Chrome" :
             navigator.userAgent.includes("Firefox") ? "Firefox" :
             navigator.userAgent.includes("Safari") ? "Safari" : "Browser",
    os: navigator.userAgent.includes("Windows") ? "Windows" :
        navigator.userAgent.includes("Mac") ? "macOS" :
        navigator.userAgent.includes("Android") ? "Android" :
        navigator.userAgent.includes("iPhone") ? "iOS" : "Unknown OS",
    lastActive: "Aktif sekarang",
    current: true,
  };

  const handleSignOutAll = async () => {
    setLoading(true);
    try {
      await signOut(auth);
      await logout();
      navigate("/login");
    } catch { setLoading(false); }
  };

  return (
    <ModalShell onClose={onClose} title="Sesi Aktif">
      <p className="text-sm text-gray-500 mb-4">Perangkat yang saat ini login ke akun kamu.</p>
      <div className="border border-gray-100 rounded-xl overflow-hidden mb-5">
        <div className="flex items-start gap-3 p-4">
          <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center shrink-0">
            {currentSession.os === "Android" || currentSession.os === "iOS"
              ? <Smartphone className="w-5 h-5 text-amber-500" />
              : <Laptop className="w-5 h-5 text-amber-500" />}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <p className="text-sm text-gray-900">{currentSession.device}</p>
              <span className="text-[10px] bg-green-100 text-green-600 px-2 py-0.5 rounded-full">Aktif</span>
            </div>
            <p className="text-xs text-gray-500 mt-0.5">{currentSession.browser} · {currentSession.os}</p>
            <p className="text-xs text-amber-500 mt-0.5">{currentSession.lastActive}</p>
          </div>
        </div>
      </div>

      <div className="bg-amber-50 rounded-xl p-3 mb-5 flex items-start gap-2">
        <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <p className="text-xs text-amber-700">
          Jika kamu merasa ada akses yang mencurigakan, segera logout dari semua perangkat dan ubah password kamu.
        </p>
      </div>

      <button
        onClick={handleSignOutAll}
        disabled={loading}
        className="w-full border border-red-200 text-red-500 hover:bg-red-50 rounded-xl py-3 text-sm transition flex items-center justify-center gap-2"
      >
        {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : null}
        Logout dari Semua Perangkat
      </button>
    </ModalShell>
  );
}

// ─── Terms Modal ──────────────────────────────────────────────────────────────
function TermsModal({ onClose }: { onClose: () => void }) {
  return (
    <ModalShell onClose={onClose} title="Syarat & Ketentuan">
      <div className="max-h-[60vh] overflow-y-auto pr-1 space-y-4 text-sm text-gray-600 leading-relaxed">
        <p className="text-xs text-gray-400">Terakhir diperbarui: 1 Januari 2026</p>
        {[
          { title: "1. Penerimaan Syarat", body: "Dengan mengakses dan menggunakan layanan Indonesia Luxe Travel, kamu menyetujui syarat dan ketentuan ini. Jika tidak setuju, harap hentikan penggunaan layanan kami." },
          { title: "2. Layanan Kami", body: "Indonesia Luxe Travel menyediakan platform marketplace perjalanan yang menghubungkan wisatawan dengan vendor tur terpercaya di seluruh Indonesia. Kami bertindak sebagai perantara dan tidak bertanggung jawab langsung atas layanan vendor." },
          { title: "3. Akun Pengguna", body: "Kamu bertanggung jawab atas keamanan akun dan informasi login. Segera laporkan akses tidak sah ke tim kami. Pengguna harus berusia minimal 17 tahun atau memiliki persetujuan orang tua/wali." },
          { title: "4. Pemesanan & Pembayaran", body: "Semua pemesanan bersifat mengikat setelah pembayaran dikonfirmasi. Pembayaran dilakukan melalui transfer bank dengan konfirmasi manual oleh tim kami dalam 1x24 jam." },
          { title: "5. Kebijakan Pembatalan", body: "Pembatalan dilakukan sesuai kebijakan masing-masing vendor. Refund diproses dalam 7-14 hari kerja setelah persetujuan." },
          { title: "6. Perubahan Layanan", body: "Kami berhak mengubah, menangguhkan, atau menghentikan layanan kapan saja dengan pemberitahuan yang wajar kepada pengguna terdaftar." },
        ].map(s => (
          <div key={s.title}>
            <p className="text-gray-900 mb-1">{s.title}</p>
            <p>{s.body}</p>
          </div>
        ))}
      </div>
    </ModalShell>
  );
}

// ─── Privacy Modal ────────────────────────────────────────────────────────────
function PrivacyModal({ onClose }: { onClose: () => void }) {
  return (
    <ModalShell onClose={onClose} title="Kebijakan Privasi">
      <div className="max-h-[60vh] overflow-y-auto pr-1 space-y-4 text-sm text-gray-600 leading-relaxed">
        <p className="text-xs text-gray-400">Terakhir diperbarui: 1 Januari 2026</p>
        {[
          { title: "Data yang Kami Kumpulkan", body: "Kami mengumpulkan informasi yang kamu berikan secara langsung: nama, email, nomor telepon, dan preferensi perjalanan. Data lokasi hanya digunakan untuk rekomendasi destinasi terdekat." },
          { title: "Penggunaan Data", body: "Data digunakan untuk: memproses pemesanan, mengirim konfirmasi pembayaran, memberikan rekomendasi yang relevan, meningkatkan kualitas layanan, dan komunikasi promosi (dengan persetujuanmu)." },
          { title: "Berbagi Data", body: "Kami tidak menjual data pribadi kepada pihak ketiga. Data dibagikan kepada vendor hanya sebatas yang diperlukan untuk memproses pesananmu." },
          { title: "Keamanan Data", body: "Kami menggunakan enkripsi SSL dan infrastruktur Firebase yang aman untuk melindungi datamu. Meskipun demikian, tidak ada sistem yang 100% aman dari ancaman siber." },
          { title: "Hak Pengguna", body: "Kamu berhak mengakses, mengoreksi, atau menghapus data pribadi kamu kapan saja melalui menu profil atau dengan menghubungi tim kami." },
          { title: "Kontak", body: "Pertanyaan tentang privasi? Hubungi kami via WhatsApp CS di +62 877-1117-2386 atau email ke privacy@indonesialuxe.com" },
        ].map(s => (
          <div key={s.title}>
            <p className="text-gray-900 mb-1">{s.title}</p>
            <p>{s.body}</p>
          </div>
        ))}
      </div>
    </ModalShell>
  );
}

// ─── Version Modal ────────────────────────────────────────────────────────────
function VersionModal({ onClose }: { onClose: () => void }) {
  return (
    <ModalShell onClose={onClose}>
      <div className="flex flex-col items-center text-center pb-2">
        <div className="w-16 h-16 bg-gradient-to-br from-amber-400 to-amber-600 rounded-2xl flex items-center justify-center mb-4 shadow-md">
          <Globe className="w-8 h-8 text-white" />
        </div>
        <p className="text-gray-900 mb-1">Indonesia Luxe Travel</p>
        <p className="text-sm text-gray-500 mb-1">Versi 1.0.0</p>
        <p className="text-xs text-gray-400 mb-5">Build 2026.02.26</p>
        <div className="w-full bg-gray-50 rounded-xl p-4 text-left space-y-1 mb-4">
          <p className="text-xs text-gray-900 mb-2">Apa yang baru di v1.0.0:</p>
          {["Halaman Pengaturan yang lebih lengkap", "Sistem rekomendasi berdasarkan provinsi", "Checkout dengan upload bukti transfer", "Konfirmasi pembayaran via WhatsApp CS"].map(f => (
            <div key={f} className="flex items-start gap-2">
              <Check className="w-3.5 h-3.5 text-green-500 shrink-0 mt-0.5" />
              <p className="text-xs text-gray-600">{f}</p>
            </div>
          ))}
        </div>
        <button onClick={onClose} className="w-full bg-amber-500 hover:bg-amber-600 text-white rounded-xl py-3 text-sm transition">Oke</button>
      </div>
    </ModalShell>
  );
}

// ─── Delete Account Modal ─────────────────────────────────────────────────────
function DeleteAccountModal({ onClose }: { onClose: () => void }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [step, setStep] = useState<1 | 2>(1);

  const handleDelete = async () => {
    setError("");
    setLoading(true);
    try {
      const user = auth.currentUser!;
      const cred = EmailAuthProvider.credential(user.email!, password);
      await reauthenticateWithCredential(user, cred);
      await deleteDoc(doc(db, "users", user.uid));
      await deleteUser(user);
      await logout();
      navigate("/");
    } catch (e: any) {
      if (e.code === "auth/wrong-password" || e.code === "auth/invalid-credential") {
        setError("Password salah. Coba lagi.");
      } else {
        setError("Gagal menghapus akun. Coba beberapa saat lagi.");
      }
    } finally { setLoading(false); }
  };

  return (
    <ModalShell onClose={onClose}>
      <div className="flex flex-col items-center mb-5">
        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-3">
          <AlertTriangle className="w-8 h-8 text-red-500" />
        </div>
        <h2 className="text-gray-900 text-center">Hapus Akun</h2>
        <p className="text-sm text-gray-500 text-center mt-1 leading-relaxed">
          Aksi ini <span className="text-red-500">permanen</span> dan tidak bisa dibatalkan.<br />
          Semua data, riwayat booking, dan poin kamu akan dihapus.
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-red-600 bg-red-50 border border-red-100 px-3 py-2.5 rounded-xl mb-4 text-sm">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {step === 1 ? (
        <div className="flex gap-2">
          <button onClick={onClose} className="flex-1 border border-gray-200 rounded-xl py-3 text-sm text-gray-600 hover:bg-gray-50 transition">Batal</button>
          <button onClick={() => setStep(2)} className="flex-1 bg-red-500 hover:bg-red-600 text-white rounded-xl py-3 text-sm transition">Lanjutkan</button>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-gray-700">Masukkan password untuk konfirmasi penghapusan:</p>
          <input
            type="password"
            placeholder="Password kamu"
            value={password}
            onChange={e => setPassword(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleDelete()}
            className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-red-400 transition"
          />
          <div className="flex gap-2">
            <button onClick={onClose} className="flex-1 border border-gray-200 rounded-xl py-3 text-sm text-gray-600 hover:bg-gray-50 transition">Batal</button>
            <button
              onClick={handleDelete}
              disabled={loading || !password}
              className="flex-1 bg-red-500 hover:bg-red-600 disabled:bg-red-200 text-white rounded-xl py-3 text-sm transition flex items-center justify-center gap-2"
            >
              {loading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
              {loading ? "Menghapus..." : "Hapus Akun"}
            </button>
          </div>
        </div>
      )}
    </ModalShell>
  );
}

// ─── Language Modal ───────────────────────────────────────────────────────────
const LANGUAGE_OPTIONS = [
  { code: "id", label: "Bahasa Indonesia", flag: "🇮🇩", sublabel: "Indonesian" },
  { code: "en", label: "English", flag: "🇺🇸", sublabel: "English (US)" },
];

function LanguageModal({ current, onSelect, onClose }: {
  current: string; onSelect: (code: string) => void; onClose: () => void;
}) {
  return (
    <ModalShell onClose={onClose} title="Pilih Bahasa">
      <div className="space-y-2">
        {LANGUAGE_OPTIONS.map(l => (
          <button
            key={l.code}
            onClick={() => { onSelect(l.code); onClose(); }}
            className={`w-full flex items-center gap-3 px-4 py-4 rounded-xl border transition ${
              current === l.code ? "border-amber-400 bg-amber-50" : "border-gray-100 hover:bg-gray-50"
            }`}
          >
            <span className="text-2xl">{l.flag}</span>
            <div className="flex-1 text-left">
              <p className="text-sm text-gray-900">{l.label}</p>
              <p className="text-xs text-gray-400">{l.sublabel}</p>
            </div>
            {current === l.code && (
              <div className="w-5 h-5 bg-amber-500 rounded-full flex items-center justify-center">
                <Check className="w-3 h-3 text-white" />
              </div>
            )}
          </button>
        ))}
      </div>
    </ModalShell>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export function SettingsPage() {
  const { userProfile, logout } = useAuth();
  const { lang, setLang } = useLanguage();
  const navigate = useNavigate();

  const [notifBooking, setNotifBooking] = useState(() => loadPref("notifBooking", true));
  const [notifPromo, setNotifPromo] = useState(() => loadPref("notifPromo", true));
  const [notifNews, setNotifNews] = useState(() => loadPref("notifNews", false));
  const [notifSound, setNotifSound] = useState(() => loadPref("notifSound", true));
  const [darkMode, setDarkMode] = useState(() => loadPref("darkMode", false));

  const [modal, setModal] = useState<"password" | "sessions" | "language" | "delete" | "terms" | "privacy" | "version" | null>(null);

  // Apply dark mode to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    savePref("darkMode", darkMode);
  }, [darkMode]);

  const mkToggle = (setter: React.Dispatch<React.SetStateAction<boolean>>, key: string) => (v: boolean) => {
    setter(v);
    savePref(key, v);
  };

  const currentLang = LANGUAGE_OPTIONS.find(l => l.code === lang) ?? LANGUAGE_OPTIONS[0];

  // Guard: redirect jika tidak login
  useEffect(() => {
    if (!userProfile) navigate("/login");
  }, [userProfile, navigate]);

  if (!userProfile) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* ── Sticky Header ── */}
      <div className="sticky top-16 z-30 bg-white/95 backdrop-blur-sm border-b border-gray-100">
        <div className="max-w-2xl mx-auto px-4">
          <div className="flex items-center h-14 gap-3">
            <button
              onClick={() => window.history.state?.idx > 0 ? navigate(-1) : navigate("/profile")}
              className="p-2 -ml-2 hover:bg-gray-100 rounded-full transition"
            >
              <ChevronLeft className="w-5 h-5 text-gray-700" />
            </button>
            <span className="text-gray-900">Pengaturan</span>
          </div>
        </div>
      </div>

      {/* ── Content ── */}
      <div className="max-w-2xl mx-auto px-4 py-2 pb-20">

        {/* Notifikasi */}
        <SectionTitle>Notifikasi</SectionTitle>
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <SettingRow icon={Bell} label="Notifikasi Booking" sublabel="Konfirmasi & update status pesanan"
            toggle toggleValue={notifBooking} onToggle={mkToggle(setNotifBooking, "notifBooking")} />
          <SettingRow icon={Bell} label="Promo & Diskon" sublabel="Penawaran eksklusif untuk kamu"
            toggle toggleValue={notifPromo} onToggle={mkToggle(setNotifPromo, "notifPromo")} />
          <SettingRow icon={Smartphone} label="Newsletter" sublabel="Inspirasi perjalanan & tips travel"
            toggle toggleValue={notifNews} onToggle={mkToggle(setNotifNews, "notifNews")} />
          <SettingRow icon={Volume2} label="Suara Notifikasi" sublabel="Bunyi saat ada notifikasi masuk"
            toggle toggleValue={notifSound} onToggle={mkToggle(setNotifSound, "notifSound")} />
        </div>

        {/* Tampilan */}
        <SectionTitle>Tampilan</SectionTitle>
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <SettingRow icon={Moon} label="Mode Gelap" sublabel="Tampilan gelap untuk menghemat baterai"
            toggle toggleValue={darkMode} onToggle={v => setDarkMode(v)} />
          <SettingRow icon={Globe} label="Bahasa" sublabel="Pilih bahasa tampilan aplikasi"
            rightLabel={`${currentLang.flag} ${currentLang.label}`}
            onClick={() => setModal("language")} />
        </div>

        {/* Keamanan */}
        <SectionTitle>Keamanan & Privasi</SectionTitle>
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <SettingRow icon={Lock} label="Ubah Password" sublabel="Perbarui password akun kamu"
            onClick={() => setModal("password")} />
          <SettingRow icon={Monitor} label="Sesi Aktif" sublabel="Kelola perangkat yang login"
            onClick={() => setModal("sessions")} />
        </div>

        {/* Tentang */}
        <SectionTitle>Tentang</SectionTitle>
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <SettingRow icon={Info} label="Versi Aplikasi" sublabel="Indonesia Luxe Travel"
            rightLabel="1.0.0" onClick={() => setModal("version")} />
          <SettingRow icon={FileText} label="Syarat & Ketentuan"
            sublabel="Baca syarat penggunaan layanan" onClick={() => setModal("terms")} />
          <SettingRow icon={Shield} label="Kebijakan Privasi"
            sublabel="Bagaimana kami melindungi datamu" onClick={() => setModal("privacy")} />
        </div>

        {/* Danger */}
        <SectionTitle>Zona Berbahaya</SectionTitle>
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <SettingRow icon={Trash2} label="Hapus Akun" danger
            sublabel="Hapus permanen akun & semua data kamu"
            onClick={() => setModal("delete")} />
        </div>

        <div className="pt-4 pb-2">
          <p className="text-xs text-center text-gray-400">
            Login sebagai{" "}
            <span className="text-gray-600 select-all">{userProfile.email}</span>
          </p>
        </div>
      </div>

      {/* ── Modals ── */}
      {modal === "password" && <ChangePasswordModal onClose={() => setModal(null)} />}
      {modal === "sessions" && <ActiveSessionsModal onClose={() => setModal(null)} />}
      {modal === "language" && (
        <LanguageModal
          current={lang}
          onSelect={code => setLang(code as "id" | "en")}
          onClose={() => setModal(null)}
        />
      )}
      {modal === "terms" && <TermsModal onClose={() => setModal(null)} />}
      {modal === "privacy" && <PrivacyModal onClose={() => setModal(null)} />}
      {modal === "version" && <VersionModal onClose={() => setModal(null)} />}
      {modal === "delete" && <DeleteAccountModal onClose={() => setModal(null)} />}
    </div>
  );
}