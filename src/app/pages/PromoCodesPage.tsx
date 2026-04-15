import React, { useState } from "react";
import { useNavigate } from "react-router";
import { ChevronLeft, Tag, Copy, Check, Clock, AlertCircle, ChevronDown, ChevronUp } from "lucide-react";
import { PROMO_CODES, type PromoCode } from "../lib/promos";
import { copyText } from "../lib/clipboard";

// Group promos by promoGroup
const grouped = PROMO_CODES.reduce<Record<string, PromoCode[]>>((acc, p) => {
  if (!acc[p.promoGroup]) acc[p.promoGroup] = [];
  acc[p.promoGroup].push(p);
  return acc;
}, {});

const GROUP_ICONS: Record<string, string> = {
  "Pengguna Baru": "🎉",
  "Weekend Getaway": "🏕️",
  "Group Deals": "👥",
};

export function PromoCodesPage() {
  const navigate = useNavigate();
  const [copied, setCopied] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>(
    Object.keys(grouped).reduce((a, k) => ({ ...a, [k]: true }), {})
  );

  const handleCopy = (code: string) => {
    copyText(code);
    setCopied(code);
    setTimeout(() => setCopied(null), 2500);
  };

  const toggleGroup = (g: string) => setExpanded(v => ({ ...v, [g]: !v[g] }));

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="sticky top-16 z-30 bg-white border-b border-gray-100">
        <div className="max-w-2xl mx-auto px-4">
          <div className="flex items-center h-14 gap-3">
            <button onClick={() => window.history.state?.idx > 0 ? navigate(-1) : navigate("/profile")}
              className="p-2 -ml-2 hover:bg-gray-100 rounded-full transition">
              <ChevronLeft className="w-5 h-5 text-gray-700" />
            </button>
            <span className="text-gray-900">Kode Promo</span>
            <span className="ml-auto text-xs bg-amber-100 text-amber-700 px-2.5 py-1 rounded-full">
              {PROMO_CODES.length} kode aktif
            </span>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-5 pb-20 space-y-4">
        {/* Info banner */}
        <div className="flex items-start gap-2 bg-amber-50 border border-amber-100 rounded-2xl px-4 py-3">
          <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-700 leading-relaxed">
            Salin kode promo dan tempel saat checkout. Satu transaksi hanya bisa menggunakan satu kode promo.
          </p>
        </div>

        {/* Quick copy bar */}
        <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
          <p className="text-xs text-gray-400 uppercase tracking-wider mb-3">Kode Populer — Klik untuk salin</p>
          <div className="flex flex-wrap gap-2">
            {["LUXENEW20", "LUXEB1G1", "LUXEPRIVATE", "LUXEWEEKEND15", "LUXEGROUP25"].map(code => (
              <button
                key={code}
                onClick={() => handleCopy(code)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-mono transition ${
                  copied === code
                    ? "bg-green-50 border-green-300 text-green-700"
                    : "bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100"
                }`}
              >
                {copied === code ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                {code}
              </button>
            ))}
          </div>
        </div>

        {/* Grouped list */}
        {Object.entries(grouped).map(([group, promos]) => (
          <div key={group} className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
            {/* Group header */}
            <button
              onClick={() => toggleGroup(group)}
              className="w-full flex items-center gap-3 px-5 py-4 hover:bg-gray-50 transition border-b border-gray-100"
            >
              <span className="text-xl">{GROUP_ICONS[group] || "🏷️"}</span>
              <div className="flex-1 text-left">
                <p className="text-sm text-gray-900">{group}</p>
                <p className="text-xs text-gray-400">{promos.length} kode tersedia</p>
              </div>
              {expanded[group]
                ? <ChevronUp className="w-4 h-4 text-gray-400" />
                : <ChevronDown className="w-4 h-4 text-gray-400" />
              }
            </button>

            {/* Promo items */}
            {expanded[group] && (
              <div className="divide-y divide-gray-50">
                {promos.map(p => (
                  <PromoRow key={p.code} promo={p} copied={copied} onCopy={handleCopy} />
                ))}
              </div>
            )}
          </div>
        ))}

        {/* How to use */}
        <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
          <p className="text-xs text-gray-400 uppercase tracking-wider mb-3">Cara Penggunaan</p>
          {[
            { step: "1", text: "Tambahkan paket tour ke keranjang" },
            { step: "2", text: "Masuk ke halaman checkout" },
            { step: "3", text: "Tempel kode promo di kolom \"Kode Promo\"" },
            { step: "4", text: "Diskon otomatis terpotong dari total pembayaran" },
          ].map(s => (
            <div key={s.step} className="flex items-start gap-3 py-2">
              <div className="w-6 h-6 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center text-xs shrink-0 mt-0.5">
                {s.step}
              </div>
              <p className="text-sm text-gray-600 leading-relaxed">{s.text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function PromoRow({ promo, copied, onCopy }: {
  promo: PromoCode;
  copied: string | null;
  onCopy: (code: string) => void;
}) {
  const discLabel = promo.discountType === "percent"
    ? `${promo.discountValue}% OFF`
    : `Rp ${promo.discountValue.toLocaleString("id-ID")} OFF`;

  return (
    <div className="flex items-center gap-3 px-5 py-4 hover:bg-gray-50 transition">
      {/* Discount badge */}
      <div className="w-14 h-14 shrink-0 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex flex-col items-center justify-center text-white">
        <span className="text-xs leading-none mb-0.5">{promo.discountType === "percent" ? "%" : "Rp"}</span>
        <span className="text-sm leading-none">
          {promo.discountType === "percent" ? promo.discountValue : Math.round(promo.discountValue / 1000) + "rb"}
        </span>
        <span className="text-[9px] leading-none mt-0.5 text-white/80">OFF</span>
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <span className="text-sm font-mono text-gray-900 tracking-wide">{promo.code}</span>
          {promo.category && (
            <span className="text-[10px] bg-blue-50 text-blue-600 border border-blue-100 px-1.5 py-0.5 rounded-full shrink-0">
              {promo.category}
            </span>
          )}
        </div>
        <p className="text-xs text-gray-500 line-clamp-1">{promo.label}</p>
        <div className="flex items-center gap-3 mt-1">
          {promo.minPrice > 0 && (
            <span className="text-[10px] text-gray-400">Min. Rp {promo.minPrice.toLocaleString("id-ID")}</span>
          )}
          <span className="text-[10px] text-gray-400 flex items-center gap-0.5">
            <Clock className="w-2.5 h-2.5" /> {promo.period}
          </span>
        </div>
      </div>

      {/* Copy button */}
      <button
        onClick={() => onCopy(promo.code)}
        className={`flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl transition shrink-0 ${
          copied === promo.code
            ? "bg-green-100 text-green-700 border border-green-200"
            : "bg-amber-500 hover:bg-amber-600 text-white"
        }`}
      >
        {copied === promo.code
          ? <><Check className="w-3.5 h-3.5" /> Tersalin!</>
          : <><Copy className="w-3.5 h-3.5" /> Salin</>
        }
      </button>
    </div>
  );
}