import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { copyText } from "../lib/clipboard";
import { ImageWithFallback } from "../components/figma/ImageWithFallback";
import { collection, getDocs, query, where, orderBy, limit } from "firebase/firestore";
import { db } from "../lib/firebase";
import { SAMPLE_TOURS, TourPackage } from "./HomePage";
import {
  ChevronRight, Star, Settings, Package, Heart, MessageSquare,
  User, Mail, Gift, Ticket, Coins, MapPin, Globe,
  Camera, Sparkles, LogOut, Pencil, ChevronDown, Check, X,
  Copy, Tag, Clock, AlertCircle, Zap, CreditCard,
} from "lucide-react";

import { LogoutConfirmModal } from "../components/ui/LogoutConfirmModal";

// ─── Types ────────────────────────────────────────────────────────────────────
interface Order {
  id: string;
  items: { tourTitle: string; tourImage: string; category: string; date: string; subtotal: number }[];
  totalPrice: number;
  paymentStatus: "pending" | "confirmed" | "rejected";
  orderStatus: "waiting_confirmation" | "confirmed" | "completed" | "cancelled";
  createdAt: string;
}

// ─── Data ─────────────────────────────────────────────────────────────────────
const MENU_ITEMS = [
  { icon: Package, labelKey: "profile.bookings", path: "/bookings" },
  { icon: Heart, labelKey: "profile.wishlist", path: "/profile/wishlist" },
  { icon: MessageSquare, labelKey: "profile.reviews", path: "/profile/reviews" },
  { icon: User, labelKey: "profile.participantDetails", path: "/profile/participants" },
  { icon: Mail, labelKey: "profile.deliveryDetails", path: "/profile/delivery" },
];

const BOTTOM_MENU = [
  { icon: Settings, labelKey: "profile.settings", path: "/profile/settings" },
];

const INDONESIA_PROVINCES = [
  "Aceh","Sumatera Utara","Sumatera Barat","Riau","Kepulauan Riau",
  "Jambi","Bengkulu","Sumatera Selatan","Kepulauan Bangka Belitung",
  "Lampung","DKI Jakarta","Jawa Barat","Banten","Jawa Tengah",
  "DI Yogyakarta","Jawa Timur","Bali","Nusa Tenggara Barat",
  "Nusa Tenggara Timur","Kalimantan Barat","Kalimantan Tengah",
  "Kalimantan Selatan","Kalimantan Timur","Kalimantan Utara",
  "Sulawesi Utara","Gorontalo","Sulawesi Tengah","Sulawesi Barat",
  "Sulawesi Selatan","Sulawesi Tenggara","Maluku","Maluku Utara",
  "Papua","Papua Barat","Papua Selatan","Papua Tengah","Papua Pegunungan",
];

// ─── Mock Data ────────────────────────────────────────────────────────────────
const MOCK_PROMOS = [
  { code: "LUXE20", discount: "20%", maxDisc: "Rp 200.000", minOrder: "Rp 500.000", expiry: "31 Mar 2026", type: "percent", used: false },
  { code: "FIRSTBALI", discount: "Rp 150.000", maxDisc: "-", minOrder: "Rp 300.000", expiry: "28 Feb 2026", type: "flat", used: false },
  { code: "EKPLORER10", discount: "10%", maxDisc: "Rp 100.000", minOrder: "Rp 200.000", expiry: "15 Jan 2026", type: "percent", used: true },
];

const MOCK_POINTS_HISTORY = [
  { id: "1", desc: "Pembelian Paket Ubud Heritage Tour", points: +250, date: "20 Feb 2026", type: "earn" },
  { id: "2", desc: "Bonus pendaftaran member baru", points: +500, date: "15 Jan 2026", type: "earn" },
  { id: "3", desc: "Penukaran diskon Rp 50.000", points: -200, date: "10 Jan 2026", type: "redeem" },
  { id: "4", desc: "Referral bonus", points: +100, date: "5 Jan 2026", type: "earn" },
];

