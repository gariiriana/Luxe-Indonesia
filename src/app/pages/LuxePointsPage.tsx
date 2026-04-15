import React from "react";
import { useNavigate } from "react-router";
import { ChevronLeft, Zap, CreditCard, Gift, ArrowRight, Star } from "lucide-react";

const POINTS_HISTORY = [
  { id: "1", desc: "Pembelian Paket Ubud Heritage Tour", points: +250, date: "20 Feb 2026", type: "earn" },
  { id: "2", desc: "Bonus pendaftaran member baru", points: +500, date: "15 Jan 2026", type: "earn" },
  { id: "3", desc: "Penukaran diskon Rp 50.000", points: -200, date: "10 Jan 2026", type: "redeem" },
  { id: "4", desc: "Referral bonus – teman mendaftar", points: +100, date: "5 Jan 2026", type: "earn" },
  { id: "5", desc: "Review perjalanan Lombok Trip", points: +50, date: "1 Jan 2026", type: "earn" },
];

const REDEEM_OPTIONS = [
  { label: "Diskon Rp 25.000", points: 100, icon: "🎫" },
  { label: "Diskon Rp 50.000", points: 200, icon: "🎟️" },
  { label: "Diskon Rp 100.000", points: 400, icon: "💰" },
  { label: "Diskon Rp 250.000", points: 900, icon: "🏆" },
];

const LEVELS = [
  { name: "Explorer", min: 0, max: 2000, color: "from-amber-400 to-amber-500" },
  { name: "Adventurer", min: 2000, max: 5000, color: "from-orange-400 to-orange-500" },
  { name: "Voyager", min: 5000, max: 10000, color: "from-red-400 to-red-500" },
  { name: "Luxe Elite", min: 10000, max: Infinity, color: "from-purple-500 to-indigo-600" },
];

