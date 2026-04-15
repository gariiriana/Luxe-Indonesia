import React, { useState } from "react";
import { useNavigate } from "react-router";
import { ChevronLeft, Gift, Check, AlertCircle, Clock, Plus, RefreshCw } from "lucide-react";

const MOCK_GIFT_CARDS = [
  { code: "GC-2026-LUXE-A1B2", value: 500000, remaining: 350000, expiry: "31 Des 2026", active: true },
  { code: "GC-2026-VDAY-E5F6", value: 300000, remaining: 300000, expiry: "30 Jun 2026", active: true },
  { code: "GC-2025-XMAS-C3D4", value: 250000, remaining: 0, expiry: "31 Des 2025", active: false },
];

export function GiftCardsPage() {
  const navigate = useNavigate();
  const [inputCode, setInputCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [showRedeemForm, setShowRedeemForm] = useState(false);

  const totalActive = MOCK_GIFT_CARDS.filter(g => g.active && g.remaining > 0).reduce((s, g) => s + g.remaining, 0);

  const handleRedeem = async () => {
    if (!inputCode.trim()) return;
    setLoading(true);
    await new Promise(r => setTimeout(r, 1000)); // simulate
    if (inputCode.trim().toUpperCase() === "DEMO-GIFT-2026") {
      setMsg({ type: "success", text: "Gift card senilai Rp 500.000 berhasil ditambahkan ke akun kamu! 🎉" });
    } else {
      setMsg({ type: "error", text: "Kode gift card tidak ditemukan atau sudah digunakan." });
    }
    setLoading(false);
    setInputCode("");
    setShowRedeemForm(false);
    setTimeout(() => setMsg(null), 4000);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="sticky top-16 z-30 bg-white border-b border-gray-100">
        <div className="max-w-2xl mx-auto px-4">
          <div className="flex items-center h-14 gap-3">
            <button onClick={() => window.history.state?.idx > 0 ? navigate(-1) : navigate("/profile")} className="p-2 -ml-2 hover:bg-gray-100 rounded-full transition">
              <ChevronLeft className="w-5 h-5 text-gray-700" />
            </button>
            <span className="text-gray-900">Gift Cards</span>
            <button
              onClick={() => setShowRedeemForm(!showRedeemForm)}
              className="ml-auto flex items-center gap-1.5 text-xs bg-amber-500 hover:bg-amber-600 text-white px-3.5 py-2 rounded-full transition"
            >
              <Plus className="w-3.5 h-3.5" /> Tambah Kode
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-5 pb-20 space-y-4">

        {/* Feedback message */}
        {msg && (
          <div className={`flex items-start gap-2.5 px-4 py-3.5 rounded-2xl border ${
            msg.type === "success" ? "bg-green-50 border-green-100 text-green-700" : "bg-red-50 border-red-100 text-red-600"
          }`}>
            {msg.type === "success" ? <Check className="w-4 h-4 shrink-0 mt-0.5" /> : <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />}
            <p className="text-sm leading-relaxed">{msg.text}</p>
          </div>
        )}

        {/* Redeem form */}
        {showRedeemForm && (
          <div className="bg-white rounded-2xl border border-amber-200 p-5 shadow-sm">
            <p className="text-sm text-gray-900 mb-1">Masukkan Kode Gift Card</p>
            <p className="text-xs text-gray-500 mb-3">Kode biasanya terdapat di email atau kemasan hadiah</p>
            <div className="flex gap-2">
              <input
                value={inputCode}
                onChange={e => setInputCode(e.target.value.toUpperCase())}
                onKeyDown={e => e.key === "Enter" && handleRedeem()}
                placeholder="Contoh: GC-XXXX-XXXX-XXXX"
                className="flex-1 border border-gray-200 bg-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-amber-400 tracking-wider transition"
              />
              <button
                onClick={handleRedeem}
                disabled={!inputCode.trim() || loading}
                className="bg-amber-500 hover:bg-amber-600 disabled:bg-amber-200 text-white text-sm px-4 py-3 rounded-xl transition shrink-0 flex items-center gap-1.5"
              >
                {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : null}
                {loading ? "..." : "Pakai"}
              </button>
            </div>
            <p className="text-xs text-gray-400 mt-2">💡 Coba kode demo: <span className="font-mono text-amber-600 select-all">DEMO-GIFT-2026</span></p>
          </div>
        )}

        {/* Total balance */}
        {totalActive > 0 && (
          <div className="bg-gradient-to-r from-amber-400 to-amber-600 rounded-2xl p-5 text-white">
            <p className="text-white/70 text-xs mb-1">Total Saldo Gift Card</p>
            <p className="text-3xl">Rp {totalActive.toLocaleString("id-ID")}</p>
            <p className="text-white/80 text-sm mt-0.5">Dapat digunakan saat checkout</p>
          </div>
        )}

        {/* Active cards */}
        {MOCK_GIFT_CARDS.filter(g => g.active).length > 0 && (
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wider mb-3 px-1">Gift Card Saya</p>
            <div className="space-y-3">
              {MOCK_GIFT_CARDS.map(gc => (
                <GiftCardItem key={gc.code} gc={gc} />
              ))}
            </div>
          </div>
        )}

        {MOCK_GIFT_CARDS.length === 0 && !showRedeemForm && (
          <div className="py-20 flex flex-col items-center gap-4">
            <div className="w-20 h-20 bg-amber-50 rounded-full flex items-center justify-center">
              <Gift className="w-10 h-10 text-amber-300" />
            </div>
            <div className="text-center">
              <p className="text-gray-900 mb-1">Belum ada gift card</p>
              <p className="text-sm text-gray-500">Tambahkan kode gift card kamu di sini</p>
            </div>
            <button onClick={() => setShowRedeemForm(true)} className="bg-amber-500 hover:bg-amber-600 text-white px-6 py-2.5 rounded-full text-sm transition flex items-center gap-2">
              <Plus className="w-4 h-4" /> Tambah Gift Card
            </button>
          </div>
        )}

        {/* How to use */}
        <div className="bg-white rounded-2xl border border-gray-100 p-4">
          <p className="text-xs text-gray-400 uppercase tracking-wider mb-3">Cara Penggunaan</p>
          {[
            { step: "1", text: "Pilih paket wisata dan masukkan ke keranjang" },
            { step: "2", text: "Di halaman checkout, pilih metode pembayaran" },
            { step: "3", text: "Klik \"Gunakan Gift Card\" dan saldo akan otomatis terpotong" },
            { step: "4", text: "Sisa saldo gift card tetap tersimpan untuk transaksi berikutnya" },
          ].map(s => (
            <div key={s.step} className="flex items-start gap-3 py-2">
              <div className="w-6 h-6 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center text-xs shrink-0 mt-0.5">{s.step}</div>
              <p className="text-sm text-gray-600 leading-relaxed">{s.text}</p>
            </div>
          ))}
        </div>

        {/* Terms */}
        <div className="bg-gray-50 rounded-2xl border border-gray-100 p-4">
          <p className="text-xs text-gray-400 uppercase tracking-wider mb-2">Syarat & Ketentuan</p>
          <ul className="space-y-1.5">
            {[
              "Gift card tidak dapat diuangkan (non-refundable)",
              "Berlaku untuk semua paket wisata di platform",
              "Tidak dapat dikombinasikan dengan kode promo lainnya",
              "Saldo tidak kadaluarsa selama gift card masih aktif",
            ].map(t => (
              <li key={t} className="flex items-start gap-2 text-xs text-gray-500">
                <span className="text-gray-300 mt-0.5">•</span>{t}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function GiftCardItem({ gc }: { gc: typeof MOCK_GIFT_CARDS[0] }) {
  const percentage = gc.value > 0 ? (gc.remaining / gc.value) * 100 : 0;
  const isActive = gc.active && gc.remaining > 0;

  return (
    <div className={`bg-white rounded-2xl border overflow-hidden ${isActive ? "border-amber-200" : "border-gray-100 opacity-60"}`}
      style={{ boxShadow: isActive ? "0 2px 12px rgba(184,134,11,0.08)" : "none" }}>
      {/* Card visual */}
      <div className={`px-5 py-4 ${isActive ? "bg-gradient-to-r from-amber-50 to-orange-50" : "bg-gray-50"}`}>
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2">
            <Gift className={`w-5 h-5 ${isActive ? "text-amber-500" : "text-gray-400"}`} />
            <span className={`text-xs font-mono tracking-wider ${isActive ? "text-amber-700" : "text-gray-400"}`}>{gc.code}</span>
          </div>
          <span className={`text-[10px] px-2.5 py-0.5 rounded-full ${
            isActive ? "bg-green-100 text-green-600" :
            gc.remaining === 0 ? "bg-gray-200 text-gray-500" :
            "bg-red-100 text-red-500"
          }`}>
            {isActive ? "Aktif" : gc.remaining === 0 ? "Saldo Habis" : "Kadaluarsa"}
          </span>
        </div>

        <div className="flex items-end justify-between mb-3">
          <div>
            <p className="text-[10px] text-gray-400">Saldo Tersisa</p>
            <p className={`text-2xl ${isActive ? "text-amber-600" : "text-gray-400"}`}>
              Rp {gc.remaining.toLocaleString("id-ID")}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] text-gray-400">Nilai Awal</p>
            <p className="text-sm text-gray-500">Rp {gc.value.toLocaleString("id-ID")}</p>
          </div>
        </div>

        {isActive && (
          <div>
            <div className="h-2 bg-white/60 rounded-full overflow-hidden mb-1">
              <div
                className="h-full bg-amber-400 rounded-full transition-all"
                style={{ width: `${percentage}%` }}
              />
            </div>
            <p className="text-[10px] text-amber-600">{Math.round(percentage)}% saldo tersisa</p>
          </div>
        )}

        <p className="text-[10px] text-gray-400 mt-2 flex items-center gap-1">
          <Clock className="w-3 h-3" /> Berlaku s/d {gc.expiry}
        </p>
      </div>
    </div>
  );
}