const MOCK_GIFT_CARDS = [
  { code: "GC-2026-LUXE-A1B2", value: 500000, remaining: 350000, expiry: "31 Dec 2026", active: true },
  { code: "GC-2025-XMAS-C3D4", value: 250000, remaining: 0, expiry: "31 Dec 2025", active: false },
];

// ─── Modal Shell ──────────────────────────────────────────────────────────────
function ModalShell({ onClose, title, children }: { onClose: () => void; title: string; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-md shadow-2xl max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-gray-100 shrink-0">
          <h2 className="text-gray-900">{title}</h2>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-full transition">
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>
        <div className="overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}

// ─── Kode Promo Modal ────────────────────────────────────────────────────────
function PromoCodesModal({ onClose }: { onClose: () => void }) {
  const [copied, setCopied] = useState<string | null>(null);

  const handleCopy = (code: string) => {
    copyText(code);
    setCopied(code);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <ModalShell onClose={onClose} title="🎟️ Kode Promo">
      <div className="p-5 space-y-3">
        {MOCK_PROMOS.length === 0 ? (
          <div className="py-12 flex flex-col items-center gap-3">
            <Tag className="w-12 h-12 text-gray-200" />
            <p className="text-sm text-gray-400">Belum ada kode promo</p>
          </div>
        ) : (
          MOCK_PROMOS.map(p => (
            <div key={p.code} className={`border rounded-2xl overflow-hidden ${p.used ? "opacity-50" : "border-amber-200"}`}>
              {/* Top */}
              <div className={`px-4 py-3 flex items-center justify-between ${p.used ? "bg-gray-50" : "bg-amber-50"}`}>
                <div className="flex items-center gap-2">
                  <Tag className={`w-4 h-4 ${p.used ? "text-gray-400" : "text-amber-500"}`} />
                  <span className={`tracking-wider text-sm ${p.used ? "text-gray-500" : "text-amber-700"}`}>{p.code}</span>
                  {p.used && <span className="text-[10px] bg-gray-200 text-gray-500 px-2 py-0.5 rounded-full">Terpakai</span>}
                </div>
                <button
                  onClick={() => handleCopy(p.code)}
                  disabled={p.used}
                  className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full transition ${
                    copied === p.code ? "bg-green-100 text-green-600" :
                    p.used ? "bg-gray-100 text-gray-400 cursor-not-allowed" :
                    "bg-amber-500 text-white hover:bg-amber-600"
                  }`}
                >
                  {copied === p.code ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied === p.code ? "Disalin!" : "Salin"}
                </button>
              </div>
              {/* Bottom */}
              <div className="px-4 py-3 bg-white border-t border-dashed border-gray-200">
                <p className="text-gray-900 text-sm mb-1">
                  Diskon <span className="text-amber-600">{p.discount}</span>
                  {p.maxDisc !== "-" && <span className="text-gray-400 text-xs"> (maks. {p.maxDisc})</span>}
                </p>
                <div className="flex items-center gap-3 text-xs text-gray-500">
                  <span>Min. order {p.minOrder}</span>
                  <span>·</span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" /> Berlaku s/d {p.expiry}
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
        <div className="pt-2 pb-1">
          <div className="flex items-center gap-2 bg-blue-50 border border-blue-100 rounded-xl px-3 py-2.5">
            <AlertCircle className="w-4 h-4 text-blue-500 shrink-0" />
            <p className="text-xs text-blue-600">Kode promo dapat digunakan saat checkout. Satu transaksi hanya bisa menggunakan satu kode promo.</p>
          </div>
        </div>
      </div>
    </ModalShell>
  );
}

// ─── Luxe Points Modal ────────────────────────────────────────────────────────
function LuxePointsModal({ onClose }: { onClose: () => void }) {
  const totalPoints = MOCK_POINTS_HISTORY.reduce((sum, h) => sum + h.points, 0);

  return (
    <ModalShell onClose={onClose} title="⭐ Luxe Points">
      <div className="p-5">
        {/* Balance Card */}
        <div className="bg-gradient-to-br from-amber-400 via-amber-500 to-amber-600 rounded-2xl p-5 mb-4 text-white">
          <p className="text-white/80 text-xs mb-1">Total Poin Kamu</p>
          <p className="text-3xl mb-1">{totalPoints.toLocaleString("id-ID")}</p>
          <p className="text-white/70 text-xs">Luxe Points</p>
          <div className="mt-4 flex items-center justify-between">
            <div>
              <p className="text-white/70 text-[10px]">Level</p>
              <p className="text-sm">Explorer (Lv.1)</p>
            </div>
            <div>
              <p className="text-white/70 text-[10px]">Poin ke Level 2</p>
              <p className="text-sm">{(2000 - totalPoints).toLocaleString("id-ID")} lagi</p>
            </div>
          </div>
          {/* Progress */}
          <div className="mt-3 h-1.5 bg-white/30 rounded-full overflow-hidden">
            <div className="h-full bg-white rounded-full transition-all" style={{ width: `${Math.min((totalPoints / 2000) * 100, 100)}%` }} />
          </div>
          <div className="flex justify-between text-[10px] text-white/60 mt-1">
            <span>0</span><span>2.000</span>
          </div>
        </div>

        {/* Convert button */}
        <button className="w-full flex items-center justify-center gap-2 border border-amber-300 text-amber-600 hover:bg-amber-50 rounded-xl py-3 text-sm mb-4 transition">
          <Zap className="w-4 h-4" /> Tukarkan poin jadi diskon
        </button>

        {/* History */}
        <p className="text-xs text-gray-400 uppercase tracking-wider mb-3">Riwayat Poin</p>
        <div className="space-y-2">
          {MOCK_POINTS_HISTORY.map(h => (
            <div key={h.id} className="flex items-center gap-3 py-3 border-b border-gray-50 last:border-0">
              <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${h.type === "earn" ? "bg-green-50" : "bg-red-50"}`}>
                {h.type === "earn"
                  ? <Zap className="w-4 h-4 text-green-500" />
                  : <CreditCard className="w-4 h-4 text-red-400" />
                }
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-800 leading-snug line-clamp-1">{h.desc}</p>
                <p className="text-xs text-gray-400">{h.date}</p>
              </div>
              <span className={`text-sm shrink-0 ${h.points > 0 ? "text-green-600" : "text-red-500"}`}>
                {h.points > 0 ? "+" : ""}{h.points.toLocaleString("id-ID")}
              </span>
            </div>
          ))}
        </div>
        <div className="pt-4 pb-1 text-center">
          <p className="text-xs text-gray-400">Poin diperoleh dari setiap transaksi yang berhasil</p>
        </div>
      </div>
    </ModalShell>
  );
}

// ─── Gift Cards Modal ─────────────────────────────────────────────────────────
function GiftCardsModal({ onClose }: { onClose: () => void }) {
  const [inputCode, setInputCode] = useState("");
  const [redeemMsg, setRedeemMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const handleRedeem = () => {
    if (!inputCode.trim()) return;
    if (inputCode.trim().toUpperCase() === "DEMO-GIFT-2026") {
      setRedeemMsg({ type: "success", text: "Gift card berhasil ditambahkan! Saldo Rp 500.000 siap digunakan." });
    } else {
      setRedeemMsg({ type: "error", text: "Kode gift card tidak valid atau sudah digunakan." });
    }
    setTimeout(() => setRedeemMsg(null), 3500);
    setInputCode("");
  };

  return (
    <ModalShell onClose={onClose} title="🎁 Gift Cards">
      <div className="p-5">
        {/* Redeem input */}
        <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 mb-4">
          <p className="text-sm text-gray-900 mb-2">Masukkan kode gift card</p>
          <div className="flex gap-2">
            <input
              value={inputCode}
              onChange={e => setInputCode(e.target.value.toUpperCase())}
              onKeyDown={e => e.key === "Enter" && handleRedeem()}
              placeholder="XXXX-XXXX-XXXX-XXXX"
              className="flex-1 border border-gray-200 bg-white rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-amber-400 tracking-wider"
            />
            <button
              onClick={handleRedeem}
              disabled={!inputCode.trim()}
              className="bg-amber-500 hover:bg-amber-600 disabled:bg-amber-200 text-white text-sm px-4 py-2.5 rounded-xl transition shrink-0"
            >
              Pakai
            </button>
          </div>
          {redeemMsg && (
            <div className={`mt-2 text-xs px-3 py-2 rounded-xl flex items-center gap-2 ${
              redeemMsg.type === "success" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-600"
            }`}>
              {redeemMsg.type === "success" ? <Check className="w-3.5 h-3.5 shrink-0" /> : <AlertCircle className="w-3.5 h-3.5 shrink-0" />}
              {redeemMsg.text}
            </div>
          )}
        </div>

        {/* My Gift Cards */}
        <p className="text-xs text-gray-400 uppercase tracking-wider mb-3">Gift Card Saya</p>
        {MOCK_GIFT_CARDS.length === 0 ? (
          <div className="py-10 flex flex-col items-center gap-3">
            <Gift className="w-12 h-12 text-gray-200" />
            <p className="text-sm text-gray-400">Belum ada gift card</p>
          </div>
        ) : (
          <div className="space-y-3">
            {MOCK_GIFT_CARDS.map(gc => (
              <div key={gc.code} className={`border rounded-2xl overflow-hidden ${gc.active ? "border-amber-200" : "border-gray-100 opacity-60"}`}>
                <div className={`px-4 py-4 ${gc.active ? "bg-gradient-to-r from-amber-50 to-amber-100" : "bg-gray-50"}`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${gc.active && gc.remaining > 0 ? "bg-green-100 text-green-600" : "bg-gray-200 text-gray-500"}`}>
                      {gc.active && gc.remaining > 0 ? "Aktif" : "Habis"}
                    </span>
                    <span className="text-xs text-gray-500 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> s/d {gc.expiry}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mb-1 tracking-wider">{gc.code}</p>
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="text-[10px] text-gray-400">Saldo tersisa</p>
                      <p className={`text-lg ${gc.active && gc.remaining > 0 ? "text-amber-600" : "text-gray-400"}`}>
                        Rp {gc.remaining.toLocaleString("id-ID")}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-gray-400">Nilai awal</p>
                      <p className="text-sm text-gray-500">Rp {gc.value.toLocaleString("id-ID")}</p>
                    </div>
                  </div>
                  {gc.active && gc.remaining > 0 && (
                    <div className="mt-3 h-1.5 bg-white/60 rounded-full overflow-hidden">
                      <div className="h-full bg-amber-500 rounded-full" style={{ width: `${(gc.remaining / gc.value) * 100}%` }} />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="pt-4 pb-1 text-center">
          <p className="text-xs text-gray-400">Gift card otomatis terpotong saat checkout</p>
        </div>
      </div>
    </ModalShell>
  );
}

// ─── AvatarCircle ─────────────────────────────────────────────────────────────
function AvatarCircle({ profile, size = "lg" }: { profile: any; size?: "sm" | "md" | "lg" | "xl" }) {
  const sizes = { sm: "w-10 h-10 text-base", md: "w-14 h-14 text-xl", lg: "w-20 h-20 text-3xl", xl: "w-24 h-24 text-4xl" };
  if (profile?.photoURL) {
    return <img src={profile.photoURL} alt={profile.displayName} className={`${sizes[size]} rounded-full object-cover border-2 border-white shadow`} />;
  }
  return (
    <div className={`${sizes[size]} rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-white shadow border-2 border-white`}>
      {profile?.displayName?.charAt(0)?.toUpperCase() || "U"}
    </div>
  );
}

// ─── LevelBadge ───────────────────────────────────────────────────────────────
function LevelBadge() {
  return (
    <div className="flex items-center gap-3 bg-white rounded-2xl px-4 py-3 shadow-sm border border-gray-100">
      {/* Icon */}
      <div className="w-11 h-11 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shrink-0 shadow">
        <Sparkles className="w-5 h-5 text-white" />
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full whitespace-nowrap">Lv.1</span>
          <span className="text-[11px] bg-amber-500 text-white px-2 py-0.5 rounded-full whitespace-nowrap">Explorer</span>
        </div>
        <p className="text-[11px] text-amber-600 mt-1 whitespace-nowrap">4 benefits · 1X Luxe Points</p>
      </div>

      {/* CTA */}
      <button className="flex items-center gap-1 text-[11px] text-amber-600 hover:text-amber-700 shrink-0 whitespace-nowrap">
        Claim rewards
        <span className="w-1.5 h-1.5 rounded-full bg-red-500 inline-block" />
        <ChevronRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

// ─── LocalRegionCard ──────────────────────────────────────────────────────────
function LocalRegionCard({ userProvince, onSave }: { userProvince: string; onSave: (p: string) => void }) {
  const [editing, setEditing] = useState(!userProvince);
  const [selected, setSelected] = useState(userProvince || "");
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    if (!selected) return;
    onSave(selected);
    setSaved(true);
    setEditing(false);
    setTimeout(() => setSaved(false), 2500);
  };

  if (!editing && userProvince) {
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-green-50 flex items-center justify-center shrink-0">
          <MapPin className="w-5 h-5 text-green-500" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs text-gray-400">Provinsi kamu</p>
          <p className="text-sm text-gray-900">{userProvince}</p>
          <p className="text-xs text-green-600 mt-0.5">Paket terdekat ditampilkan lebih dulu ✓</p>
        </div>
        <button onClick={() => setEditing(true)} className="text-xs text-amber-500 hover:text-amber-600 shrink-0 border border-amber-200 px-3 py-1.5 rounded-full transition">
          Ubah
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
      <div className="flex items-center gap-3 mb-3">
        <div className="relative shrink-0">
          <Globe className="w-10 h-10 text-blue-200" />
          <MapPin className="w-4 h-4 text-blue-500 absolute -bottom-0.5 -right-0.5" />
        </div>
        <div>
          <p className="text-gray-900 text-sm">Tampilkan paket wisata terdekat</p>
          <p className="text-xs text-gray-500">Pilih provinsimu supaya rekomendasi lebih relevan</p>
        </div>
      </div>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <select
            value={selected}
            onChange={e => setSelected(e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-amber-400 appearance-none bg-white pr-8"
          >
            <option value="">— Pilih Provinsi —</option>
            {INDONESIA_PROVINCES.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
        <button
          onClick={handleSave}
          disabled={!selected}
          className="bg-amber-500 hover:bg-amber-600 disabled:bg-amber-200 text-white text-sm px-4 py-2 rounded-xl transition flex items-center gap-1.5 shrink-0"
        >
          <Check className="w-3.5 h-3.5" /> Simpan
        </button>
      </div>
      {saved && <p className="text-xs text-green-600 mt-2">✓ Provinsi berhasil disimpan!</p>}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export function UserProfilePage() {
  const { userProfile, logout, updateProfile } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [recommendedTours, setRecommendedTours] = useState<TourPackage[]>([]);
  const [activeTab, setActiveTab] = useState<"all" | "upcoming" | "completed" | "cancelled">("all");
  const [activeModal, setActiveModal] = useState<"promo" | "points" | "gifts" | null>(null);

  useEffect(() => {
    if (!userProfile) { navigate("/login"); return; }
    async function fetchData() {
      try {
        const q = query(collection(db, "orders"), where("userId", "==", userProfile!.uid), orderBy("createdAt", "desc"), limit(5));
        const snap = await getDocs(q);
        setOrders(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Order)));
      } catch { setOrders([]); }
      try {
        const q2 = query(collection(db, "tours"), where("approved", "==", true), limit(4));
        const snap2 = await getDocs(q2);
        const data = snap2.docs.map((d) => ({ id: d.id, ...d.data() } as TourPackage));
        setRecommendedTours(data.length > 0 ? data : SAMPLE_TOURS.slice(0, 4));
      } catch { setRecommendedTours(SAMPLE_TOURS.slice(0, 4)); }
      setLoadingOrders(false);
    }
    fetchData();
  }, [userProfile]);

  const handleLogout = async () => { await logout(); navigate("/"); setShowLogoutConfirm(false); };
  const handleSaveProvince = async (province: string) => {
    try { await (updateProfile as any)({ province }); } catch { /* silent */ }
  };

  if (!userProfile) return null;

  const stars = "★★★★★";

  // ── Quick Action Items ──
  const quickItems = [
    { icon: Ticket, label: t("profile.promoCodes"), path: "/profile/promo-codes" },
    { icon: Coins, label: t("profile.luxePoints"), path: "/profile/luxe-points" },
    { icon: Gift, label: t("profile.giftCards"), path: "/profile/gift-cards" },
  ];

  // ── Desktop Sidebar ──
  const SidebarContent = () => (
    <aside className="w-72 shrink-0 self-start sticky top-20">
      {/* Profile Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 mb-4">
        <div className="bg-gradient-to-br from-amber-400 via-amber-500 to-amber-600 px-6 pt-6 pb-10 rounded-t-2xl">
          <AvatarCircle profile={userProfile} size="lg" />
          <div className="mt-3">
            <p className="text-white/80 text-sm">{stars}</p>
            <p className="text-white text-lg">{userProfile.displayName}</p>
          </div>
        </div>
        <div className="-mt-6 px-6 pb-4">
          <Link to="/profile/edit" className="flex items-center gap-2 bg-white shadow rounded-xl px-4 py-2.5 text-sm text-amber-600 hover:bg-amber-50 transition border border-amber-100">
            <Camera className="w-4 h-4" />
            Update personal info <ChevronRight className="w-3.5 h-3.5 ml-auto" />
          </Link>
        </div>
        <div className="px-4 pb-4"><LevelBadge /></div>
        <div className="border-t border-gray-100 rounded-b-2xl overflow-hidden">
          {quickItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className="w-full flex items-center gap-3 px-6 py-3 hover:bg-amber-50 transition text-sm text-gray-700 border-b border-gray-50 last:border-0"
            >
              <item.icon className="w-4 h-4 text-amber-500 shrink-0" />
              <span className="flex-1 text-left text-gray-500 text-xs">View</span>
              <span className="text-gray-900">{item.label}</span>
              <ChevronRight className="w-3.5 h-3.5 text-gray-300" />
            </Link>
          ))}
        </div>
      </div>

      {/* Main Menu */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-4">
        {MENU_ITEMS.map((item, i) => (
          <Link key={item.labelKey} to={item.path} className={`flex items-center gap-3 px-5 py-3.5 hover:bg-amber-50 transition text-sm text-gray-700 ${i > 0 ? "border-t border-gray-50" : ""}`}>
            <item.icon className="w-4 h-4 text-gray-400 shrink-0" />
            <span className="flex-1">{t(item.labelKey)}</span>
            <ChevronRight className="w-4 h-4 text-gray-300" />
          </Link>
        ))}
      </div>

      {/* Bottom Menu */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {BOTTOM_MENU.map((item, i) => (
          <Link key={item.labelKey} to={item.path} className={`flex items-center gap-3 px-5 py-3.5 hover:bg-amber-50 transition text-sm text-gray-700 ${i > 0 ? "border-t border-gray-50" : ""}`}>
            <item.icon className="w-4 h-4 text-gray-400 shrink-0" />
            <span className="flex-1">{t(item.labelKey)}</span>
            <ChevronRight className="w-4 h-4 text-gray-300" />
          </Link>
        ))}
        <button onClick={() => setShowLogoutConfirm(true)} className="w-full flex items-center gap-3 px-5 py-3.5 hover:bg-red-50 transition text-sm text-red-500 border-t border-gray-50">
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );

  // ── Bookings Section ──
  const BookingsSection = () => (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 mb-6 overflow-hidden">
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <h2 className="text-gray-900">My bookings</h2>
          <ChevronRight className="w-4 h-4 text-gray-400" />
        </div>
        <div className="hidden md:flex gap-2">
          {(["all", "upcoming", "completed", "cancelled"] as const).map((tab) => (
            <button key={tab} onClick={() => setActiveTab(tab)} className={`capitalize px-3 py-1 rounded-full transition text-xs ${activeTab === tab ? "bg-amber-500 text-white" : "text-gray-500 hover:bg-gray-50"}`}>
              {tab}
            </button>
          ))}
        </div>
      </div>
      {loadingOrders ? (
        <div className="py-16 flex justify-center"><div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" /></div>
      ) : orders.length === 0 ? (
        <div className="py-16 flex flex-col items-center gap-4">
          <div className="w-20 h-20 bg-amber-50 rounded-full flex items-center justify-center"><Package className="w-10 h-10 text-amber-300" /></div>
          <div className="text-center">
            <p className="text-gray-900 mb-1">Nothing booked yet!</p>
            <p className="text-sm text-gray-500">Start planning your next adventure</p>
          </div>
          <Link to="/search" className="bg-amber-500 hover:bg-amber-600 text-white px-6 py-2.5 rounded-full text-sm transition">Start exploring</Link>
        </div>
      ) : (
        <div className="divide-y divide-gray-50">
          {orders.slice(0, 3).map((order) => (
            <div key={order.id} className="px-6 py-4 flex items-center gap-4">
              <div className="w-14 h-14 bg-gray-100 rounded-xl overflow-hidden shrink-0">
                {order.items[0]?.tourImage ? <img src={order.items[0].tourImage} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-gray-300"><Package className="w-6 h-6" /></div>}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-900 truncate">{order.items[0]?.tourTitle}</p>
                <p className="text-xs text-gray-500">{order.items[0]?.date}</p>
                <p className="text-xs text-amber-600">Rp {order.totalPrice?.toLocaleString("id-ID")}</p>
              </div>
              <span className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${order.orderStatus === "completed" ? "bg-green-100 text-green-700" : order.orderStatus === "cancelled" ? "bg-gray-100 text-gray-600" : "bg-amber-100 text-amber-700"}`}>
                {order.orderStatus?.replace("_", " ")}
              </span>
            </div>
          ))}
          <div className="px-6 py-3 text-center">
            <Link to="/bookings" className="text-sm text-amber-600 hover:text-amber-700">View all bookings →</Link>
          </div>
        </div>
      )}
    </div>
  );

  // ── Recommended Tours ──
  const RecommendedSection = () => (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-100">
        <h2 className="text-gray-900">Traveler's favorite choices</h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-6">
        {recommendedTours.map((tour) => (
          <Link key={tour.id} to={`/tour/${tour.id}`} className="group">
            <div className="rounded-xl overflow-hidden border border-gray-100 hover:shadow-md transition">
              <div className="relative aspect-[4/3]">
                <ImageWithFallback src={tour.images?.[0] || ""} alt={tour.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                {tour.category && <span className="absolute top-2 left-2 bg-amber-500 text-white text-[10px] px-2 py-0.5 rounded-full">{tour.category}</span>}
              </div>
              <div className="p-3">
                <p className="text-sm text-gray-900 line-clamp-2 mb-1 group-hover:text-amber-600 transition">{tour.title}</p>
                <div className="flex items-center gap-1 text-amber-400 mb-1">
                  <Star className="w-3.5 h-3.5 fill-amber-400" />
                  <span className="text-xs text-gray-600">{tour.rating} ({tour.reviewCount})</span>
                </div>
                <p className="text-amber-600 text-sm">From Rp {tour.price?.toLocaleString("id-ID")}</p>
                {tour.price > 0 && <p className="text-gray-400 text-[11px] line-through">Rp {Math.round(tour.price * 1.15).toLocaleString("id-ID")}</p>}
              </div>
            </div>
          </Link>
        ))}
      </div>
      <div className="px-6 pb-6 text-center">
        <Link to="/search" className="border border-gray-200 hover:border-amber-400 text-gray-700 hover:text-amber-600 px-8 py-2.5 rounded-full text-sm transition inline-block">See more</Link>
      </div>
    </div>
  );

  // ── MOBILE LAYOUT ──
  const MobileLayout = () => (
    <div className="md:hidden min-h-screen bg-gray-50 pb-24">
      {/* Gradient Header — LevelBadge ada di dalam supaya tidak ketutup */}
      <div className="bg-gradient-to-br from-amber-400 via-amber-500 to-amber-600 px-4 pt-10 pb-6">
        <div className="flex items-start justify-between mb-5">
          <div className="flex items-center gap-4">
            <div className="relative">
              <AvatarCircle profile={userProfile} size="lg" />
              <button
                onClick={() => navigate("/profile/edit")}
                className="absolute -bottom-1 -right-1 w-7 h-7 bg-white rounded-full shadow-md flex items-center justify-center border border-amber-200"
              >
                <Pencil className="w-3.5 h-3.5 text-amber-600" />
              </button>
            </div>
            <div>
              <p className="text-white/80 text-sm tracking-widest">{stars}</p>
              <p className="text-white text-xl">{userProfile.displayName}</p>
              <Link to="/profile/edit" className="flex items-center gap-1 text-white/80 text-sm mt-0.5">
                Update personal info <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
          <button onClick={() => navigate("/profile/settings")} className="w-9 h-9 bg-white/20 rounded-full flex items-center justify-center shrink-0">
            <Settings className="w-4 h-4 text-white" />
          </button>
        </div>

        {/* LevelBadge di dalam gradient — tidak akan ketutup */}
        <LevelBadge />
      </div>

      {/* Content area — dimulai tepat di bawah gradient */}
      <div className="px-4 pt-3 space-y-3">
        {/* Quick Actions */}
        <div className="grid grid-cols-3 divide-x divide-gray-100 bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          {quickItems.map(item => (
            <Link
              key={item.path}
              to={item.path}
              className="flex flex-col items-center py-4 px-2 hover:bg-amber-50 transition group"
            >
              <item.icon className="w-5 h-5 text-amber-500 mb-1 group-hover:scale-110 transition-transform" />
              <span className="text-[10px] text-gray-500 text-center leading-tight">
                <span className="block text-gray-400 text-[9px]">View</span>
                {item.label}
              </span>
            </Link>
          ))}
        </div>

        {/* Main Menu */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          {MENU_ITEMS.map((item, i) => (
            <Link key={item.labelKey} to={item.path} className={`flex items-center gap-3 px-5 py-4 hover:bg-amber-50 transition ${i > 0 ? "border-t border-gray-50" : ""}`}>
              <item.icon className="w-5 h-5 text-gray-400 shrink-0" />
              <span className="flex-1 text-sm text-gray-700">{t(item.labelKey)}</span>
              <ChevronRight className="w-4 h-4 text-gray-300" />
            </Link>
          ))}
        </div>

        {/* Local Region */}
        <LocalRegionCard userProvince={(userProfile as any).province || ""} onSave={handleSaveProvince} />

        {/* Bottom Menu */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          {BOTTOM_MENU.map((item, i) => (
            <Link key={item.labelKey} to={item.path} className={`flex items-center gap-3 px-5 py-4 hover:bg-amber-50 transition ${i > 0 ? "border-t border-gray-50" : ""}`}>
              <item.icon className="w-5 h-5 text-gray-400 shrink-0" />
              <span className="flex-1 text-sm text-gray-700">{t(item.labelKey)}</span>
              <ChevronRight className="w-4 h-4 text-gray-300" />
            </Link>
          ))}
          <button onClick={() => setShowLogoutConfirm(true)} className="w-full flex items-center gap-3 px-5 py-4 hover:bg-red-50 transition text-red-500 border-t border-gray-50">
            <LogOut className="w-5 h-5 shrink-0" />
            <span className="text-sm">Logout</span>
          </button>
        </div>
      </div>
    </div>
  );

  // ── DESKTOP LAYOUT ──
  const DesktopLayout = () => (
    <div className="hidden md:block bg-gray-50 min-h-screen">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex gap-6 items-start">
          <SidebarContent />
          <div className="flex-1 min-w-0">
            <BookingsSection />
            <RecommendedSection />
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <MobileLayout />
      <DesktopLayout />
      {showLogoutConfirm && (
        <LogoutConfirmModal
          onConfirm={handleLogout}
          onCancel={() => setShowLogoutConfirm(false)}
        />
      )}
    </>
  );
}