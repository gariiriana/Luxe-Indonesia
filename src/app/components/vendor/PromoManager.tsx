import { useState, useEffect } from "react";
import { useLanguage } from "../../context/LanguageContext";
import { useAuth } from "../../context/AuthContext";
import { toast } from "sonner";
import {
  Tag, Gift, PlusCircle, Trash2, Edit, Save, X,
  ToggleLeft, ToggleRight, Percent, DollarSign, Copy, Check,
  Clock, ShieldCheck, ShieldX, Lock,
} from "lucide-react";
import {
  getVendorPromos, saveVendorPromo, deleteVendorPromo,
  getGiftCards, saveGiftCard, deleteGiftCard,
  generateCode,
  type VendorPromo, type GiftCard,
} from "../../lib/vendorPromos";

const CATEGORIES = ["", "Open Trip", "Private Tour", "Hiking / Camping", "Rafting", "Snorkeling / Diving", "Jeep Adventure", "Local Experience"];

type SubTab = "promos" | "giftcards";

const inputCls = "w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:border-amber-400 focus:ring-1 focus:ring-amber-200 outline-none transition bg-white";
const btnPrimary = "bg-amber-500 hover:bg-amber-600 text-white text-sm px-5 py-2.5 rounded-xl transition flex items-center gap-2";
const btnOutline = "border border-gray-200 text-gray-600 hover:bg-gray-50 text-sm px-4 py-2.5 rounded-xl transition flex items-center gap-2";

// ── Approval status badge ──────────────────────────────────────────────────
function ApprovalBadge({ status, remark }: { status: string; remark?: string }) {
  if (status === "approved") return (
    <span className="inline-flex items-center gap-1 text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
      <ShieldCheck className="w-3 h-3" /> Approved
    </span>
  );
  if (status === "rejected") return (
    <span className="inline-flex items-center gap-1 text-[10px] bg-red-50 text-red-600 border border-red-200 px-2 py-0.5 rounded-full" title={remark || ""}>
      <ShieldX className="w-3 h-3" /> Rejected
    </span>
  );
  return (
    <span className="inline-flex items-center gap-1 text-[10px] bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full">
      <Clock className="w-3 h-3" /> Pending Review
    </span>
  );
}

