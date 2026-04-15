import React, { useState, useMemo, useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { addDoc, collection, doc, getDoc } from "firebase/firestore";
import { db } from "../lib/firebase";
import { toast } from "sonner";
import {
  ArrowLeft, Check, Tag, X, MessageCircle,
  User, Phone, Mail, FileText, ChevronRight,
  ShoppingBag, Percent, Wallet, AlertCircle, Copy,
  Building2, Upload, ImageIcon, CheckCircle2,
  Star, Gift, MapPin,
} from "lucide-react";
import {
  PROMO_CODES,
  findPromo,
  calcDiscount as calcPromoDiscount,
  validatePromo,
  type PromoCode,
} from "../lib/promos";
import {
  getLuxePointsConfig,
  getUserLuxePoints,
  findGiftCard,
  useGiftCardBalance,
  type GiftCard as GiftCardType,
  type LuxePointsConfig,
} from "../lib/vendorPromos";

// CS WhatsApp number
const CS_WA = "6287711172386";

// ─── Bank Accounts ─────────────────────────────────────────────────────────────
const BANK_ACCOUNTS = [
  {
    bank: "Mandiri",
    number: "1310 0074 31390",
    name: "Alina Saidja Putri",
    color: "bg-yellow-50 border-yellow-200",
    textColor: "text-yellow-800",
    badgeColor: "bg-yellow-500",
  },
];

// ─── Build WhatsApp message ───────────────────────────────────────────────────
function buildWAMessage(params: {
  name: string; email: string; phone: string; notes: string;
  items: any[]; originalTotal: number; discountAmount: number;
  promoCode: string; promoLabel: string; finalTotal: number;
  orderId: string; hasProof: boolean;
}): string {
  const {
    name, email, phone, notes, items,
    originalTotal, discountAmount, promoCode, promoLabel,
    finalTotal, orderId, hasProof,
  } = params;

  const itemLines = items.map((item, i) => (
    `   ${i + 1}. *${item.tourTitle}*\n` +
    `      📂 Kategori : ${item.category || "-"}\n` +
    `      📅 Tanggal  : ${item.date}\n` +
    `      👥 Peserta  : ${item.participants} orang\n` +
    (item.pickupPoint ? `      📍 Titik Jemput: ${item.pickupPoint}\n` : "") +
    `      💵 Harga/org: Rp ${item.price.toLocaleString("id-ID")}\n` +
    `      💰 Subtotal : Rp ${(item.price * item.participants).toLocaleString("id-ID")}`
  )).join("\n\n");

  const promoLine = discountAmount > 0
    ? `   🏷️ Kode Promo (${promoCode}) — ${promoLabel}: *-Rp ${discountAmount.toLocaleString("id-ID")}*\n`
    : "";

  const notesLine = notes.trim() ? `\n📝 *CATATAN TAMBAHAN:*\n   ${notes.trim()}\n` : "";
  const proofLine = hasProof
    ? `\n📎 *Bukti transfer sudah saya lampirkan di chat ini.*\n`
    : `\n⚠️ *Bukti transfer akan saya kirimkan segera.*\n`;

  return encodeURIComponent(
    `Halo *Indonesia Luxe Travel*! 🌟\n\n` +
    `Saya ingin melakukan pemesanan dengan detail berikut:\n\n` +
    `━━━━━━━━━━━━━━━━━━━━━━\n` +
    `👤 *DATA PEMESAN*\n` +
    `   Nama    : ${name}\n` +
    `   Email   : ${email}\n` +
    `   WhatsApp: ${phone}\n\n` +
    `━━━━━━━━━━━━━━━━━━━━━━\n` +
    `🎯 *DETAIL PESANAN (${items.length} paket)*\n\n` +
    `${itemLines}\n\n` +
    `━━━━━━━━━━━━━━━━━━━━━━\n` +
    `💳 *DETAIL TRANSAKSI*\n` +
    `   Subtotal           : Rp ${originalTotal.toLocaleString("id-ID")}\n` +
    promoLine +
    `   *Total Pembayaran  : Rp ${finalTotal.toLocaleString("id-ID")}*\n\n` +
    `━━━━━━━━━━━━━━━━━━━━━━\n` +
    notesLine +
    proofLine +
    `🔖 *No. Order: ${orderId}*\n\n` +
    `Mohon konfirmasi ketersediaan dan pembayaran. Terima kasih! 🙏`
  );
}

// ─── Step Indicator ───────────────────────────────────────────────────────────
function StepBar({ step, labels }: { step: number; labels: string[] }) {
  return (
    <div className="flex items-center justify-center mb-8 gap-0">
      {labels.map((label, i) => (
        <div key={label} className="flex items-center">
          <div className="flex flex-col items-center gap-1">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm transition-all ${
              step > i + 1 ? "bg-green-500 text-white" :
              step === i + 1 ? "bg-amber-500 text-white shadow-md" :
              "bg-gray-200 text-gray-500"
            }`}>
              {step > i + 1 ? <Check className="w-4 h-4" /> : i + 1}
            </div>
            <span className={`text-xs hidden sm:block ${step === i + 1 ? "text-amber-600" : "text-gray-400"}`}>{label}</span>
          </div>
          {i < 2 && <div className={`w-12 md:w-20 h-0.5 mx-1 mb-4 transition-colors ${step > i + 1 ? "bg-green-400" : "bg-gray-200"}`} />}
        </div>
      ))}
    </div>
  );
}

function SectionTitle({ icon: Icon, title }: { icon: React.ElementType; title: string }) {
  return (
    <div className="flex items-center gap-2 mb-4">
      <div className="w-8 h-8 bg-amber-50 rounded-lg flex items-center justify-center">
        <Icon className="w-4 h-4 text-amber-500" />
      </div>
      <h3 className="text-gray-900">{title}</h3>
    </div>
  );
}

const inputCls = "w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100 transition bg-white";

// ─── Promo Hint List ─────────────────────────────────────────────────────────
function PromoHintList({ onSelect }: { onSelect: (code: string) => void }) {
  const { lang, t } = useLanguage();
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? PROMO_CODES : PROMO_CODES.slice(0, 4);
  return (
    <div className="mt-3 border border-dashed border-amber-200 rounded-xl p-3 bg-amber-50/40">
      <p className="text-xs text-amber-700 mb-2">{t("checkout.promoHint")}</p>
      <div className="flex flex-wrap gap-1.5">
        {visible.map(p => (
          <button
            key={p.code}
            onClick={() => onSelect(p.code)}
            className="group flex items-center gap-1.5 bg-white border border-amber-200 hover:border-amber-400 hover:bg-amber-50 rounded-lg px-2.5 py-1 transition"
            title={`${p.label} · ${p.period}`}
          >
            <Tag className="w-3 h-3 text-amber-400 group-hover:text-amber-600" />
            <span className="text-xs text-amber-700 font-mono">{p.code}</span>
            <Copy className="w-2.5 h-2.5 text-amber-300 group-hover:text-amber-500" />
          </button>
        ))}
        {!showAll && PROMO_CODES.length > 4 && (
          <button
            onClick={() => setShowAll(true)}
            className="text-xs text-amber-600 hover:text-amber-700 underline underline-offset-2 px-1"
          >
            +{PROMO_CODES.length - 4} {lang === "id" ? "lainnya" : "more"}
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export function CheckoutPage() {
  const { items: rawItems, totalPrice, clearCart } = useCart();
  const items = rawItems || [];
  const { currentUser, userProfile } = useAuth();
  const { t, lang } = useLanguage();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);

  // Step 1 fields
  const [contactName,  setContactName]  = useState(userProfile?.displayName || "");
  const [contactPhone, setContactPhone] = useState((userProfile as any)?.phone || "");
  const [contactEmail, setContactEmail] = useState(userProfile?.email || "");
  const [notes,        setNotes]        = useState("");

  // Payment proof
  const [paymentProof,        setPaymentProof]        = useState<File | null>(null);
  const [paymentProofPreview, setPaymentProofPreview] = useState<string>("");
  const [isDragging,          setIsDragging]          = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Promo
  const [promoInput,   setPromoInput]   = useState("");
  const [appliedPromo, setAppliedPromo] = useState<PromoCode | null>(null);
  const [promoError,   setPromoError]   = useState("");
  const [promoSuccess, setPromoSuccess] = useState("");
  const [showHints,    setShowHints]    = useState(false);

  // Luxe Points
  const [pointsConfig] = useState<LuxePointsConfig>(() => getLuxePointsConfig());
  const [userPoints, setUserPoints] = useState(0);
  const [pointsToRedeem, setPointsToRedeem] = useState(0);
  const [pointsApplied, setPointsApplied] = useState(false);

  // Gift Card
  const [giftCardInput, setGiftCardInput] = useState("");
  const [appliedGiftCard, setAppliedGiftCard] = useState<GiftCardType | null>(null);
  const [giftCardError, setGiftCardError] = useState("");
  const [giftCardAmount, setGiftCardAmount] = useState(0);

  // Titik Jemput per cart item (index → value)
  const [pickupInputs, setPickupInputs] = useState<Record<number, string>>({});

  // pickupPoints dari Firestore, keyed by tourId
  const [tourPickupMap, setTourPickupMap] = useState<Record<string, string[]>>({});

  // Submission
  const [submitting,    setSubmitting]    = useState(false);
  const [orderId,       setOrderId]       = useState("");
  const [savedTotal,    setSavedTotal]    = useState(0);
  const [savedDiscount, setSavedDiscount] = useState(0);

  // Load user points
  useEffect(() => {
    if (currentUser?.uid) {
      setUserPoints(getUserLuxePoints(currentUser.uid));
    }
  }, [currentUser?.uid]);

  // Init pickup inputs dari cart items
  useEffect(() => {
    const init: Record<number, string> = {};
    items.forEach((item, i) => {
      init[i] = item.pickupPoint || "";
    });
    setPickupInputs(init);
  }, [items.length]);

  // Fetch pickupPoints dari Firestore untuk setiap tour di cart
  useEffect(() => {
    if (!items.length) return;
    const uniqueIds = [...new Set(items.map((it) => it.tourId))];
    Promise.all(
      uniqueIds.map(async (tourId) => {
        try {
          const snap = await getDoc(doc(db, "tours", tourId));
          if (snap.exists()) {
            const pts: string[] = (snap.data().pickupPoints || []).filter(Boolean);
            return { tourId, pts };
          }
        } catch (_) {}
        return { tourId, pts: [] };
      })
    ).then((results) => {
      const map: Record<string, string[]> = {};
      results.forEach(({ tourId, pts }) => { map[tourId] = pts; });
      setTourPickupMap(map);
    });
  }, [items.length]);

  // ── Promo Calculation ──
  const discountAmount = useMemo(() => {
    if (!appliedPromo) return 0;
    return calcPromoDiscount(appliedPromo, totalPrice);
  }, [appliedPromo, totalPrice]);

  // Points discount
  const pointsDiscount = useMemo(() => {
    if (!pointsApplied || pointsToRedeem <= 0) return 0;
    const pointValue = pointsToRedeem * pointsConfig.redeemRate;
    const afterPromo = totalPrice - discountAmount;
    const maxPointDiscount = Math.floor(afterPromo * pointsConfig.maxRedeemPercent / 100);
    return Math.min(pointValue, maxPointDiscount, afterPromo);
  }, [pointsApplied, pointsToRedeem, pointsConfig, totalPrice, discountAmount]);

  const finalTotal = Math.max(0, totalPrice - discountAmount - pointsDiscount - giftCardAmount);

  // ── Handle file upload ──
  const handleFileSelect = (file: File) => {
    if (!file.type.startsWith("image/") && file.type !== "application/pdf") {
      toast.error(lang === "id" ? "File harus berupa gambar (JPG, PNG) atau PDF." : "File must be an image (JPG, PNG) or PDF.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error(t("checkout.fileTooLarge"));
      return;
    }
    setPaymentProof(file);
    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = (e) => setPaymentProofPreview(e.target?.result as string);
      reader.readAsDataURL(file);
    } else {
      setPaymentProofPreview("pdf");
    }
    toast.success(lang === "id" ? "Bukti transfer berhasil diupload!" : "Payment proof uploaded!");
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileSelect(file);
  };

  // ── Copy account number ──
  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text.replace(/\s/g, "")).then(() => {
      toast.success(`${label} ${lang === "id" ? "disalin!" : "copied!"}`);
    });
  };

  // ── Apply Promo ──
  const doApplyPromo = (code: string) => {
    setPromoError("");
    setPromoSuccess("");
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) { setPromoError(lang === "id" ? "Masukkan kode promo terlebih dahulu." : "Please enter a promo code first."); return; }

    const promo = findPromo(trimmed);
    if (!promo) { setPromoError(lang === "id" ? "Kode promo tidak ditemukan atau sudah kadaluarsa." : "Promo code not found or has expired."); return; }

    const cartCategories = items.map(i => i.category || "");
    const anyMatch = !promo.category || cartCategories.some(c => c === promo.category) || cartCategories.includes("");

    const result = validatePromo(promo, totalPrice, anyMatch ? undefined : cartCategories[0]);
    if (!result.valid) { setPromoError(result.error || (lang === "id" ? "Kode tidak valid." : "Invalid code.")); return; }

    setAppliedPromo(promo);
    const disc = calcPromoDiscount(promo, totalPrice);
    setPromoSuccess(`✅ Promo "${trimmed}" ${lang === "id" ? "diterapkan! Hemat" : "applied! Save"} Rp ${disc.toLocaleString("id-ID")}`);
    setShowHints(false);
    setPromoInput("");
  };

  const handleApplyPromo  = () => doApplyPromo(promoInput);
  const handleSelectHint  = (code: string) => { setPromoInput(code); doApplyPromo(code); };
  const handleRemovePromo = () => { setAppliedPromo(null); setPromoError(""); setPromoSuccess(""); };

  // ── Luxe Points ──
  const handleApplyPoints = () => {
    if (pointsToRedeem < pointsConfig.minRedeem) {
      toast.error(`Minimum redeem ${pointsConfig.minRedeem} ${lang === "id" ? "poin." : "points."}`);
      return;
    }
    if (pointsToRedeem > userPoints) {
      toast.error(lang === "id" ? "Poin tidak mencukupi." : "Insufficient points.");
      return;
    }
    setPointsApplied(true);
    toast.success(`${pointsToRedeem} Luxe Points ${lang === "id" ? "diterapkan!" : "applied!"}`);
  };

  const handleRemovePoints = () => {
    setPointsApplied(false);
    setPointsToRedeem(0);
  };

  // ── Gift Card ──
  const handleApplyGiftCard = () => {
    setGiftCardError("");
    const code = giftCardInput.trim().toUpperCase();
    if (!code) { setGiftCardError(lang === "id" ? "Masukkan kode gift card." : "Please enter a gift card code."); return; }
    const card = findGiftCard(code);
    if (!card) { setGiftCardError(lang === "id" ? "Kode gift card tidak ditemukan, tidak valid, sudah habis kuota, atau sudah kadaluarsa." : "Gift card not found, invalid, quota exhausted, or expired."); return; }
    const afterPromoAndPoints = totalPrice - discountAmount - pointsDiscount;
    const useAmount = Math.min(card.initialValue, afterPromoAndPoints);
    setAppliedGiftCard(card);
    setGiftCardAmount(useAmount);
    setGiftCardInput("");
    const remaining = card.maxUsage - card.usageCount - 1;
    toast.success(`Gift card ${lang === "id" ? "diterapkan! Potongan" : "applied! Discount"} Rp ${useAmount.toLocaleString("id-ID")}${remaining > 0 ? ` · Sisa kuota: ${remaining}x` : ` · Kuota habis setelah ini`}`);
  };

  const handleRemoveGiftCard = () => {
    setAppliedGiftCard(null);
    setGiftCardAmount(0);
    setGiftCardError("");
  };

  // ── Go to step 2 ──
  const handleGoToSummary = () => {
    if (!contactName.trim())  { toast.error(lang === "id" ? "Nama lengkap wajib diisi." : "Full name is required."); return; }
    if (!contactPhone.trim()) { toast.error(lang === "id" ? "Nomor WhatsApp wajib diisi." : "WhatsApp number is required."); return; }
    if (!contactEmail.trim()) { toast.error(lang === "id" ? "Email wajib diisi." : "Email is required."); return; }

    // Validasi titik jemput: wajib pilih jika opts tersedia (non-private); private tour opsional
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const isPrivate = item.category === "Private Tour";
      if (isPrivate) continue;
      const opts = (
        (item.pickupPoints && item.pickupPoints.length > 0)
          ? item.pickupPoints
          : (tourPickupMap[item.tourId] || [])
      ).filter(Boolean);
      // Hanya wajib jika ada opsi pickup tersedia
      if (opts.length > 0 && !(pickupInputs[i] || "").trim()) {
        toast.error(`Pilih titik jemput untuk paket "${item.tourTitle}"`);
        return;
      }
    }

    if (!paymentProof) {
      toast.warning(t("checkout.proofNotUploadedWarn"), { duration: 3000 });
    }
    setStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // ── Confirm → Firestore + WA ──
  const handleConfirmAndOpenWA = async () => {
    setSubmitting(true);
    let newOrderId = "";
    try {
      const orderData = {
        userId: currentUser?.uid || "guest",
        userName: contactName,
        userEmail: contactEmail,
        userPhone: contactPhone,
        notes,
        promoCode: appliedPromo?.code || null,
        discountAmount,
        originalTotal: totalPrice,
        finalTotal,
        hasPaymentProof: !!paymentProof,
        paymentProofName: paymentProof?.name || null,
        items: items.map((item, idx) => ({
          tourId: item.tourId,
          tourTitle: item.tourTitle,
          tourImage: item.tourImage,
          price: item.price,
          date: item.date,
          participants: item.participants,
          vendorId: item.vendorId,
          vendorName: item.vendorName,
          category: item.category,
          pickupPoint: pickupInputs[idx] || item.pickupPoint || null,
          subtotal: item.price * item.participants,
        })),
        paymentStatus: paymentProof ? "proof_uploaded" : "pending",
        orderStatus: "waiting_confirmation",
        createdAt: new Date().toISOString(),
      };

      try {
        const docRef = await addDoc(collection(db, "orders"), orderData);
        newOrderId = docRef.id;
      } catch {
        newOrderId = "ORD-" + Date.now().toString(36).toUpperCase();
        try {
          const existing = JSON.parse(localStorage.getItem("iluxe_orders") || "[]");
          existing.push({ id: newOrderId, ...orderData });
          localStorage.setItem("iluxe_orders", JSON.stringify(existing));
        } catch {}
      }

      setOrderId(newOrderId);
      setSavedTotal(totalPrice);
      setSavedDiscount(discountAmount);

      // ── Deduct gift card balance ──
      if (appliedGiftCard && giftCardAmount > 0) {
        useGiftCardBalance(appliedGiftCard.id, giftCardAmount);
      }

      clearCart();
      setStep(3);

      const waText = buildWAMessage({
        name: contactName, email: contactEmail, phone: contactPhone, notes,
        items, originalTotal: totalPrice, discountAmount,
        promoCode: appliedPromo?.code || "",
        promoLabel: appliedPromo?.label || "",
        finalTotal, orderId: newOrderId,
        hasProof: !!paymentProof,
      });

      setTimeout(() => window.open(`https://wa.me/${CS_WA}?text=${waText}`, "_blank"), 600);
      toast.success(lang === "id" ? "Pesanan berhasil! Mengarahkan ke WhatsApp CS…" : "Order successful! Redirecting to CS WhatsApp…");
    } catch {
      toast.error(t("checkout.orderFailed"));
    }
    setSubmitting(false);
  };

  // ── Guard ──
  useEffect(() => {
    if (items.length === 0 && step !== 3) navigate("/cart");
  }, [items.length, step, navigate]);

  if (items.length === 0 && step !== 3) return null;

  const step3FinalTotal = Math.max(0, savedTotal - savedDiscount);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto px-4 py-8">
        <StepBar step={step} labels={[t("checkout.step1Label"), t("checkout.step2Label"), t("checkout.step3Label")]} />

        {/* ═══ STEP 1 ════════════════════════════════════════════════════════ */}
        {step === 1 && (
          <div className="space-y-4">
            <button onClick={() => navigate("/cart")}
              className="flex items-center gap-1.5 text-gray-500 hover:text-gray-700 text-sm transition mb-2">
              <ArrowLeft className="w-4 h-4" /> {t("checkout.backToCart")}
            </button>

            {/* ── Data Pemesan ─────────────────────────────────────────────── */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <SectionTitle icon={User} title={t("checkout.bookerData")} />
              <div className="space-y-4">
                <div>
                  <label className="text-sm text-gray-600 block mb-1.5">{t("checkout.fullName")} <span className="text-red-400">*</span></label>
                  <input type="text" value={contactName} onChange={e => setContactName(e.target.value)}
                    placeholder={t("checkout.fullNamePlaceholder")} className={inputCls} />
                </div>
                <div>
                  <label className="text-sm text-gray-600 block mb-1.5">{t("checkout.email")} <span className="text-red-400">*</span></label>
                  <input type="email" value={contactEmail} onChange={e => setContactEmail(e.target.value)}
                    placeholder="email@contoh.com" className={inputCls} />
                </div>
                <div>
                  <label className="text-sm text-gray-600 block mb-1.5">{t("checkout.whatsApp")} <span className="text-red-400">*</span></label>
                  <div className="flex gap-2">
                    <span className="flex items-center px-3 border border-gray-200 rounded-xl bg-gray-50 text-sm text-gray-500 shrink-0">+62</span>
                    <input type="tel" value={contactPhone} onChange={e => setContactPhone(e.target.value)}
                      placeholder="8xxxxxxxxxx" className={inputCls} />
                  </div>
                  <p className="text-xs text-gray-400 mt-1">{t("checkout.whatsAppHint")}</p>
                </div>
                <div>
                  <label className="text-sm text-gray-600 block mb-1.5">{t("checkout.notes")}</label>
                  <textarea value={notes} onChange={e => setNotes(e.target.value)}
                    placeholder={t("checkout.notesPlaceholder")}
                    className={`${inputCls} resize-none`} rows={3} />
                </div>
              </div>
            </div>

            {/* ── Titik Jemput — Private Tour: text input; Non-private: dropdown SELALU tampil ── */}
            {items.length > 0 && (
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-blue-100">
                <SectionTitle icon={MapPin} title="Titik Jemput / Kumpul" />
                <div className="space-y-5">
                  {items.map((item, i) => {
                    const isPrivate = item.category === "Private Tour";
                    const opts = (
                      (item.pickupPoints && item.pickupPoints.length > 0)
                        ? item.pickupPoints
                        : (tourPickupMap[item.tourId] || [])
                    ).filter(Boolean);

                    const val = pickupInputs[i] ?? (item.pickupPoint || "");
                    return (
                      <div key={i} className="space-y-2">
                        {items.length > 1 && (
                          <div className="flex items-center gap-2 mb-1">
                            <div className="w-5 h-5 rounded-full bg-blue-500 text-white text-[10px] flex items-center justify-center shrink-0">{i + 1}</div>
                            <p className="text-xs text-gray-600 truncate">{item.tourTitle}</p>
                          </div>
                        )}

                        {isPrivate ? (
                          /* ── Private Tour: tulis bebas ── */
                          <div className="relative">
                            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-400 pointer-events-none" />
                            <input
                              type="text"
                              value={val}
                              onChange={(e) => setPickupInputs(prev => ({ ...prev, [i]: e.target.value }))}
                              placeholder="Tulis lokasi jemput Anda, contoh: Bandara Ngurah Rai T2, Hotel Kuta..."
                              className="w-full border border-blue-200 rounded-xl pl-9 pr-4 py-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition bg-white placeholder:text-gray-400"
                            />
                          </div>
                        ) : (
                          /* ── Non-private: SELALU tampil dropdown, meski opts kosong ── */
                          <div className="relative">
                            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-400 pointer-events-none z-10" />
                            <select
                              value={val}
                              onChange={(e) => setPickupInputs(prev => ({ ...prev, [i]: e.target.value }))}
                              className={`w-full border rounded-xl pl-9 pr-4 py-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition bg-white appearance-none cursor-pointer ${!val ? "border-blue-200 text-gray-400" : "border-blue-400 text-gray-800"}`}
                            >
                              <option value="">— Pilih titik jemput —</option>
                              {opts.map((pt, j) => (
                                <option key={j} value={pt}>{pt}</option>
                              ))}
                            </select>
                            <svg className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                            {opts.length === 0 && (
                              <p className="text-[11px] text-blue-400 mt-1.5 pl-1 flex items-center gap-1">
                                <svg className="w-3 h-3 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                Titik jemput akan dikonfirmasi CS via WhatsApp setelah booking
                              </p>
                            )}
                          </div>
                        )}

                        {val && (
                          <p className="text-[11px] text-blue-600 flex items-center gap-1 pl-1">
                            <Check className="w-3 h-3" /> Titik jemput: <span className="font-medium">{val.split(" - ")[0]}</span>
                          </p>
                        )}
                      </div>
                    );
                  })}
                  <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 flex items-start gap-2.5">
                    <span className="text-base shrink-0">🚐</span>
                    <p className="text-xs text-blue-600 leading-relaxed">
                      <span className="font-medium">Layanan titik jemput</span> — CS kami akan menghubungi Anda via WhatsApp untuk konfirmasi jadwal penjemputan setelah pembayaran diverifikasi.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* ── Informasi Rekening Transfer ───────────────────────────────── */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <SectionTitle icon={Building2} title={t("checkout.transferInfo")} />
              <p className="text-xs text-gray-500 mb-4">{t("checkout.transferHint")}</p>

              <div className="space-y-3">
                {BANK_ACCOUNTS.map((acc) => (
                  <div key={acc.bank} className={`border rounded-xl p-4 ${acc.color}`}>
                    <div className="flex items-center gap-2 mb-2.5">
                      <span className={`text-[11px] px-2.5 py-0.5 rounded-full text-white ${acc.badgeColor}`}>
                        Bank {acc.bank}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className={`text-xl tracking-widest font-mono ${acc.textColor}`}>{acc.number}</p>
                        <p className="text-xs text-gray-500 mt-0.5">a.n. <span className="text-gray-700">{acc.name}</span></p>
                      </div>
                      <button
                        onClick={() => copyToClipboard(acc.number, `No. Rek ${acc.bank}`)}
                        className={`shrink-0 flex items-center gap-1.5 text-xs ${acc.textColor} bg-white/70 hover:bg-white border border-current/20 rounded-lg px-3 py-1.5 transition`}
                      >
                        <Copy className="w-3.5 h-3.5" />
                        {t("checkout.copy")}
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-3 bg-amber-50 border border-amber-100 rounded-xl px-4 py-3 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-700 leading-relaxed">{t("checkout.transferWarning")}</p>
              </div>
            </div>

            {/* ── Upload Bukti Transfer ─────────────────────────────────────── */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <SectionTitle icon={Upload} title={t("checkout.uploadProof")} />

              {paymentProof ? (
                /* Uploaded state */
                <div className="space-y-3">
                  <div className="relative rounded-xl overflow-hidden border border-green-200 bg-green-50">
                    {paymentProofPreview === "pdf" ? (
                      <div className="flex items-center gap-3 p-4">
                        <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center shrink-0">
                          <FileText className="w-5 h-5 text-red-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-gray-900 truncate">{paymentProof.name}</p>
                          <p className="text-xs text-gray-400">{(paymentProof.size / 1024).toFixed(0)} KB · PDF</p>
                        </div>
                      </div>
                    ) : (
                      <img
                        src={paymentProofPreview}
                        alt="Bukti Transfer"
                        className="w-full max-h-64 object-contain"
                      />
                    )}
                    <div className="absolute top-2 right-2 bg-green-500 text-white rounded-full p-1">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-green-600 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      {t("checkout.proofReadyMsg")}
                    </p>
                    <button
                      onClick={() => { setPaymentProof(null); setPaymentProofPreview(""); }}
                      className="text-xs text-red-400 hover:text-red-600 transition flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" /> {t("checkout.change")}
                    </button>
                  </div>
                </div>
              ) : (
                /* Drop zone */
                <div>
                  <div
                    onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition select-none ${
                      isDragging
                        ? "border-amber-400 bg-amber-50"
                        : "border-gray-200 hover:border-amber-300 hover:bg-amber-50/30"
                    }`}
                  >
                    <div className="w-14 h-14 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-3">
                      <ImageIcon className="w-7 h-7 text-amber-400" />
                    </div>
                    <p className="text-sm text-gray-700 mb-1">{t("checkout.dragDropOrSelect")}</p>
                    <p className="text-xs text-gray-400">{t("checkout.fileFormat")}</p>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,application/pdf"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileSelect(file);
                    }}
                  />
                  <p className="text-xs text-gray-400 text-center mt-2">{t("checkout.uploadOptional")}</p>
                </div>
              )}
            </div>

            {/* ── Ringkasan Pesanan ��────────────────────────────────────────── */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <SectionTitle icon={ShoppingBag} title={`${t("checkout.orderSummary")} (${items.length} ${lang === "id" ? "paket" : "packages"})`} />
              <div className="space-y-3">
                {items.map((item, i) => (
                  <div key={i} className="flex gap-3 p-3 bg-gray-50 rounded-xl">
                    {item.tourImage && (
                      <img src={item.tourImage} alt={item.tourTitle}
                        className="w-16 h-16 object-cover rounded-lg shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-900 line-clamp-2 leading-snug mb-1">{item.tourTitle}</p>
                      <p className="text-xs text-gray-500">📅 {item.date} · 👥 {item.participants} {lang === "id" ? "orang" : "pax"}</p>
                      {item.pickupPoint && (
                        <p className="text-xs text-blue-600 mt-0.5">📍 {item.pickupPoint}</p>
                      )}
                      {item.category && (
                        <span className="text-[10px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full mt-1 inline-block">
                          {item.category}
                        </span>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm text-amber-600">Rp {(item.price * item.participants).toLocaleString("id-ID")}</p>
                      <p className="text-xs text-gray-400">Rp {item.price.toLocaleString("id-ID")}/{t("checkout.persons")}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ── Kode Promo ───────────────────────────────────────────────── */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <SectionTitle icon={Tag} title={t("checkout.promoCode")} />
              {appliedPromo ? (
                <div className="flex items-center gap-3 bg-green-50 border border-green-200 rounded-xl px-4 py-3">
                  <Check className="w-5 h-5 text-green-500 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-green-800 font-mono">{appliedPromo.code}</p>
                    <p className="text-xs text-green-600 mt-0.5">{appliedPromo.label}</p>
                    <p className="text-xs text-green-700 mt-0.5">
                      {t("checkout.youSave")} <span className="text-green-800">Rp {discountAmount.toLocaleString("id-ID")}</span>
                    </p>
                  </div>
                  <button onClick={handleRemovePromo}
                    className="p-1.5 hover:bg-green-100 rounded-full transition shrink-0">
                    <X className="w-4 h-4 text-green-600" />
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={promoInput}
                      onChange={e => { setPromoInput(e.target.value.toUpperCase()); setPromoError(""); setPromoSuccess(""); }}
                      onKeyDown={e => e.key === "Enter" && handleApplyPromo()}
                      onFocus={() => setShowHints(true)}
                      placeholder={lang === "id" ? "Masukkan kode promo (cth: LUXENEW20)" : "Enter promo code (e.g. LUXENEW20)"}
                      className={`${inputCls} flex-1 font-mono placeholder:font-sans tracking-wider`}
                    />
                    <button
                      onClick={handleApplyPromo}
                      disabled={!promoInput.trim()}
                      className="bg-amber-500 hover:bg-amber-600 disabled:bg-amber-200 text-white text-sm px-5 py-3 rounded-xl transition shrink-0"
                    >
                      {t("checkout.use")}
                    </button>
                  </div>
                  {promoError && (
                    <div className="flex items-center gap-2 text-red-600 bg-red-50 border border-red-100 px-3 py-2.5 rounded-xl text-xs">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {promoError}
                    </div>
                  )}
                  {promoSuccess && (
                    <div className="flex items-center gap-2 text-green-700 bg-green-50 border border-green-100 px-3 py-2.5 rounded-xl text-xs">
                      <Check className="w-3.5 h-3.5 shrink-0" /> {promoSuccess}
                    </div>
                  )}
                  <button
                    onClick={() => setShowHints(v => !v)}
                    className="text-xs text-amber-600 hover:text-amber-700 flex items-center gap-1 transition"
                  >
                    <Tag className="w-3 h-3" />
                    {showHints ? t("checkout.hidePromos") : t("checkout.showPromos")}
                  </button>
                  {showHints && <PromoHintList onSelect={handleSelectHint} />}
                </div>
              )}
            </div>

            {/* ── Luxe Points ──────────────────────────────────────────────── */}
            {pointsConfig.enabled && currentUser && (
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                <SectionTitle icon={Star} title="Luxe Points" />
                {pointsApplied ? (
                  <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
                    <Star className="w-5 h-5 text-amber-500 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-amber-800">{pointsToRedeem} poin digunakan</p>
                      <p className="text-xs text-amber-600 mt-0.5">
                        Potongan <span className="text-amber-800">Rp {pointsDiscount.toLocaleString("id-ID")}</span>
                      </p>
                    </div>
                    <button onClick={handleRemovePoints}
                      className="p-1.5 hover:bg-amber-100 rounded-full transition shrink-0">
                      <X className="w-4 h-4 text-amber-600" />
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl px-4 py-3 border border-amber-100">
                      <div>
                        <p className="text-xs text-gray-500">Saldo poin Anda</p>
                        <p className="text-amber-700">{userPoints.toLocaleString("id-ID")} <span className="text-xs">poin</span></p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-gray-500">Nilai tukar</p>
                        <p className="text-xs text-gray-700">1 poin = Rp {pointsConfig.redeemRate.toLocaleString("id-ID")}</p>
                      </div>
                    </div>
                    {userPoints >= pointsConfig.minRedeem ? (
                      <div className="flex gap-2">
                        <div className="flex-1 relative">
                          <input
                            type="number"
                            value={pointsToRedeem || ""}
                            onChange={(e) => setPointsToRedeem(Math.min(Number(e.target.value), userPoints))}
                            placeholder={`Min. ${pointsConfig.minRedeem} poin`}
                            className={`${inputCls} pr-16`}
                          />
                          <button
                            onClick={() => {
                              const afterPromo = totalPrice - discountAmount;
                              const maxPointDiscount = Math.floor(afterPromo * pointsConfig.maxRedeemPercent / 100);
                              const maxPoints = Math.min(userPoints, Math.floor(maxPointDiscount / pointsConfig.redeemRate));
                              setPointsToRedeem(maxPoints);
                            }}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] text-amber-600 hover:text-amber-700 bg-amber-50 px-2 py-1 rounded-lg transition"
                          >
                            Maks
                          </button>
                        </div>
                        <button
                          onClick={handleApplyPoints}
                          disabled={pointsToRedeem < pointsConfig.minRedeem}
                          className="bg-amber-500 hover:bg-amber-600 disabled:bg-amber-200 text-white text-sm px-5 py-3 rounded-xl transition shrink-0"
                        >
                          Pakai
                        </button>
                      </div>
                    ) : (
                      <p className="text-xs text-gray-400">Minimum {pointsConfig.minRedeem} poin untuk redeem.</p>
                    )}
                    <p className="text-[11px] text-gray-400">Maks. {pointsConfig.maxRedeemPercent}% dari total bisa dibayar dengan poin</p>
                  </div>
                )}
              </div>
            )}

            {/* ── Gift Card ──────────────────────────────��───────────────────── */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <SectionTitle icon={Gift} title="Gift Card" />
              {appliedGiftCard ? (
                <div className="flex items-center gap-3 bg-purple-50 border border-purple-200 rounded-xl px-4 py-3">
                  <Gift className="w-5 h-5 text-purple-500 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-purple-800 font-mono">{appliedGiftCard.code}</p>
                    <p className="text-xs text-purple-600 mt-0.5">
                      Potongan <span className="text-purple-800">Rp {giftCardAmount.toLocaleString("id-ID")}</span>
                    </p>
                    <p className="text-[11px] text-purple-400 mt-0.5">
                      Sisa kuota: {Math.max(0, appliedGiftCard.maxUsage - appliedGiftCard.usageCount - 1)}x penggunaan
                    </p>
                  </div>
                  <button onClick={handleRemoveGiftCard}
                    className="p-1.5 hover:bg-purple-100 rounded-full transition shrink-0">
                    <X className="w-4 h-4 text-purple-600" />
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={giftCardInput}
                      onChange={(e) => { setGiftCardInput(e.target.value.toUpperCase()); setGiftCardError(""); }}
                      onKeyDown={(e) => e.key === "Enter" && handleApplyGiftCard()}
                      placeholder="Masukkan kode gift card (cth: GIFT-ABCDEF)"
                      className={`${inputCls} flex-1 font-mono placeholder:font-sans tracking-wider`}
                    />
                    <button
                      onClick={handleApplyGiftCard}
                      disabled={!giftCardInput.trim()}
                      className="bg-purple-500 hover:bg-purple-600 disabled:bg-purple-200 text-white text-sm px-5 py-3 rounded-xl transition shrink-0"
                    >
                      Pakai
                    </button>
                  </div>
                  {giftCardError && (
                    <div className="flex items-center gap-2 text-red-600 bg-red-50 border border-red-100 px-3 py-2.5 rounded-xl text-xs">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {giftCardError}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* ── Total ──────────────────��──────────────────────────────────── */}
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
              <div className="space-y-2 mb-3">
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Subtotal ({items.length} paket)</span>
                  <span>Rp {totalPrice.toLocaleString("id-ID")}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-sm text-green-600">
                    <span className="flex items-center gap-1.5"><Percent className="w-3.5 h-3.5" /> Diskon ({appliedPromo?.code})</span>
                    <span>-Rp {discountAmount.toLocaleString("id-ID")}</span>
                  </div>
                )}
                {pointsDiscount > 0 && (
                  <div className="flex justify-between text-sm text-amber-600">
                    <span className="flex items-center gap-1.5"><Star className="w-3.5 h-3.5" /> Luxe Points ({pointsToRedeem} poin)</span>
                    <span>-Rp {pointsDiscount.toLocaleString("id-ID")}</span>
                  </div>
                )}
                {giftCardAmount > 0 && (
                  <div className="flex justify-between text-sm text-purple-600">
                    <span className="flex items-center gap-1.5"><Gift className="w-3.5 h-3.5" /> Gift Card ({appliedGiftCard?.code})</span>
                    <span>-Rp {giftCardAmount.toLocaleString("id-ID")}</span>
                  </div>
                )}
              </div>
              <div className="border-t border-gray-100 pt-3 flex justify-between items-center">
                <span className="text-gray-900">Total Pembayaran</span>
                <div className="text-right">
                  {(discountAmount > 0 || pointsDiscount > 0 || giftCardAmount > 0) && (
                    <p className="text-xs text-gray-400 line-through">Rp {totalPrice.toLocaleString("id-ID")}</p>
                  )}
                  <span className="text-amber-600 text-lg">Rp {finalTotal.toLocaleString("id-ID")}</span>
                </div>
              </div>
              {(discountAmount + pointsDiscount + giftCardAmount) > 0 && (
                <p className="text-xs text-green-600 text-right mt-1">🎉 Kamu hemat Rp {(discountAmount + pointsDiscount + giftCardAmount).toLocaleString("id-ID")}</p>
              )}
            </div>

            <button
              onClick={handleGoToSummary}
              className="w-full bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-white py-4 rounded-2xl transition flex items-center justify-center gap-2 shadow-md"
            >
              Lanjut ke Ringkasan <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* ═══ STEP 2 ════════════════════════════════════════════════════════ */}
        {step === 2 && (
          <div className="space-y-4">
            <button onClick={() => setStep(1)}
              className="flex items-center gap-1.5 text-gray-500 hover:text-gray-700 text-sm transition mb-2">
              <ArrowLeft className="w-4 h-4" /> Ubah Data
            </button>

            {/* Info banner */}
            <div className="bg-green-50 border border-green-200 rounded-2xl px-5 py-4 flex items-start gap-3">
              <MessageCircle className="w-5 h-5 text-green-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm text-green-800">Konfirmasi pesanan via WhatsApp CS</p>
                <p className="text-xs text-green-600 mt-0.5">
                  Klik tombol di bawah — WhatsApp akan terbuka dengan template pesan lengkap yang sudah terisi otomatis. Cukup kirim ke CS kami.
                </p>
              </div>
            </div>

            {/* Data pemesan preview */}
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
              <SectionTitle icon={User} title="Data Pemesan" />
              <div className="space-y-1.5 text-sm">
                {[
                  { icon: User,     label: "Nama",      value: contactName },
                  { icon: Mail,     label: "Email",     value: contactEmail },
                  { icon: Phone,    label: "WhatsApp",  value: "+62" + contactPhone },
                  ...(notes ? [{ icon: FileText, label: "Catatan", value: notes }] : []),
                ].map(row => (
                  <div key={row.label} className="flex items-start gap-3 py-1.5 border-b border-gray-50 last:border-0">
                    <row.icon className="w-4 h-4 text-gray-400 shrink-0 mt-0.5" />
                    <span className="text-gray-400 w-20 shrink-0 text-xs mt-0.5">{row.label}</span>
                    <span className="text-gray-900 flex-1 leading-snug">{row.value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Bukti Transfer Preview */}
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
              <SectionTitle icon={Upload} title="Bukti Transfer" />
              {paymentProof ? (
                <div className="space-y-2">
                  {paymentProofPreview === "pdf" ? (
                    <div className="flex items-center gap-3 bg-green-50 border border-green-200 rounded-xl p-3">
                      <div className="w-9 h-9 bg-red-100 rounded-lg flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5 text-red-500" />
                      </div>
                      <div>
                        <p className="text-sm text-gray-800">{paymentProof.name}</p>
                        <p className="text-xs text-gray-400">{(paymentProof.size / 1024).toFixed(0)} KB</p>
                      </div>
                    </div>
                  ) : (
                    <img src={paymentProofPreview} alt="Bukti Transfer"
                      className="w-full max-h-52 object-contain rounded-xl border border-gray-100 bg-gray-50" />
                  )}
                  <p className="text-xs text-green-600 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Bukti transfer siap dikirim ke CS
                  </p>
                </div>
              ) : (
                <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-xl p-4">
                  <AlertCircle className="w-5 h-5 text-amber-500 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-amber-800">Bukti transfer belum diupload</p>
                    <p className="text-xs text-amber-600 mt-0.5">Kirim bukti transfer langsung via WhatsApp setelah chat dibuka.</p>
                  </div>
                  <button
                    onClick={() => setStep(1)}
                    className="shrink-0 text-xs bg-amber-500 text-white px-3 py-1.5 rounded-lg hover:bg-amber-600 transition"
                  >
                    Upload
                  </button>
                </div>
              )}
            </div>

            {/* Detail pesanan preview */}
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
              <SectionTitle icon={ShoppingBag} title={`Detail Pesanan (${items.length} paket)`} />
              <div className="space-y-3">
                {items.map((item, i) => (
                  <div key={i} className="border border-gray-100 rounded-xl overflow-hidden">
                    <div className="flex gap-3 p-3 bg-gray-50">
                      {item.tourImage && (
                        <img src={item.tourImage} alt={item.tourTitle}
                          className="w-14 h-14 object-cover rounded-lg shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-gray-900 leading-snug">{item.tourTitle}</p>
                        {item.category && (
                          <span className="text-[10px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full mt-1 inline-block">
                            {item.category}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="px-3 py-2.5 grid grid-cols-2 gap-y-1 text-xs">
                      <span className="text-gray-400">📅 Tanggal</span>
                      <span className="text-gray-800 text-right">{item.date}</span>
                      <span className="text-gray-400">👥 Peserta</span>
                      <span className="text-gray-800 text-right">{item.participants} orang</span>
                      {item.pickupPoint && (
                        <>
                          <span className="text-gray-400">📍 Titik Jemput</span>
                          <span className="text-blue-700 text-right leading-snug">{item.pickupPoint}</span>
                        </>
                      )}
                      <span className="text-gray-400">💵 Harga/orang</span>
                      <span className="text-gray-800 text-right">Rp {item.price.toLocaleString("id-ID")}</span>
                      <span className="text-gray-400">💰 Subtotal</span>
                      <span className="text-amber-600 text-right">Rp {(item.price * item.participants).toLocaleString("id-ID")}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Detail transaksi */}
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
              <SectionTitle icon={Wallet} title="Detail Transaksi" />
              <div className="space-y-2.5">
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Subtotal awal ({items.length} paket)</span>
                  <span>Rp {totalPrice.toLocaleString("id-ID")}</span>
                </div>
                {discountAmount > 0 && appliedPromo && (
                  <div className="flex justify-between text-sm text-green-600">
                    <span className="flex items-center gap-1.5 min-w-0">
                      <Tag className="w-3.5 h-3.5 shrink-0" />
                      <span className="line-clamp-1">Promo {appliedPromo.code} — {appliedPromo.label}</span>
                    </span>
                    <span className="shrink-0 ml-2">-Rp {discountAmount.toLocaleString("id-ID")}</span>
                  </div>
                )}
                <div className="border-t border-gray-100 pt-3 flex justify-between items-center">
                  <span className="text-gray-900">Total Pembayaran</span>
                  <div className="text-right">
                    {discountAmount > 0 && (
                      <p className="text-xs text-gray-400 line-through">Rp {totalPrice.toLocaleString("id-ID")}</p>
                    )}
                    <span className="text-amber-600 text-xl">Rp {finalTotal.toLocaleString("id-ID")}</span>
                  </div>
                </div>
                {discountAmount > 0 && (
                  <p className="text-xs text-green-600 text-right">🎉 Hemat Rp {discountAmount.toLocaleString("id-ID")}</p>
                )}
              </div>
            </div>

            <button
              onClick={handleConfirmAndOpenWA}
              disabled={submitting}
              className="w-full bg-green-500 hover:bg-green-600 active:bg-green-700 disabled:bg-green-300 text-white py-4 rounded-2xl transition flex items-center justify-center gap-3 shadow-md"
            >
              {submitting
                ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                : <><MessageCircle className="w-5 h-5" /> Konfirmasi & Hubungi CS via WhatsApp</>
              }
            </button>
            <p className="text-xs text-center text-gray-400 px-4">
              Template pesan akan terisi otomatis. Cukup kirim ke CS dan tunggu konfirmasi 1×24 jam.
            </p>
          </div>
        )}

        {/* ═══ STEP 3 ════════════════════════════════════════════════════════ */}
        {step === 3 && (
          <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 text-center">
            <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-5">
              <Check className="w-12 h-12 text-green-500" />
            </div>
            <h2 className="text-gray-900 mb-1">Pesanan Terkirim!</h2>
            <p className="text-sm text-gray-500 mb-1">
              No. Order: <span className="text-gray-900 font-mono select-all">{orderId}</span>
            </p>
            <p className="text-xs text-gray-400 mb-6">
              WhatsApp CS sudah terbuka di tab baru. Kirim pesan tersebut dan tim kami konfirmasi dalam 1×24 jam.
            </p>

            {paymentProofPreview && (
              <div className="mb-5 text-left bg-green-50 border border-green-100 rounded-xl p-4 flex items-start gap-3">
                <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm text-green-800">Bukti transfer sudah diupload</p>
                  <p className="text-xs text-green-600 mt-0.5">Kirimkan juga foto bukti transfer di chat WhatsApp CS agar konfirmasi lebih cepat.</p>
                </div>
              </div>
            )}

            <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 mb-6 text-left space-y-2">
              <p className="text-xs text-amber-700 mb-1">Ringkasan Pembayaran</p>
              <div className="flex justify-between text-sm text-gray-600">
                <span>Subtotal awal</span>
                <span>Rp {savedTotal.toLocaleString("id-ID")}</span>
              </div>
              {savedDiscount > 0 && (
                <div className="flex justify-between text-sm text-green-600">
                  <span>Diskon promo</span>
                  <span>-Rp {savedDiscount.toLocaleString("id-ID")}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-amber-200 pt-2 mt-1">
                <span className="text-gray-900">Total</span>
                <span className="text-amber-600">Rp {step3FinalTotal.toLocaleString("id-ID")}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <a href={`https://wa.me/${CS_WA}`} target="_blank" rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600 text-white px-5 py-3 rounded-xl transition">
                <MessageCircle className="w-4 h-4" /> Buka WhatsApp CS
              </a>
              <button onClick={() => navigate("/bookings")}
                className="flex-1 inline-flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-600 text-white px-5 py-3 rounded-xl transition">
                Lihat Status Booking
              </button>
            </div>
            <button onClick={() => navigate("/")} className="mt-3 text-sm text-gray-400 hover:text-gray-600 transition block mx-auto">
              Kembali ke Beranda
            </button>
          </div>
        )}
      </div>
    </div>
  );
}