export function LuxePointsPage() {
  const navigate = useNavigate();
  const totalPoints = POINTS_HISTORY.reduce((sum, h) => sum + h.points, 0);
  const currentLevel = LEVELS.find(l => totalPoints >= l.min && totalPoints < l.max) || LEVELS[0];
  const nextLevel = LEVELS[LEVELS.indexOf(currentLevel) + 1];
  const progress = nextLevel
    ? ((totalPoints - currentLevel.min) / (currentLevel.max - currentLevel.min)) * 100
    : 100;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="sticky top-16 z-30 bg-white border-b border-gray-100">
        <div className="max-w-2xl mx-auto px-4">
          <div className="flex items-center h-14 gap-3">
            <button onClick={() => window.history.state?.idx > 0 ? navigate(-1) : navigate("/profile")} className="p-2 -ml-2 hover:bg-gray-100 rounded-full transition">
              <ChevronLeft className="w-5 h-5 text-gray-700" />
            </button>
            <span className="text-gray-900">Luxe Points</span>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-5 pb-20 space-y-5">

        {/* Balance Card */}
        <div className={`bg-gradient-to-br ${currentLevel.color} rounded-2xl p-6 text-white shadow-md`}>
          <div className="flex items-start justify-between mb-4">
            <div>
              <p className="text-white/70 text-xs mb-1">Total Poin Kamu</p>
              <p className="text-4xl">{totalPoints.toLocaleString("id-ID")}</p>
              <p className="text-white/80 text-sm mt-0.5">Luxe Points</p>
            </div>
            <div className="text-right">
              <div className="bg-white/20 rounded-xl px-3 py-2 text-center">
                <Star className="w-4 h-4 text-white/90 mx-auto mb-0.5" />
                <p className="text-xs text-white/80">Level</p>
                <p className="text-sm">{currentLevel.name}</p>
              </div>
            </div>
          </div>

          {nextLevel && (
            <>
              <div className="flex justify-between text-xs text-white/70 mb-1.5">
                <span>{currentLevel.name}</span>
                <span>{nextLevel.name} ({(currentLevel.max - totalPoints).toLocaleString("id-ID")} poin lagi)</span>
              </div>
              <div className="h-2 bg-white/30 rounded-full overflow-hidden">
                <div
                  className="h-full bg-white rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(progress, 100)}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-white/50 mt-1">
                <span>{currentLevel.min.toLocaleString()}</span>
                <span>{currentLevel.max.toLocaleString()}</span>
              </div>
            </>
          )}

          {!nextLevel && (
            <div className="bg-white/20 rounded-xl px-4 py-2.5 text-center">
              <p className="text-sm text-white">🏆 Level Tertinggi — Luxe Elite!</p>
            </div>
          )}
        </div>

        {/* Level Roadmap */}
        <div className="bg-white rounded-2xl border border-gray-100 p-4">
          <p className="text-xs text-gray-400 uppercase tracking-wider mb-3">Level & Keuntungan</p>
          <div className="space-y-2">
            {LEVELS.slice(0, -1).map((lvl, i) => (
              <div key={lvl.name} className={`flex items-center gap-3 px-3 py-2.5 rounded-xl ${currentLevel.name === lvl.name ? "bg-amber-50 border border-amber-200" : "bg-gray-50"}`}>
                <div className={`w-8 h-8 rounded-full bg-gradient-to-br ${lvl.color} flex items-center justify-center shrink-0`}>
                  <span className="text-white text-xs">{i + 1}</span>
                </div>
                <div className="flex-1">
                  <p className={`text-sm ${currentLevel.name === lvl.name ? "text-amber-700" : "text-gray-700"}`}>{lvl.name}</p>
                  <p className="text-xs text-gray-400">{lvl.min.toLocaleString()} – {lvl.max.toLocaleString()} poin</p>
                </div>
                {currentLevel.name === lvl.name && (
                  <span className="text-[10px] bg-amber-500 text-white px-2 py-0.5 rounded-full shrink-0">Saat ini</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Redeem Points */}
        <div className="bg-white rounded-2xl border border-gray-100 p-4">
          <p className="text-xs text-gray-400 uppercase tracking-wider mb-3">Tukarkan Poin</p>
          <div className="grid grid-cols-2 gap-2">
            {REDEEM_OPTIONS.map(opt => (
              <button
                key={opt.label}
                disabled={totalPoints < opt.points}
                className={`flex flex-col items-center gap-2 p-4 rounded-2xl border transition ${
                  totalPoints >= opt.points
                    ? "border-amber-200 hover:bg-amber-50 active:bg-amber-100"
                    : "border-gray-100 opacity-50 cursor-not-allowed bg-gray-50"
                }`}
              >
                <span className="text-2xl">{opt.icon}</span>
                <p className="text-xs text-gray-900 text-center leading-tight">{opt.label}</p>
                <div className={`flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full ${totalPoints >= opt.points ? "bg-amber-100 text-amber-700" : "bg-gray-100 text-gray-400"}`}>
                  <Zap className="w-3 h-3" />
                  {opt.points.toLocaleString()} poin
                </div>
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-400 text-center mt-3">Penukaran poin diproses saat checkout</p>
        </div>

        {/* History */}
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100">
            <p className="text-xs text-gray-400 uppercase tracking-wider">Riwayat Poin</p>
          </div>
          <div className="divide-y divide-gray-50">
            {POINTS_HISTORY.map(h => (
              <div key={h.id} className="flex items-center gap-3 px-5 py-4">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${h.type === "earn" ? "bg-green-50" : "bg-red-50"}`}>
                  {h.type === "earn"
                    ? <Zap className="w-4 h-4 text-green-500" />
                    : <CreditCard className="w-4 h-4 text-red-400" />
                  }
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-800 line-clamp-1 leading-snug">{h.desc}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{h.date}</p>
                </div>
                <span className={`text-sm shrink-0 ${h.points > 0 ? "text-green-600" : "text-red-500"}`}>
                  {h.points > 0 ? "+" : ""}{h.points.toLocaleString("id-ID")}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* How to earn */}
        <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4">
          <p className="text-sm text-amber-900 mb-3">Cara Mendapatkan Poin</p>
          {[
            { icon: "🛒", text: "1 poin per Rp 1.000 transaksi" },
            { icon: "✍️", text: "50 poin untuk setiap ulasan yang ditulis" },
            { icon: "👥", text: "100 poin untuk setiap referral berhasil" },
            { icon: "🎂", text: "Bonus 200 poin di hari ulang tahunmu" },
          ].map(item => (
            <div key={item.text} className="flex items-center gap-2.5 py-1.5">
              <span className="text-base shrink-0">{item.icon}</span>
              <p className="text-xs text-amber-800">{item.text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}