export function PromoManager() {
  const { lang } = useLanguage();
  const { userProfile } = useAuth();
  const vendorId = userProfile?.uid || "demo-vendor";
  const vendorName = userProfile?.displayName || "Vendor";

  const [subTab, setSubTab] = useState<SubTab>("promos");
  const [promos, setPromos] = useState<VendorPromo[]>([]);
  const [giftCards, setGiftCardsState] = useState<GiftCard[]>([]);

  // Form states
  const [showPromoForm, setShowPromoForm] = useState(false);
  const [editingPromo, setEditingPromo] = useState<VendorPromo | null>(null);
  const [showGiftForm, setShowGiftForm] = useState(false);
  const [editingGift, setEditingGift] = useState<GiftCard | null>(null);
  const [copiedCode, setCopiedCode] = useState("");

  // Promo form
  const [promoForm, setPromoForm] = useState({
    code: "", discountType: "percent" as "percent" | "flat",
    discountValue: 0, minPrice: 0, label: "", category: "",
    promoGroup: "", period: "", isActive: true,
  });

  // Gift card form
  const [giftForm, setGiftForm] = useState({
    code: "", initialValue: 0, expiryDate: "", maxUsage: 1, isActive: true,
  });

  useEffect(() => {
    setPromos(getVendorPromos(vendorId));
    setGiftCardsState(getGiftCards(vendorId));
  }, [vendorId]);

  const reload = () => {
    setPromos(getVendorPromos(vendorId));
    setGiftCardsState(getGiftCards(vendorId));
  };

  // ── Promo CRUD ──
  const resetPromoForm = () => {
    setPromoForm({ code: "", discountType: "percent", discountValue: 0, minPrice: 0, label: "", category: "", promoGroup: "", period: "", isActive: true });
    setEditingPromo(null);
    setShowPromoForm(false);
  };

  const handleSavePromo = () => {
    if (!promoForm.code.trim() || !promoForm.label.trim()) {
      toast.error(lang === "id" ? "Kode dan deskripsi wajib diisi" : "Code and description are required");
      return;
    }
    const promo: VendorPromo = {
      id: editingPromo?.id || `vp-${Date.now().toString(36)}`,
      ...promoForm,
      code: promoForm.code.toUpperCase().replace(/\s/g, ""),
      category: promoForm.category || undefined,
      vendorId,
      vendorName,
      createdAt: editingPromo?.createdAt || new Date().toISOString(),
      // Always reset to pending when created or edited
      approvalStatus: "pending",
      adminRemark: "",
    };
    saveVendorPromo(promo);
    toast.success(lang === "id"
      ? "Promo diajukan! Menunggu persetujuan admin."
      : "Promo submitted! Awaiting admin approval.");
    resetPromoForm();
    reload();
  };

  const handleEditPromo = (p: VendorPromo) => {
    if (p.approvalStatus === "approved") {
      toast.error(lang === "id"
        ? "Promo yang sudah diapprove tidak bisa diedit. Buat promo baru jika ingin mengubah."
        : "Approved promos cannot be edited. Create a new promo to make changes.");
      return;
    }
    setEditingPromo(p);
    setPromoForm({
      code: p.code, discountType: p.discountType, discountValue: p.discountValue,
      minPrice: p.minPrice, label: p.label, category: p.category || "",
      promoGroup: p.promoGroup, period: p.period, isActive: p.isActive,
    });
    setShowPromoForm(true);
  };

  const handleDeletePromo = (id: string) => {
    if (!confirm(lang === "id" ? "Yakin ingin menghapus promo ini?" : "Are you sure you want to delete this promo?")) return;
    deleteVendorPromo(id);
    toast.success(lang === "id" ? "Promo dihapus" : "Promo deleted");
    reload();
  };

  // ── Gift Card CRUD ──
  const resetGiftForm = () => {
    setGiftForm({ code: "", initialValue: 0, expiryDate: "", maxUsage: 1, isActive: true });
    setEditingGift(null);
    setShowGiftForm(false);
  };

  const handleSaveGift = () => {
    if (!giftForm.code.trim() || giftForm.initialValue <= 0 || !giftForm.expiryDate || giftForm.maxUsage < 1) {
      toast.error(lang === "id" ? "Kode, nominal, batas pengguna, dan masa berlaku wajib diisi" : "Code, amount, max users, and expiry date are required");
      return;
    }
    const card: GiftCard = {
      id: editingGift?.id || `gc-${Date.now().toString(36)}`,
      code: giftForm.code.toUpperCase().replace(/\s/g, ""),
      initialValue: giftForm.initialValue,
      maxUsage: giftForm.maxUsage,
      usageCount: editingGift ? editingGift.usageCount : 0,
      expiryDate: giftForm.expiryDate,
      isActive: giftForm.isActive,
      vendorId,
      vendorName,
      createdAt: editingGift?.createdAt || new Date().toISOString(),
      // Always reset to pending when created or edited
      approvalStatus: "pending",
      adminRemark: "",
    };
    saveGiftCard(card);
    toast.success(lang === "id"
      ? "Gift card diajukan! Menunggu persetujuan admin."
      : "Gift card submitted! Awaiting admin approval.");
    resetGiftForm();
    reload();
  };

  const handleEditGift = (g: GiftCard) => {
    if (g.approvalStatus === "approved") {
      toast.error(lang === "id"
        ? "Gift card yang sudah diapprove tidak bisa diedit."
        : "Approved gift cards cannot be edited.");
      return;
    }
    setEditingGift(g);
    setGiftForm({
      code: g.code, initialValue: g.initialValue,
      expiryDate: g.expiryDate, maxUsage: g.maxUsage, isActive: g.isActive,
    });
    setShowGiftForm(true);
  };

  const handleDeleteGift = (id: string) => {
    if (!confirm(lang === "id" ? "Yakin ingin menghapus gift card ini?" : "Delete this gift card?")) return;
    deleteGiftCard(id);
    toast.success(lang === "id" ? "Gift card dihapus" : "Gift card deleted");
    reload();
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(""), 2000);
  };

  const subTabs: { id: SubTab; label: string; icon: typeof Tag; count?: number }[] = [
    { id: "promos", label: lang === "id" ? "Kode Promo" : "Promo Codes", icon: Tag, count: promos.length },
    { id: "giftcards", label: "Gift Cards", icon: Gift, count: giftCards.length },
  ];

  // ── Status counts ──
  const promoCounts = {
    pending:  promos.filter(p => p.approvalStatus === "pending").length,
    approved: promos.filter(p => p.approvalStatus === "approved").length,
    rejected: promos.filter(p => p.approvalStatus === "rejected").length,
  };
  const gcCounts = {
    pending:  giftCards.filter(g => g.approvalStatus === "pending").length,
    approved: giftCards.filter(g => g.approvalStatus === "approved").length,
    rejected: giftCards.filter(g => g.approvalStatus === "rejected").length,
  };

  return (
    <div className="space-y-6">
      {/* Sub-tab navigation */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1">
        {subTabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setSubTab(tab.id)}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm transition ${
              subTab === tab.id
                ? "bg-white text-amber-800 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            <tab.icon className="w-4 h-4" />
            <span className="hidden sm:inline">{tab.label}</span>
            {tab.count !== undefined && tab.count > 0 && (
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-amber-100 text-amber-700 text-[10px] flex items-center justify-center">
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ── Approval notice banner ── */}
      <div className="flex items-start gap-3 bg-blue-50 border border-blue-200 rounded-xl px-4 py-3">
        <ShieldCheck className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
        <p className="text-xs text-blue-700">
          {lang === "id"
            ? "Semua promo dan gift card memerlukan persetujuan admin sebelum bisa digunakan pelanggan. Item yang di-edit akan kembali ke status Pending."
            : "All promos and gift cards require admin approval before customers can use them. Edited items return to Pending status."}
        </p>
      </div>

      {/* ═══ KODE PROMO ═══ */}
      {subTab === "promos" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-gray-900">{lang === "id" ? "Kelola Kode Promo" : "Manage Promo Codes"}</h3>
              <p className="text-xs text-gray-400 mt-0.5">
                {lang === "id" ? "Buat kode promo yang bisa dipakai pelanggan saat checkout" : "Create promo codes for customers to use at checkout"}
              </p>
            </div>
            {!showPromoForm && (
              <button onClick={() => { resetPromoForm(); setShowPromoForm(true); }} className={btnPrimary}>
                <PlusCircle className="w-4 h-4" />
                <span className="hidden sm:inline">{lang === "id" ? "Tambah Promo" : "Add Promo"}</span>
              </button>
            )}
          </div>

          {/* ── Status Pengajuan Summary ── */}
          {promos.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              <div className="flex items-center gap-2.5 bg-amber-50 border border-amber-100 rounded-xl px-3 py-2.5">
                <div className="w-7 h-7 bg-amber-100 rounded-lg flex items-center justify-center shrink-0">
                  <Clock className="w-3.5 h-3.5 text-amber-600" />
                </div>
                <div>
                  <p className="text-lg leading-none text-amber-700">{promoCounts.pending}</p>
                  <p className="text-[10px] text-amber-500 mt-0.5">{lang === "id" ? "Menunggu" : "Pending"}</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 bg-emerald-50 border border-emerald-100 rounded-xl px-3 py-2.5">
                <div className="w-7 h-7 bg-emerald-100 rounded-lg flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <div>
                  <p className="text-lg leading-none text-emerald-700">{promoCounts.approved}</p>
                  <p className="text-[10px] text-emerald-500 mt-0.5">{lang === "id" ? "Disetujui" : "Approved"}</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 bg-red-50 border border-red-100 rounded-xl px-3 py-2.5">
                <div className="w-7 h-7 bg-red-100 rounded-lg flex items-center justify-center shrink-0">
                  <ShieldX className="w-3.5 h-3.5 text-red-500" />
                </div>
                <div>
                  <p className="text-lg leading-none text-red-600">{promoCounts.rejected}</p>
                  <p className="text-[10px] text-red-400 mt-0.5">{lang === "id" ? "Ditolak" : "Rejected"}</p>
                </div>
              </div>
            </div>
          )}

          {/* Promo Form */}
          {showPromoForm && (
            <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm text-gray-900">{editingPromo ? (lang === "id" ? "Edit Promo" : "Edit Promo") : (lang === "id" ? "Promo Baru" : "New Promo")}</h4>
                <button onClick={resetPromoForm} className="p-1.5 hover:bg-gray-100 rounded-lg"><X className="w-4 h-4 text-gray-400" /></button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">{lang === "id" ? "Kode Promo *" : "Promo Code *"}</label>
                  <div className="flex gap-2">
                    <input value={promoForm.code} onChange={(e) => setPromoForm({ ...promoForm, code: e.target.value.toUpperCase() })}
                      placeholder="cth. LUXESUMMER25" className={`${inputCls} flex-1 font-mono tracking-wider`} />
                    <button onClick={() => setPromoForm({ ...promoForm, code: generateCode("LUXE", 5) })}
                      className="shrink-0 text-xs text-amber-600 hover:text-amber-700 px-3 py-2 border border-amber-200 rounded-xl hover:bg-amber-50 transition">
                      Auto
                    </button>
                  </div>
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">{lang === "id" ? "Grup Promo" : "Promo Group"}</label>
                  <input value={promoForm.promoGroup} onChange={(e) => setPromoForm({ ...promoForm, promoGroup: e.target.value })}
                    placeholder={lang === "id" ? "cth. Flash Sale, Weekend Deal" : "e.g. Flash Sale, Weekend Deal"} className={inputCls} />
                </div>
              </div>

              <div>
                <label className="text-xs text-gray-500 mb-1 block">{lang === "id" ? "Deskripsi Promo *" : "Promo Description *"}</label>
                <input value={promoForm.label} onChange={(e) => setPromoForm({ ...promoForm, label: e.target.value })}
                  placeholder={lang === "id" ? "cth. Diskon 25% Semua Tour Musim Panas" : "e.g. 25% Off All Summer Tours"} className={inputCls} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">{lang === "id" ? "Tipe Diskon" : "Discount Type"}</label>
                  <select value={promoForm.discountType} onChange={(e) => setPromoForm({ ...promoForm, discountType: e.target.value as "percent" | "flat" })}
                    className={inputCls}>
                    <option value="percent">{lang === "id" ? "Persen (%)" : "Percentage (%)"}</option>
                    <option value="flat">{lang === "id" ? "Nominal (Rp)" : "Fixed Amount (Rp)"}</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">
                    {promoForm.discountType === "percent" ? (lang === "id" ? "Nilai Diskon (%)" : "Discount (%)") : (lang === "id" ? "Nilai Diskon (Rp)" : "Discount (Rp)")}
                  </label>
                  <input type="number" value={promoForm.discountValue || ""} onChange={(e) => setPromoForm({ ...promoForm, discountValue: Number(e.target.value) })}
                    placeholder={promoForm.discountType === "percent" ? "25" : "100000"} className={inputCls} />
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">{lang === "id" ? "Min. Pembelian (Rp)" : "Min. Purchase (Rp)"}</label>
                  <input type="number" value={promoForm.minPrice || ""} onChange={(e) => setPromoForm({ ...promoForm, minPrice: Number(e.target.value) })}
                    placeholder="0" className={inputCls} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">{lang === "id" ? "Kategori (kosong = semua)" : "Category (empty = all)"}</label>
                  <select value={promoForm.category} onChange={(e) => setPromoForm({ ...promoForm, category: e.target.value })} className={inputCls}>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c || (lang === "id" ? "Semua Kategori" : "All Categories")}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">{lang === "id" ? "Periode Berlaku" : "Valid Period"}</label>
                  <input value={promoForm.period} onChange={(e) => setPromoForm({ ...promoForm, period: e.target.value })}
                    placeholder={lang === "id" ? "cth. 01 Mar – 31 Mar 2026" : "e.g. Mar 1 – Mar 31, 2026"} className={inputCls} />
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button onClick={() => setPromoForm({ ...promoForm, isActive: !promoForm.isActive })}
                  className={`flex items-center gap-2 text-sm ${promoForm.isActive ? "text-emerald-600" : "text-gray-400"}`}>
                  {promoForm.isActive ? <ToggleRight className="w-6 h-6" /> : <ToggleLeft className="w-6 h-6" />}
                  {promoForm.isActive ? (lang === "id" ? "Aktif" : "Active") : (lang === "id" ? "Nonaktif" : "Inactive")}
                </button>
              </div>

              <div className="flex gap-2 pt-2 border-t border-gray-100">
                <button onClick={handleSavePromo} className={btnPrimary}>
                  <Save className="w-4 h-4" /> {lang === "id" ? "Ajukan ke Admin" : "Submit for Approval"}
                </button>
                <button onClick={resetPromoForm} className={btnOutline}>
                  {lang === "id" ? "Batal" : "Cancel"}
                </button>
              </div>
            </div>
          )}

          {/* Promo List */}
          {promos.length === 0 && !showPromoForm ? (
            <div className="bg-white border border-gray-200 rounded-2xl py-16 text-center">
              <Tag className="w-8 h-8 text-gray-200 mx-auto mb-3" />
              <p className="text-sm text-gray-400">{lang === "id" ? "Belum ada kode promo" : "No promo codes yet"}</p>
              <p className="text-xs text-gray-300 mt-1">{lang === "id" ? "Buat kode promo pertama untuk menarik pelanggan" : "Create your first promo code to attract customers"}</p>
            </div>
          ) : (
            <div className="space-y-2">
              {promos.map((p) => (
                <div key={p.id} className={`bg-white border rounded-xl p-4 flex items-start gap-3 transition ${p.isActive ? "border-gray-200" : "border-gray-100 opacity-60"}`}>
                  <div className={`w-9 h-9 shrink-0 rounded-lg flex items-center justify-center ${p.discountType === "percent" ? "bg-amber-50 text-amber-600" : "bg-emerald-50 text-emerald-600"}`}>
                    {p.discountType === "percent" ? <Percent className="w-4 h-4" /> : <DollarSign className="w-4 h-4" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-sm text-gray-900 tracking-wider">{p.code}</span>
                      <button onClick={() => copyCode(p.code)} className="text-gray-300 hover:text-amber-500 transition">
                        {copiedCode === p.code ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                      <ApprovalBadge status={p.approvalStatus} remark={p.adminRemark} />
                      {!p.isActive && (
                        <span className="text-[10px] bg-gray-100 text-gray-400 px-1.5 py-0.5 rounded">{lang === "id" ? "Nonaktif" : "Inactive"}</span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">{p.label}</p>
                    {p.adminRemark && p.approvalStatus === "rejected" && (
                      <p className="text-[11px] text-red-500 mt-1 bg-red-50 border border-red-100 rounded-lg px-2 py-1">
                        💬 Admin: {p.adminRemark}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1.5 text-[11px] text-gray-400">
                      <span>{p.discountType === "percent" ? `${p.discountValue}%` : `Rp ${p.discountValue.toLocaleString("id-ID")}`}</span>
                      {p.minPrice > 0 && <span>Min Rp {p.minPrice.toLocaleString("id-ID")}</span>}
                      {p.category && <span>{p.category}</span>}
                      {p.promoGroup && <span>{p.promoGroup}</span>}
                      {p.period && <span>{p.period}</span>}
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button
                      onClick={() => handleEditPromo(p)}
                      title={p.approvalStatus === "approved" ? (lang === "id" ? "Tidak bisa diedit setelah diapprove" : "Cannot edit after approval") : undefined}
                      className="p-1.5 hover:bg-gray-100 rounded-lg transition"
                    >
                      {p.approvalStatus === "approved" ? <Lock className="w-3.5 h-3.5 text-gray-300" /> : <Edit className="w-3.5 h-3.5 text-gray-400" />}
                    </button>
                    <button onClick={() => handleDeletePromo(p.id)} className="p-1.5 hover:bg-red-50 rounded-lg transition">
                      <Trash2 className="w-3.5 h-3.5 text-red-400" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ═══ GIFT CARDS ═══ */}
      {subTab === "giftcards" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-gray-900">{lang === "id" ? "Kelola Gift Cards" : "Manage Gift Cards"}</h3>
              <p className="text-xs text-gray-400 mt-0.5">
                {lang === "id" ? "Buat gift card yang bisa digunakan pelanggan untuk pembayaran" : "Create gift cards customers can use for payment"}
              </p>
            </div>
            {!showGiftForm && (
              <button onClick={() => { resetGiftForm(); setShowGiftForm(true); }} className={btnPrimary}>
                <PlusCircle className="w-4 h-4" />
                <span className="hidden sm:inline">{lang === "id" ? "Buat Gift Card" : "Create Gift Card"}</span>
              </button>
            )}
          </div>

          {/* ── Status Pengajuan Summary ── */}
          {giftCards.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              <div className="flex items-center gap-2.5 bg-amber-50 border border-amber-100 rounded-xl px-3 py-2.5">
                <div className="w-7 h-7 bg-amber-100 rounded-lg flex items-center justify-center shrink-0">
                  <Clock className="w-3.5 h-3.5 text-amber-600" />
                </div>
                <div>
                  <p className="text-lg leading-none text-amber-700">{gcCounts.pending}</p>
                  <p className="text-[10px] text-amber-500 mt-0.5">{lang === "id" ? "Menunggu" : "Pending"}</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 bg-emerald-50 border border-emerald-100 rounded-xl px-3 py-2.5">
                <div className="w-7 h-7 bg-emerald-100 rounded-lg flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <div>
                  <p className="text-lg leading-none text-emerald-700">{gcCounts.approved}</p>
                  <p className="text-[10px] text-emerald-500 mt-0.5">{lang === "id" ? "Disetujui" : "Approved"}</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 bg-red-50 border border-red-100 rounded-xl px-3 py-2.5">
                <div className="w-7 h-7 bg-red-100 rounded-lg flex items-center justify-center shrink-0">
                  <ShieldX className="w-3.5 h-3.5 text-red-500" />
                </div>
                <div>
                  <p className="text-lg leading-none text-red-600">{gcCounts.rejected}</p>
                  <p className="text-[10px] text-red-400 mt-0.5">{lang === "id" ? "Ditolak" : "Rejected"}</p>
                </div>
              </div>
            </div>
          )}

          {/* Gift Card Form */}
          {showGiftForm && (
            <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm text-gray-900">{editingGift ? (lang === "id" ? "Edit Gift Card" : "Edit Gift Card") : (lang === "id" ? "Gift Card Baru" : "New Gift Card")}</h4>
                <button onClick={resetGiftForm} className="p-1.5 hover:bg-gray-100 rounded-lg"><X className="w-4 h-4 text-gray-400" /></button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">{lang === "id" ? "Kode Gift Card *" : "Gift Card Code *"}</label>
                  <div className="flex gap-2">
                    <input value={giftForm.code} onChange={(e) => setGiftForm({ ...giftForm, code: e.target.value.toUpperCase() })}
                      placeholder="cth. GIFT-ABCDEF" className={`${inputCls} flex-1 font-mono tracking-wider`} />
                    <button onClick={() => setGiftForm({ ...giftForm, code: generateCode("GIFT-", 6) })}
                      className="shrink-0 text-xs text-amber-600 hover:text-amber-700 px-3 py-2 border border-amber-200 rounded-xl hover:bg-amber-50 transition">
                      Auto
                    </button>
                  </div>
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">{lang === "id" ? "Nominal (Rp) *" : "Amount (Rp) *"}</label>
                  <input type="number" value={giftForm.initialValue || ""} onChange={(e) => setGiftForm({ ...giftForm, initialValue: Number(e.target.value) })}
                    placeholder="500000" className={inputCls} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">{lang === "id" ? "Masa Berlaku *" : "Expiry Date *"}</label>
                  <input type="date" value={giftForm.expiryDate} onChange={(e) => setGiftForm({ ...giftForm, expiryDate: e.target.value })}
                    className={inputCls} />
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">{lang === "id" ? "Batas Penggunaan *" : "Max Usage *"}</label>
                  <input type="number" value={giftForm.maxUsage || ""} onChange={(e) => setGiftForm({ ...giftForm, maxUsage: Number(e.target.value) })}
                    placeholder="1" className={inputCls} />
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button onClick={() => setGiftForm({ ...giftForm, isActive: !giftForm.isActive })}
                  className={`flex items-center gap-2 text-sm ${giftForm.isActive ? "text-emerald-600" : "text-gray-400"}`}>
                  {giftForm.isActive ? <ToggleRight className="w-6 h-6" /> : <ToggleLeft className="w-6 h-6" />}
                  {giftForm.isActive ? (lang === "id" ? "Aktif" : "Active") : (lang === "id" ? "Nonaktif" : "Inactive")}
                </button>
              </div>

              <div className="flex gap-2 pt-2 border-t border-gray-100">
                <button onClick={handleSaveGift} className={btnPrimary}>
                  <Save className="w-4 h-4" /> {lang === "id" ? "Ajukan ke Admin" : "Submit for Approval"}
                </button>
                <button onClick={resetGiftForm} className={btnOutline}>
                  {lang === "id" ? "Batal" : "Cancel"}
                </button>
              </div>
            </div>
          )}

          {/* Gift Card List */}
          {giftCards.length === 0 && !showGiftForm ? (
            <div className="bg-white border border-gray-200 rounded-2xl py-16 text-center">
              <Gift className="w-8 h-8 text-gray-200 mx-auto mb-3" />
              <p className="text-sm text-gray-400">{lang === "id" ? "Belum ada gift card" : "No gift cards yet"}</p>
              <p className="text-xs text-gray-300 mt-1">{lang === "id" ? "Buat gift card untuk hadiah spesial pelanggan" : "Create gift cards as special gifts for customers"}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {giftCards.map((g) => {
                const expired = new Date(g.expiryDate) < new Date();
                const usedPercent = g.maxUsage > 0 ? Math.round((g.usageCount / g.maxUsage) * 100) : 0;
                const remaining = g.maxUsage - g.usageCount;
                return (
                  <div key={g.id} className={`bg-white border rounded-xl p-4 transition ${g.isActive && !expired ? "border-gray-200" : "border-gray-100 opacity-60"}`}>
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-purple-50 rounded-lg flex items-center justify-center">
                          <Gift className="w-4 h-4 text-purple-500" />
                        </div>
                        <div>
                          <span className="font-mono text-sm text-gray-900 tracking-wider">{g.code}</span>
                          <button onClick={() => copyCode(g.code)} className="ml-1.5 text-gray-300 hover:text-amber-500 transition">
                            {copiedCode === g.code ? <Check className="w-3 h-3 text-emerald-500 inline" /> : <Copy className="w-3 h-3 inline" />}
                          </button>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={() => handleEditGift(g)}
                          title={g.approvalStatus === "approved" ? (lang === "id" ? "Tidak bisa diedit setelah diapprove" : "Cannot edit after approval") : undefined}
                          className="p-1 hover:bg-gray-100 rounded transition"
                        >
                          {g.approvalStatus === "approved" ? <Lock className="w-3.5 h-3.5 text-gray-300" /> : <Edit className="w-3.5 h-3.5 text-gray-400" />}
                        </button>
                        <button onClick={() => handleDeleteGift(g.id)} className="p-1 hover:bg-red-50 rounded"><Trash2 className="w-3.5 h-3.5 text-red-400" /></button>
                      </div>
                    </div>
                    <ApprovalBadge status={g.approvalStatus} remark={g.adminRemark} />
                    {g.adminRemark && g.approvalStatus === "rejected" && (
                      <p className="text-[11px] text-red-500 mt-1.5 bg-red-50 border border-red-100 rounded-lg px-2 py-1">
                        💬 Admin: {g.adminRemark}
                      </p>
                    )}
                    <div className="space-y-1.5 text-xs mt-2">
                      <div className="flex justify-between text-gray-500">
                        <span>{lang === "id" ? "Potongan per Pengguna" : "Discount per User"}</span>
                        <span className="text-gray-900">Rp {g.initialValue.toLocaleString("id-ID")}</span>
                      </div>
                      <div className="flex justify-between text-gray-500">
                        <span>{lang === "id" ? "Kuota Pengguna" : "Usage Quota"}</span>
                        <span className={remaining > 0 ? "text-emerald-600" : "text-red-500"}>
                          {g.usageCount}/{g.maxUsage} ({lang === "id" ? `sisa ${remaining}x` : `${remaining} left`})
                        </span>
                      </div>
                      {/* Usage progress bar */}
                      <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-purple-400 rounded-full transition-all" style={{ width: `${Math.min(100, usedPercent)}%` }} />
                      </div>
                      <div className="flex justify-between text-gray-400">
                        <span>{expired ? (lang === "id" ? "⚠ Kadaluarsa" : "⚠ Expired") : ""}</span>
                        <span>s/d {new Date(g.expiryDate).toLocaleDateString(lang === "id" ? "id-ID" : "en-US", { day: "numeric", month: "short", year: "numeric" })}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}