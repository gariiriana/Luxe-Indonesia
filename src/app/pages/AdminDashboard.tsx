import { useState, useEffect, useRef, useCallback, useId, useMemo } from "react";
import { useNavigate } from "react-router";
import { useAuth, UserProfile } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { db } from "../lib/firebase";
import {
  collection, getDocs, updateDoc, doc,
  query, orderBy, deleteDoc, addDoc,
} from "firebase/firestore";
import {
  getVendorPromos, approveVendorPromo, deleteVendorPromo, saveVendorPromo,
  getGiftCards, approveGiftCard, deleteGiftCard, saveGiftCard,
  generateCode,
  type VendorPromo, type GiftCard,
} from "../lib/vendorPromos";
import {
  getAllWithdrawalRequests, processWithdrawal, addEarning,
  type WithdrawalRequest,
} from "../lib/vendorWallet";
import { getAllPriceOverrides, approvePriceOverride, PriceOverride, seedSystemPriceOverrides } from "../lib/priceOverrides";
import { TourPackage } from "./HomePage";
import { ImageWithFallback } from "../components/figma/ImageWithFallback";
import { PriceManager } from "../components/PriceManager";
import { seedInternalPackages, seedMonitoringOrders } from "../lib/seedInternalTours";
import { isDepartingSoon, getDaysRemaining, getCountdownLabel } from "../lib/dateUtils";
import { toast } from "sonner";
import { motion, AnimatePresence } from "motion/react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import logoAsset from "figma:asset/ae9eab705407af4cfde9de69b6a193e9e9945690.png";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  ComposedChart, Line, LabelList, ReferenceLine,
} from "recharts";
import {
  LayoutDashboard, Users, Package, CreditCard, BarChart3,
  CheckCircle, XCircle, AlertCircle, DollarSign, ShoppingBag,
  UserCheck, Trash2, ChevronDown, ChevronUp, FileText,
  MapPin, TrendingUp, X, ChevronRight, ArrowLeft, Phone,
  Star, Clock, Tag, Calendar, Download, Gift, ShieldCheck, ShieldX, Percent,
  Wallet, Building2, Banknote, ArrowUpCircle, PlusCircle, Save, Edit2,
} from "lucide-react";

/* ─── Types ─── */
interface Order {
  id: string; userId: string; userName: string; userEmail: string;
  userPhone: string; items: any[]; totalPrice: number;
  paymentStatus: string; orderStatus: string;
  paymentProof: string; createdAt: string; notes: string;
}

/* ─── Hero Slideshow ─── */
const SLIDES = [
  { url: "https://images.unsplash.com/photo-1711948728889-614d5d0030f8?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxCYWxpJTIwbHV4dXJ5JTIwcmVzb3J0JTIwYWVyaWFsJTIwdmlld3xlbnwxfHx8fDE3NzI1NDQyNjN8MA&ixlib=rb-4.1.0&q=80&w=1080", title: "Bali Luxury Resort", location: "Bali, Indonesia" },
  { url: "https://images.unsplash.com/photo-1594302879786-dd1e46038240?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxSYWphJTIwQW1wYXQlMjBQYXB1YSUyMEluZG9uZXNpYSUyMHR1cnF1b2lzZSUyMHNlYXxlbnwxfHx8fDE3NzI1NDQyNjR8MA&ixlib=rb-4.1.0&q=80&w=1080", title: "Raja Ampat Paradise", location: "Papua Barat, Indonesia" },
  { url: "https://images.unsplash.com/photo-1768751389878-3c953c204f52?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxLb21vZG8lMjBpc2xhbmQlMjBJbmRvbmVzaWElMjBkcmFnb24lMjBsYW5kc2NhcGV8ZW58MXx8fHwxNzcyNTQ0MjY0fDA&ixlib=rb-4.1.0&q=80&w=1080", title: "Komodo National Park", location: "Nusa Tenggara Timur" },
  { url: "https://images.unsplash.com/photo-1548430065-53c58a6582dd?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxNb3VudCUyMEJyb21vJTIwdm9sY2FubyUyMEluZG9uZXNpYSUyMHN1bnJpc2V8ZW58MXx8fHwxNzcyNTQ0MjY0fDA&ixlib=rb-4.1.0&q=80&w=1080", title: "Mount Bromo Sunrise", location: "Jawa Timur, Indonesia" },
  { url: "https://images.unsplash.com/photo-1705493583368-b25860b426a3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxMb21ib2slMjBHaWxpJTIwaXNsYW5kcyUyMEluZG9uZXNpYSUyMGJlYWNofGVufDF8fHx8MTc3MjU0NDI2NXww&ixlib=rb-4.1.0&q=80&w=1080", title: "Gili Islands Escape", location: "Lombok, Indonesia" },
];

const MONTH_NAMES = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
const CATEGORIES_LIST = ["Open Trip","Private Tour","Hiking / Camping","Rafting","Snorkeling / Diving","Jeep Adventure","Local Experience"];
const CHART_PALETTE = ["#b8860b","#d4a017","#6366f1","#10b981","#f43f5e","#0ea5e9","#8b5cf6"];

/* ─── Helpers ─── */
function fmtRp(n?: number) {
  if (n == null || isNaN(n)) return "Rp 0";
  if (n >= 1_000_000_000) return `Rp ${(n / 1_000_000_000).toFixed(1)}M`;
  if (n >= 1_000_000)     return `Rp ${(n / 1_000_000).toFixed(1)}jt`;
  if (n >= 1_000)         return `Rp ${(n / 1_000).toFixed(0)}rb`;
  return `Rp ${n.toLocaleString("id-ID")}`;
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    confirmed:  "bg-emerald-100 text-emerald-700 border border-emerald-200",
    completed:  "bg-blue-100 text-blue-700 border border-blue-200",
    cancelled:  "bg-red-100 text-red-700 border border-red-200",
    rejected:   "bg-red-100 text-red-700 border border-red-200",
    pending:    "bg-amber-100 text-amber-700 border border-amber-200",
    waiting_confirmation: "bg-amber-100 text-amber-700 border border-amber-200",
  };
  return (
    <span className={`inline-flex items-center text-[11px] px-2 py-0.5 rounded-full whitespace-nowrap ${map[status] ?? "bg-gray-100 text-gray-600 border border-gray-200"}`}>
      {status}
    </span>
  );
}

/* ─── KPI Strip ─── */
const KPI_COLORS = [
  { dot: "bg-[#b8860b]",  text: "text-[#b8860b]",  ring: "ring-[#b8860b]/25" },
  { dot: "bg-indigo-500", text: "text-indigo-600",  ring: "ring-indigo-300/40" },
  { dot: "bg-emerald-500",text: "text-emerald-600", ring: "ring-emerald-300/40" },
  { dot: "bg-sky-500",    text: "text-sky-600",     ring: "ring-sky-300/40" },
  { dot: "bg-rose-500",   text: "text-rose-600",    ring: "ring-rose-300/40" },
  { dot: "bg-violet-500", text: "text-violet-600",  ring: "ring-violet-300/40" },
];
function KpiStrip({ items }: { items: { label: string; value: string | number; sub?: string }[] }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <div className="flex gap-2.5 overflow-x-auto pb-0.5" style={{ scrollbarWidth: "none" }}>
        {items.map((item, i) => {
          const c = KPI_COLORS[i % KPI_COLORS.length];
          return (
            <div key={i} className={`flex-shrink-0 flex items-center gap-2.5 bg-white ring-1 ${c.ring} rounded-2xl px-4 py-2.5`}>
              <span className="relative flex h-2 w-2 shrink-0">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${c.dot} opacity-40`} />
                <span className={`relative inline-flex rounded-full h-2 w-2 ${c.dot}`} />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] text-gray-400 leading-none mb-0.5 whitespace-nowrap">{item.label}</p>
                <div className="flex items-baseline gap-1.5 whitespace-nowrap">
                  <span className={`text-[15px] leading-snug tracking-tight ${c.text}`}>{item.value}</span>
                  {item.sub && <span className="text-[10px] text-gray-400">{item.sub}</span>}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}

/* ─── Chart Tooltip ─── */
function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-lg px-3 py-2.5 min-w-[120px]">
      {label && <p className="text-[11px] text-gray-400 mb-1.5 border-b border-gray-50 pb-1">{label}</p>}
      {payload.map((p: any, i: number) => (
        <div key={i} className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 text-[11px] text-gray-500">
            <span className="w-2 h-2 rounded-full shrink-0" style={{ background: p.color }} />
            {p.name}
          </span>
          <span className="text-[11px] text-gray-800">{typeof p.value === "number" && p.value > 999 ? fmtRp(p.value) : p.value}</span>
        </div>
      ))}
    </div>
  );
}

/* ─── Tour Admin Detail Panel ─── */
function TourAdminDetail({
  tour, onClose, onApprove, onReject, onUnapprove, onDelete,
  openConfirm, closeConfirm, tours, onPriceUpdate
}: {
  tour: TourPackage; onClose: () => void;
  onApprove: () => void; onReject: () => void;
  onUnapprove: () => void; onDelete: () => void;
  openConfirm: (cfg: any) => void;
  closeConfirm: () => void;
  tours: TourPackage[];
  onPriceUpdate?: (newPrice: number) => void;
}) {
  const [isEditingPrice, setIsEditingPrice] = useState(false);
  const [inputPrice, setInputPrice] = useState(tour.price.toString());
  const [showPriceForm, setShowPriceForm] = useState(false);
  
  const approvalStatus = (tour as any).approvalStatus;
  const adminRemark = (tour as any).adminRemark;
  const isInternal = tour.packageType === "internal" || tour.vendorId === "admin";

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gray-50/50">
        <button onClick={onClose} className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-800 transition">
          <ChevronRight className="w-4 h-4 rotate-180" /> Kembali ke daftar
        </button>
        <div className="flex items-center gap-2">
          {tour.approved ? (
            <span className="inline-flex items-center gap-1 text-[11px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full">
              <CheckCircle className="w-3 h-3" /> Live
            </span>
          ) : approvalStatus === "rejected" ? (
            <span className="inline-flex items-center gap-1 text-[11px] bg-red-50 text-red-600 border border-red-200 px-2.5 py-1 rounded-full">
              <XCircle className="w-3 h-3" /> Rejected
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-1 rounded-full">
              <Clock className="w-3 h-3" /> Pending Review
            </span>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-0">
        {/* Left: image */}
        <div className="relative h-64 lg:h-auto lg:min-h-[400px] bg-gray-100">
          {(tour.imageUrl || tour.images?.[0]) ? (
            <img src={tour.imageUrl || tour.images?.[0]} alt={tour.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gray-100">
              <Package className="w-12 h-12 text-gray-300" />
            </div>
          )}
          {tour.category && (
            <span className="absolute top-4 left-4 bg-[#0f1117]/80 text-white text-xs px-3 py-1 rounded-full backdrop-blur-sm">
              {tour.category}
            </span>
          )}
        </div>

        {/* Right: details */}
        <div className="p-5 lg:p-6 space-y-4">
          <div>
            <h2 className="text-gray-900 mb-1" style={{ fontFamily: "'Playfair Display', serif" }}>{tour.title}</h2>
            {tour.location && (
              <p className="text-xs text-gray-400 flex items-center gap-1"><MapPin className="w-3 h-3" />{tour.location}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-amber-50/60 border border-amber-100 rounded-2xl p-4 lg:p-5 relative group">
              <div className="flex items-center justify-between mb-3">
                <p className="text-[11px] text-amber-600 uppercase tracking-widest font-bold">Harga Saat Ini</p>
                {isInternal && !isEditingPrice && (
                  <button
                    onClick={() => setIsEditingPrice(true)}
                    className="text-[10px] text-amber-500 hover:text-amber-700 font-medium underline underline-offset-2"
                  >
                    Edit Harga Dasar
                  </button>
                )}
              </div>

              {isEditingPrice ? (
                <div className="space-y-3 bg-white p-3 rounded-xl border border-amber-100 shadow-sm">
                  <p className="text-[10px] text-gray-400">Ubah Harga Dasar (Permanen)</p>
                  <input
                    type="number"
                    value={inputPrice}
                    onChange={(e) => setInputPrice(e.target.value)}
                    className="w-full bg-white border border-amber-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-200"
                    autoFocus
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        const newP = parseInt(inputPrice);
                        if (!isNaN(newP) && onPriceUpdate) {
                          onPriceUpdate(newP);
                          setIsEditingPrice(false);
                        }
                      }}
                      className="flex-1 text-xs bg-[#b8860b] text-white px-3 py-2 rounded-lg font-medium"
                    >
                      Simpan
                    </button>
                    <button
                      onClick={() => {
                        setIsEditingPrice(false);
                        setInputPrice(tour.price.toString());
                      }}
                      className="text-xs bg-gray-100 text-gray-600 px-3 py-2 rounded-lg"
                    >
                      Batal
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-2xl font-bold text-amber-900 leading-none">{fmtRp(tour.price)}</p>
                  
                  {isInternal && (
                    <button
                      onClick={() => {
                        setShowPriceForm(prev => !prev);
                        document.getElementById("price-manager-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
                      }}
                      className="w-full flex items-center justify-center gap-2 bg-[#b8860b] hover:bg-[#9a7009] text-white text-xs font-semibold px-4 py-3 rounded-xl transition shadow-md shadow-amber-200/50"
                    >
                      <Calendar className="w-4 h-4" />
                      Atur Perubahan Harga (Tanggal)
                    </button>
                  )}
                </div>
              )}
            </div>
            <div className="bg-gray-50 border border-gray-100 rounded-xl p-3">
              <p className="text-[10px] text-gray-400 uppercase tracking-wider mb-0.5">Durasi</p>
              <p className="text-gray-700">{tour.duration || "—"}</p>
            </div>
          </div>

          {tour.description && (
            <div>
              <p className="text-[11px] text-gray-400 uppercase tracking-wider mb-1.5">Deskripsi</p>
              <p className="text-sm text-gray-600 leading-relaxed line-clamp-4">{tour.description}</p>
            </div>
          )}

          {/* Pickup Points */}
          {((tour as any).pickupPoints ?? []).filter(Boolean).length > 0 && (
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-3">
              <p className="text-[11px] text-blue-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <MapPin className="w-3 h-3" /> Titik Penjemputan ({(tour as any).pickupPoints.filter(Boolean).length} titik)
              </p>
              <div className="space-y-1.5">
                {(tour as any).pickupPoints.filter(Boolean).map((pt: string, i: number) => (
                  <div key={i} className="flex items-start gap-2">
                    <div className="w-5 h-5 rounded-full bg-blue-200 flex items-center justify-center text-[9px] text-blue-700 shrink-0 mt-0.5">{i + 1}</div>
                    <p className="text-xs text-blue-800 leading-relaxed">{pt}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {adminRemark && (
            <div className="bg-red-50 border border-red-100 rounded-xl p-3">
              <p className="text-[11px] text-red-500 uppercase tracking-wider mb-1">Catatan Admin</p>
              <p className="text-xs text-red-600">{adminRemark}</p>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-100">
            {!tour.approved && (
              <button onClick={onApprove} className="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white text-xs px-4 py-2 rounded-xl transition">
                <CheckCircle className="w-3.5 h-3.5" /> Approve
              </button>
            )}
            {tour.approved && (
              <button onClick={onUnapprove} className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-600 text-white text-xs px-4 py-2 rounded-xl transition">
                <XCircle className="w-3.5 h-3.5" /> Unpublish
              </button>
            )}
            {!tour.approved && approvalStatus !== "rejected" && (
              <button onClick={onReject} className="flex items-center gap-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs px-4 py-2 rounded-xl transition">
                <XCircle className="w-3.5 h-3.5" /> Reject
              </button>
            )}
            <button onClick={onDelete} className="flex items-center gap-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs px-4 py-2 rounded-xl transition">
              <Trash2 className="w-3.5 h-3.5" /> Hapus
            </button>
          </div>

          {/* Price Manager for Internal Tours */}
          {isInternal && (
            <div id="price-manager-section" className="pt-6 border-t border-gray-100">
              <PriceManager 
                tours={tours}
                targetTour={tour}
                openConfirm={openConfirm}
                closeConfirm={closeConfirm}
                forceApproved={true}
                initialShowForm={showPriceForm}
                customVendorId="admin"
                customVendorName="Indoluxe (Internal)"
                hideHistory={false}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─── Sidebar nav (IDs only; labels resolved inside component with t()) ─── */
const NAV_IDS = [
  { id: "overview",     tKey: "admin.overview",     icon: LayoutDashboard },
  { id: "vendors",      tKey: "admin.vendors",       icon: Users },
  { id: "tours",        tKey: "admin.tours",         icon: Package },
  { id: "payments",     tKey: "admin.payments",      icon: CreditCard },
  { id: "promos",       tKey: "admin.promos",        icon: Tag },
  { id: "prices",       tKey: "Harga Khusus",        icon: Calendar },
  { id: "withdrawals",  tKey: "admin.withdrawals",   icon: Wallet },
  { id: "reports",      tKey: "admin.reports",       icon: BarChart3 },
];

function AdminPriceApproval({ onRefresh, openConfirm, closeConfirm }: { onRefresh: () => void, openConfirm: (cfg: any) => void, closeConfirm: () => void }) {
  const [requests, setRequests] = useState<PriceOverride[]>([]);
  const { lang } = useLanguage();

  useEffect(() => {
    setRequests(getAllPriceOverrides());
  }, []);

  const handleAction = (id: string, approved: boolean, remark?: string) => {
    approvePriceOverride(id, approved, remark);
    setRequests(getAllPriceOverrides());
    toast.success(approved ? "Perubahan harga disetujui" : "Perubahan harga ditolak");
    onRefresh();
  };

  const pending = requests.filter(r => r.approvalStatus === "pending");
  const history = requests.filter(r => r.approvalStatus !== "pending");

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-gray-900" style={{ fontFamily: "'Playfair Display', serif" }}>Persetujuan Harga Khusus</h2>
        <p className="text-sm text-gray-400 mt-1">Review pengajuan harga dari vendor untuk periode tertentu.</p>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 bg-gray-50/50">
          <h3 className="text-sm font-medium text-gray-700 flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-500" /> Menunggu Persetujuan ({pending.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="text-[11px] text-gray-400 uppercase tracking-widest bg-white border-b border-gray-50">
                <th className="px-6 py-4">Paket / Vendor</th>
                <th className="px-6 py-4">Periode</th>
                <th className="px-6 py-4">Harga Baru</th>
                <th className="px-6 py-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {pending.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-10 text-center text-gray-400 italic">Tidak ada pengajuan pending</td>
                </tr>
              ) : (
                pending.map((req) => (
                  <tr key={req.id} className="hover:bg-gray-50/50 transition">
                    <td className="px-6 py-4">
                      <p className="font-medium text-gray-900">{req.tourTitle}</p>
                      <p className="text-xs text-amber-600">Vendor: {req.vendorName}</p>
                      {req.vendorNote && (
                        <div className="mt-2 bg-blue-50 border border-blue-100 rounded-lg p-2 max-w-[240px]">
                          <p className="text-[9px] uppercase tracking-wider text-blue-500 font-bold mb-0.5">Alasan Vendor:</p>
                          <p className="text-[11px] text-blue-700 leading-relaxed italic">"{req.vendorNote}"</p>
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-gray-500 whitespace-nowrap">
                      {new Date(req.startDate).toLocaleDateString("id-ID")} - {new Date(req.endDate).toLocaleDateString("id-ID")}
                    </td>
                    <td className="px-6 py-4 font-medium text-emerald-600">Rp {req.newPrice.toLocaleString("id-ID")}</td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                         <button
                           onClick={() => {
                             openConfirm({
                               title: "Terima Pengajuan Harga",
                               message: `Apakah Anda yakin ingin menyetujui perubahan harga khusus untuk paket "${req.tourTitle}"?`,
                               confirmLabel: "Ya, Setujui",
                               confirmColor: "bg-emerald-500 hover:bg-emerald-600",
                               onConfirm: () => {
                                 closeConfirm();
                                 handleAction(req.id, true);
                               }
                             });
                           }}
                           className="p-2 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded-lg transition"
                           title="Approve"
                         >
                           <CheckCircle className="w-4 h-4" />
                         </button>
                        <button
                          onClick={() => {
                            openConfirm({
                              title: "Reject Pengajuan Harga",
                              message: `Apakah Anda yakin ingin menolak pengajuan harga spesial untuk paket "${req.tourTitle}"?`,
                              confirmLabel: "Kirim Penolakan",
                              confirmColor: "bg-red-500 hover:bg-red-600",
                              withRemark: true,
                              remarkLabel: "Alasan Penolakan (agar vendor tahu kenapa ditolak)",
                              remarkPlaceholder: "Contoh: Harga yang diajukan terlalu tinggi untuk periode ini...",
                              onConfirm: (remark: string) => {
                                closeConfirm();
                                handleAction(req.id, false, remark);
                              }
                            });
                          }}
                          className="p-2 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg transition"
                          title="Reject"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* History */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden opacity-80">
        <div className="px-5 py-4 border-b border-gray-100">
          <h3 className="text-sm font-medium text-gray-700">Riwayat Pengajuan</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="text-[10px] text-gray-400 uppercase tracking-widest bg-white border-b border-gray-50">
                <th className="px-6 py-4">Paket</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Catatan Admin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {history.map((req) => (
                <tr key={req.id}>
                  <td className="px-6 py-4">
                    <p className="font-medium text-gray-700">{req.tourTitle}</p>
                    <p className="text-[10px] text-gray-400">Rp {req.newPrice.toLocaleString("id-ID")} · {req.startDate}</p>
                    {req.vendorNote && (
                      <p className="text-[9px] text-gray-400 mt-1 truncate max-w-[200px]" title={req.vendorNote}>
                        📝 {req.vendorNote}
                      </p>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge status={req.approvalStatus} />
                  </td>
                  <td className="px-6 py-4 text-gray-500 italic">
                    {req.adminRemark || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ═════════════════════════════════
   MAIN COMPONENT
═════════════════════════════════ */
export function AdminDashboard() {
  const { userProfile } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const navigate = useNavigate();

  // Unique IDs for SVG gradients — prevents recharts duplicate-key warning
  // when AnimatePresence briefly renders two tab panels simultaneously
  const uid = useId();
  const gradRevId = `gradRev-${uid}`;
  const gradTrxId = `gradTrx-${uid}`;

  const [activeTab, setActiveTab]               = useState("overview");
  const [vendors, setVendors]                   = useState<UserProfile[]>([]);
  const [allUsers, setAllUsers]                 = useState<UserProfile[]>([]);
  const [tours, setTours]                       = useState<TourPackage[]>([]);
  const [orders, setOrders]                     = useState<Order[]>([]);
  const [loading, setLoading]                   = useState(true);
  const [expandedOrder, setExpandedOrder]       = useState<string | null>(null);
  const [showProof, setShowProof]               = useState<string | null>(null);
  const [selectedTour, setSelectedTour]         = useState<TourPackage | null>(null);
  const [selectedOrderDetail, setSelectedOrderDetail] = useState<Order | null>(null);
  const [selectedLogisticsOrder, setSelectedLogisticsOrder] = useState<Order | null>(null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [selectedMonth, setSelectedMonth]       = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear]         = useState(new Date().getFullYear());
  const [sidebarOpen, setSidebarOpen]           = useState(false);
  const [tourFilter, setTourFilter]             = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [packageSourceFilter, setPackageSourceFilter] = useState<"all" | "vendor" | "internal">("all");
  const [tourCategoryFilter, setTourCategoryFilter] = useState<string>("all");
  const [vendorFilter, setVendorFilter]         = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [vendorPromos, setVendorPromos]         = useState<VendorPromo[]>([]);
  const [vendorGiftCards, setVendorGiftCards]   = useState<GiftCard[]>([]);
  const [withdrawals, setWithdrawals]           = useState<WithdrawalRequest[]>([]);
  const [showInternalForm, setShowInternalForm] = useState(false);
  const [internalForm, setInternalForm]         = useState({
    title: "", description: "", category: "Open Trip", location: "",
    price: "", duration: "", maxParticipants: "10",
    imageUrl: "", highlights: "", includes: "", itinerary: "",
    tourStartDate: "", tourEndDate: "",
  });
  const [promoSubTab, setPromoSubTab]           = useState<"promos" | "giftcards">("promos");

  // ── Admin Create Promo / Gift Card forms ────────────────────────────────
  const [showAdminPromoForm, setShowAdminPromoForm] = useState(false);
  const [adminPromoForm, setAdminPromoForm] = useState({
    code: "", label: "", discountType: "percent" as "percent" | "flat",
    discountValue: "", minPrice: "", category: "", promoGroup: "Indonesia Luxe",
    period: "",
  });
  const [showAdminGCForm, setShowAdminGCForm] = useState(false);
  const [adminGCForm, setAdminGCForm] = useState({
    code: "", initialValue: "", maxUsage: "100", expiryDate: "",
  });

  const [confirmModal, setConfirmModal]         = useState<null | {
    title: string; message: string; confirmLabel: string;
    confirmColor?: string; withRemark?: boolean;
    remarkLabel?: string; remarkPlaceholder?: string;
    onConfirm: (remark?: string) => void;
  }>(null);

  const [slideIndex, setSlideIndex] = useState(0);
  const slideTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const reportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    slideTimer.current = setInterval(() => setSlideIndex((p) => (p + 1) % SLIDES.length), 4500);
    return () => { if (slideTimer.current) clearInterval(slideTimer.current); };
  }, []);

  // Listen for toggle-vendor-sidebar event from Navbar hamburger (admin uses same event)
  useEffect(() => {
    function handleToggleSidebar() {
      setSidebarOpen((prev) => !prev);
    }
    window.addEventListener("toggle-vendor-sidebar", handleToggleSidebar);
    return () => {
      window.removeEventListener("toggle-vendor-sidebar", handleToggleSidebar);
    };
  }, []);

  useEffect(() => {
    if (!userProfile || userProfile.role !== "admin") { navigate("/login"); return; }
    fetchAll();
    setVendorPromos(getVendorPromos());
    setVendorGiftCards(getGiftCards());
    setWithdrawals(getAllWithdrawalRequests());
  }, [userProfile]);

  const reloadPromos = () => {
    setVendorPromos(getVendorPromos());
    setVendorGiftCards(getGiftCards());
  };

  const reloadWithdrawals = () => {
    setWithdrawals(getAllWithdrawalRequests());
  };

  /* ── Data ── */
  async function fetchAll() {
    setLoading(true);
    try {
      const [usersSnap, toursSnap, ordersSnap] = await Promise.all([
        getDocs(collection(db, "users")),
        getDocs(collection(db, "tours")),
        getDocs(query(collection(db, "orders"), orderBy("createdAt", "desc"))),
      ]);
      const usersData = usersSnap.docs.map((d) => ({ uid: d.id, ...d.data() } as UserProfile));
      setAllUsers(usersData);
      setVendors(usersData.filter((u) => u.role === "vendor"));
      
      const fireTours = toursSnap.docs.map((d) => ({ id: d.id, ...d.data() } as TourPackage));
      let localTours: TourPackage[] = [];
      try { 
        localTours = JSON.parse(localStorage.getItem("iluxe_tours") || "[]"); 
      } catch (e) {
        console.warn("Failed to load local tours:", e);
      }
      
      const mergedTours = [...fireTours];
      localTours.forEach(lt => {
        if (!mergedTours.find(ft => ft.id === lt.id)) {
          mergedTours.push(lt);
        }
      });
      setTours(mergedTours);

      const fireOrders = ordersSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Order));
      let localOrders: Order[] = [];
      try {
        localOrders = JSON.parse(localStorage.getItem("iluxe_orders") || "[]");
      } catch (e) {
        console.warn("Failed to load local orders:", e);
      }

      const mergedOrders = [...fireOrders];
      localOrders.forEach(lo => {
        if (!mergedOrders.find(fo => fo.id === lo.id)) {
          mergedOrders.push(lo);
        }
      });
      setOrders(mergedOrders);
    } catch (e) { 
      console.error("Fetch all failed:", e);
      loadLocalData(); 
    }
    // Seed special prices for internal Indoluxe packages
    seedSystemPriceOverrides();
    setLoading(false);
  }

  function loadLocalData() {
    try { setTours(JSON.parse(localStorage.getItem("iluxe_tours") || "[]")); } catch { setTours([]); }
    try { setOrders(JSON.parse(localStorage.getItem("iluxe_orders") || "[]")); } catch { setOrders([]); }
    const localUsers: UserProfile[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith("iluxe_profile_")) {
        try { localUsers.push(JSON.parse(localStorage.getItem(key)!)); } catch {}
      }
    }
    setAllUsers(localUsers);
    setVendors(localUsers.filter((u) => u.role === "vendor"));
  }

  /* ── Monitoring Keberangkatan (H-4 & Running Today) ── */
  const monitoringData = useMemo(() => {
    const running: any[] = [];
    const soon: any[] = [];

    orders.forEach(order => {
      // paymentStatus confirmed or orderStatus confirmed
      if (order.paymentStatus !== "confirmed" && order.orderStatus !== "confirmed") return;
      
      order.items.forEach((item: any) => {
        const days = getDaysRemaining(item.date);
        const tourInfo = {
          tourTitle: item.tourTitle,
          date: item.date,
          daysRemaining: days,
          participants: item.participants,
          userName: order.userName,
          orderId: order.id,
          vendorName: item.vendorName
        };

        if (days === 0) {
          running.push({ ...tourInfo, order });
        } else if (days > 0 && days <= 4) {
          soon.push({ ...tourInfo, order });
        }
      });
    });

    return {
      running: running.sort((a, b) => a.tourTitle.localeCompare(b.tourTitle)),
      soon: soon.sort((a, b) => a.daysRemaining - b.daysRemaining)
    };
  }, [orders]);

  /* ── Confirm helpers ── */
  function openConfirm(cfg: typeof confirmModal) { setConfirmModal(cfg); }
  function closeConfirm() { setConfirmModal(null); }

  async function handleSeedData() {
    openConfirm({
      title: "Seed Professional Packages?",
      message: "Ini akan menambahkan 10 paket tour internal profesional ke database. Lanjutkan?",
      confirmLabel: "Ya, Generate Data",
      confirmColor: "bg-purple-600 hover:bg-purple-700",
      onConfirm: async () => {
        closeConfirm();
        const tid = toast.loading("Sedang menanam data profesional...");
        try {
          const stats = await seedInternalPackages();
          toast.success(`Berhasil! ${stats.added} paket ditambahkan.`, { id: tid });
          fetchAll(); 
        } catch (e: any) {
          toast.error("Gagal menanam data.");
        }
      }
    });
  }

  async function handleSeedMonitoringOrders() {
    openConfirm({
      title: "Seed Monitoring Data?",
      message: "Ini akan menambahkan 10 pesanan dummy (5 hari ini, 5 dalam waktu dekat) untuk keperluan monitoring. Lanjutkan?",
      confirmLabel: "Ya, Generate Pesanan",
      confirmColor: "bg-indigo-600 hover:bg-indigo-700",
      onConfirm: async () => {
        closeConfirm();
        const tid = toast.loading("Sedang menanam pesanan monitoring...");
        try {
          const stats = await seedMonitoringOrders();
          toast.success(`Berhasil! ${stats.added} pesanan ditambahkan.`, { id: tid });
          fetchAll(); 
        } catch (e: any) {
          toast.error(e.message || "Gagal seed pesanan.", { id: tid });
        }
      }
    });
  }

  async function handleClearInternalData() {
    openConfirm({
      title: "Hapus Semua Paket Internal?",
      message: "Semua paket yang berlabel 'Indoluxe Exclusive' akan dihapus secara permanen dari database lokal. Vendor tour tidak akan terpengaruh.",
      confirmLabel: "Ya, Hapus Semua",
      confirmColor: "bg-red-600 hover:bg-red-700",
      onConfirm: async () => {
        closeConfirm();
        const tid = toast.loading("Menghapus paket internal...");
        
        // Filter out internal tours
        const local: TourPackage[] = JSON.parse(localStorage.getItem("iluxe_tours") || "[]");
        const filtered = local.filter(t => t.packageType !== "internal" && t.vendorId !== "admin");
        localStorage.setItem("iluxe_tours", JSON.stringify(filtered));
        
        // Also clear associated price overrides for these packages
        const overrides: PriceOverride[] = JSON.parse(localStorage.getItem("tour_price_overrides") || "[]");
        // We can't easily know which ones are internal by ID alone without the tour list, 
        // but typically internal IDs start with 'internal' or matching our seed pattern.
        // For simplicity, we just filter the tour list which is the main source of truth.
        
        toast.success("Berhasil menghapus paket internal.", { id: tid });
        fetchAll();
      }
    });
  }

  /* ── Actions ── */
  const handleApproveVendor = (uid: string, approved: boolean) => {
    openConfirm({
      title: approved ? "Approve Vendor?" : "Revoke Akses Vendor?",
      message: approved ? "Vendor akan mendapatkan akses penuh ke platform." : "Akses vendor akan dicabut. Vendor tidak bisa mengelola paket tour.",
      confirmLabel: approved ? "Ya, Approve" : "Ya, Revoke",
      confirmColor: approved ? "bg-emerald-500 hover:bg-emerald-600" : "bg-amber-500 hover:bg-amber-600",
      onConfirm: async () => {
        closeConfirm();
        try {
          await updateDoc(doc(db, "users", uid), { vendorApproved: approved, vendorStatus: approved ? "approved" : "revoked" });
          toast.success(approved ? "Vendor diapprove!" : "Akses vendor dicabut!");
          fetchAll();
        } catch {
          const key = `iluxe_profile_${uid}`;
          const profile = JSON.parse(localStorage.getItem(key) || "{}");
          profile.vendorApproved = approved;
          profile.vendorStatus = approved ? "approved" : "revoked";
          localStorage.setItem(key, JSON.stringify(profile));
          toast.success(approved ? "Vendor diapprove!" : "Akses vendor dicabut!");
          loadLocalData();
        }
      },
    });
  };

  const handleRejectVendor = (uid: string) => {
    openConfirm({
      title: "Reject Vendor?",
      message: "Pendaftaran vendor akan ditolak. Vendor tidak dapat mengakses fitur vendor di platform.",
      confirmLabel: "Ya, Reject",
      confirmColor: "bg-red-500 hover:bg-red-600",
      withRemark: true,
      remarkLabel: "Alasan Penolakan (akan dilihat vendor)",
      remarkPlaceholder: "Contoh: Dokumen tidak lengkap, harap lengkapi profil vendor terlebih dahulu...",
      onConfirm: async (remark) => {
        closeConfirm();
        try {
          await updateDoc(doc(db, "users", uid), { vendorApproved: false, vendorStatus: "rejected", vendorRejectReason: remark ?? "" });
          toast.success("Vendor ditolak.");
          fetchAll();
        } catch {
          const key = `iluxe_profile_${uid}`;
          const profile = JSON.parse(localStorage.getItem(key) || "{}");
          profile.vendorApproved = false;
          profile.vendorStatus = "rejected";
          profile.vendorRejectReason = remark ?? "";
          localStorage.setItem(key, JSON.stringify(profile));
          toast.success("Vendor ditolak.");
          loadLocalData();
        }
      },
    });
  };

  const handleDeleteVendor = (uid: string, name: string) => {
    openConfirm({
      title: t("admin.deleteVendor") + "?",
      message: `Akun vendor "${name}" akan dihapus permanen. Seluruh data vendor dan paket tournya akan ikut terhapus.`,
      confirmLabel: "Ya, Hapus Permanen",
      confirmColor: "bg-red-600 hover:bg-red-700",
      onConfirm: async () => {
        closeConfirm();
        try {
          await deleteDoc(doc(db, "users", uid));
          toast.success("Akun vendor dihapus permanen.");
          fetchAll();
        } catch {
          const key = `iluxe_profile_${uid}`;
          localStorage.removeItem(key);
          toast.success("Akun vendor dihapus.");
          loadLocalData();
        }
      },
    });
  };

  const handleDeleteTour = async (tourId: string) => {
    openConfirm({
      title: "Hapus Paket Tour?",
      message: "Paket akan dihapus secara permanen dari sistem. Tindakan ini tidak dapat dibatalkan.",
      confirmLabel: "Ya, Hapus Permanen",
      confirmColor: "bg-red-600 hover:bg-red-700",
      onConfirm: async () => {
        closeConfirm();
        const tid = toast.loading("Menghapus paket...");
        try {
          await deleteDoc(doc(db, "tours", tourId));
          const local = JSON.parse(localStorage.getItem("iluxe_tours") || "[]");
          const updated = local.filter((t: any) => t.id !== tourId);
          localStorage.setItem("iluxe_tours", JSON.stringify(updated));
          toast.success("Paket tour berhasil dihapus", { id: tid });
          fetchAll();
        } catch (e) {
          console.error(e);
          toast.error("Gagal menghapus paket", { id: tid });
        }
      }
    });
  };

  const handleApproveTour = (tourId: string) => {
    openConfirm({
      title: "Approve Paket Tour?",
      message: "Paket akan langsung tampil di halaman publik dan bisa dipesan oleh user.",
      confirmLabel: "Ya, Approve",
      confirmColor: "bg-emerald-500 hover:bg-emerald-600",
      onConfirm: async () => {
        closeConfirm();
        try {
          await updateDoc(doc(db, "tours", tourId), { approved: true, approvalStatus: "approved", adminRemark: "" });
          toast.success("Paket tour diapprove!");
          setSelectedTour(null); fetchAll();
        } catch {
          const lt: TourPackage[] = JSON.parse(localStorage.getItem("iluxe_tours") || "[]");
          const idx = lt.findIndex((tp) => tp.id === tourId);
          if (idx >= 0) { lt[idx].approved = true; lt[idx].approvalStatus = "approved"; lt[idx].adminRemark = ""; localStorage.setItem("iluxe_tours", JSON.stringify(lt)); }
          toast.success("Paket tour diapprove!"); setSelectedTour(null); loadLocalData();
        }
      },
    });
  };

  const handleRejectTour = (tourId: string) => {
    openConfirm({
      title: "Reject Paket Tour",
      message: "Catatan ini akan dikirimkan kepada vendor sebagai alasan penolakan.",
      confirmLabel: "Kirim Penolakan",
      confirmColor: "bg-red-500 hover:bg-red-600",
      withRemark: true,
      remarkLabel: "Alasan Penolakan (wajib dibaca vendor)",
      remarkPlaceholder: "Contoh: Foto destinasi belum jelas, harap upload foto berkualitas tinggi...",
      onConfirm: async (remark) => {
        closeConfirm();
        try {
          await updateDoc(doc(db, "tours", tourId), { approved: false, approvalStatus: "rejected", adminRemark: remark ?? "" });
          toast.success("Paket tour ditolak. Catatan dikirim ke vendor."); setSelectedTour(null); fetchAll();
        } catch {
          const lt: TourPackage[] = JSON.parse(localStorage.getItem("iluxe_tours") || "[]");
          const idx = lt.findIndex((tp) => tp.id === tourId);
          if (idx >= 0) { lt[idx].approved = false; lt[idx].approvalStatus = "rejected"; lt[idx].adminRemark = remark ?? ""; localStorage.setItem("iluxe_tours", JSON.stringify(lt)); }
          toast.success("Paket tour ditolak."); setSelectedTour(null); loadLocalData();
        }
      },
    });
  };

  const handleUnapproveTour = (tourId: string) => {
    openConfirm({
      title: "Unpublish Paket Tour?",
      message: "Paket akan disembunyikan dari halaman publik.",
      confirmLabel: "Ya, Unpublish",
      confirmColor: "bg-amber-500 hover:bg-amber-600",
      withRemark: true,
      remarkLabel: "Alasan Unpublish (opsional, terlihat oleh vendor)",
      remarkPlaceholder: "Contoh: Paket sedang dalam review ulang...",
      onConfirm: async (remark) => {
        closeConfirm();
        try {
          await updateDoc(doc(db, "tours", tourId), { approved: false, approvalStatus: "pending", adminRemark: remark ?? "" });
          toast.success("Paket di-unpublish."); setSelectedTour(null); fetchAll();
        } catch {
          const lt: TourPackage[] = JSON.parse(localStorage.getItem("iluxe_tours") || "[]");
          const idx = lt.findIndex((tp) => tp.id === tourId);
          if (idx >= 0) { lt[idx].approved = false; lt[idx].approvalStatus = "pending"; lt[idx].adminRemark = remark ?? ""; localStorage.setItem("iluxe_tours", JSON.stringify(lt)); }
          toast.success("Paket di-unpublish."); setSelectedTour(null); loadLocalData();
        }
      },
    });
  };

  const handleUpdateTourPrice = (tourId: string, newPrice: number) => {
    openConfirm({
      title: "Update Harga Utama?",
      message: `Apakah Anda yakin ingin mengubah harga dasar paket ini menjadi ${fmtRp(newPrice)}? Perubahan ini akan langsung terlihat oleh pengguna publik.`,
      confirmLabel: "Ya, Update Harga",
      confirmColor: "bg-[#b8860b] hover:bg-[#9a7009]",
      onConfirm: async () => {
        closeConfirm();
        try {
          await updateDoc(doc(db, "tours", tourId), { price: newPrice });
          toast.success("Harga berhasil diperbarui!");
          // Sync existing state locally immediately
          setTours(prev => prev.map(t => t.id === tourId ? ({ ...t, price: newPrice }) : t));
          if (selectedTour?.id === tourId) setSelectedTour({ ...selectedTour, price: newPrice });
          fetchAll();
        } catch {
          const lt: TourPackage[] = JSON.parse(localStorage.getItem("iluxe_tours") || "[]");
          const idx = lt.findIndex((tp) => tp.id === tourId);
          if (idx >= 0) {
            lt[idx].price = newPrice;
            localStorage.setItem("iluxe_tours", JSON.stringify(lt));
            setTours(lt);
            if (selectedTour?.id === tourId) setSelectedTour({ ...selectedTour, price: newPrice });
            toast.success("Harga berhasil diperbarui (Local)!");
            loadLocalData();
          }
        }
      },
    });
  };

  const handleUpdatePayment = (orderId: string, status: string) => {
    const labels: Record<string, string> = { confirmed: "Approve", rejected: "Reject", pending: "Reset ke Pending" };
    openConfirm({
      title: `${labels[status] ?? status} Pembayaran?`,
      message: `Status pembayaran akan diubah menjadi "${status}".`,
      confirmLabel: `Ya, ${labels[status] ?? status}`,
      confirmColor: status === "confirmed" ? "bg-emerald-500 hover:bg-emerald-600" : status === "rejected" ? "bg-red-500 hover:bg-red-600" : "bg-amber-500 hover:bg-amber-600",
      onConfirm: async () => {
        closeConfirm();
        try {
          await updateDoc(doc(db, "orders", orderId), { paymentStatus: status, orderStatus: status === "confirmed" ? "confirmed" : status === "rejected" ? "cancelled" : "waiting_confirmation" });
          toast.success(`Status diupdate → ${status}`); fetchAll();
        } catch {
          const lo: Order[] = JSON.parse(localStorage.getItem("iluxe_orders") || "[]");
          const idx = lo.findIndex((o) => o.id === orderId);
          if (idx >= 0) {
            lo[idx].paymentStatus = status;
            lo[idx].orderStatus = status === "confirmed" ? "confirmed" : status === "rejected" ? "cancelled" : "waiting_confirmation";
            localStorage.setItem("iluxe_orders", JSON.stringify(lo));
            // Credit vendor wallet on confirm
            if (status === "confirmed") {
              const order = lo[idx];
              const allTours: TourPackage[] = JSON.parse(localStorage.getItem("iluxe_tours") || "[]");
              order.items?.forEach((item: any) => {
                const tour = allTours.find((t) => t.id === item.tourId);
                if (tour?.vendorId && tour.packageType === "external") {
                  const itemTotal = (item.price || 0) * (item.qty || 1);
                  addEarning({ vendorId: tour.vendorId, orderId: `${order.id}_${item.tourId}`, tourTitle: item.tourTitle || tour.title, totalOrderAmount: itemTotal });
                }
              });
            }
          }
          toast.success(`Status diupdate → ${status}`); loadLocalData();
        }
      },
    });
  };

  /* ── Derived stats ── */
  const totalUsers      = allUsers.filter((u) => u.role === "user").length;
  const totalVendors    = vendors.length;
  const pendingVendors  = vendors.filter((v) => !v.vendorApproved).length;
  const pendingTours    = tours.filter((tp) => !tp.approved).length;
  const totalRevenue    = orders.filter((o) => o.paymentStatus === "confirmed").reduce((s, o) => s + (o.totalPrice || 0), 0);
  const pendingPayments = orders.filter((o) => o.paymentStatus === "pending").length;
  const pendingPromoCount = vendorPromos.filter(p => p.approvalStatus === "pending").length + vendorGiftCards.filter(g => g.approvalStatus === "pending").length;
  const pendingWithdrawals = withdrawals.filter(w => w.status === "pending").length;
  const totalAlerts     = pendingVendors + pendingTours + pendingPayments + pendingPromoCount + pendingWithdrawals;
  const monthlyOrders   = orders.filter((o) => { const d = new Date(o.createdAt); return d.getMonth() === selectedMonth && d.getFullYear() === selectedYear; });
  const monthlyRevenue  = monthlyOrders.filter((o) => o.paymentStatus === "confirmed").reduce((s, o) => s + (o.totalPrice || 0), 0);

  /* ── Chart data ── */
  const overviewStatusData = [
    { name: "Confirmed", value: orders.filter((o) => o.paymentStatus === "confirmed").length, fill: "#10b981" },
    { name: "Pending",   value: orders.filter((o) => o.paymentStatus === "pending").length,   fill: "#f59e0b" },
    { name: "Rejected",  value: orders.filter((o) => o.paymentStatus === "rejected").length,  fill: "#f43f5e" },
  ].filter((d) => d.value > 0);

  const now = new Date();
  const last6MonthsData = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    const m = d.getMonth(); const y = d.getFullYear();
    const rev = orders.filter((o) => { const od = new Date(o.createdAt); return od.getMonth() === m && od.getFullYear() === y && o.paymentStatus === "confirmed"; }).reduce((s, o) => s + (o.totalPrice || 0), 0);
    const cnt = orders.filter((o) => { const od = new Date(o.createdAt); return od.getMonth() === m && od.getFullYear() === y; }).length;
    return { month: MONTH_NAMES[m].slice(0, 3), revenue: rev, transaksi: cnt };
  });

  const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
  const dailyChartData = Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1;
    const dayOrders = monthlyOrders.filter((o) => new Date(o.createdAt).getDate() === day);
    return {
      day,
      label: String(day),
      revenue: dayOrders.filter((o) => o.paymentStatus === "confirmed").reduce((s, o) => s + (o.totalPrice || 0), 0),
      transaksi: dayOrders.length,
    };
  });

  const categoryData = CATEGORIES_LIST.map((cat, i) => ({
    name: cat.length > 12 ? cat.split(" / ")[0] : cat,
    fullName: cat,
    jumlah: tours.filter((tp) => tp.category === cat).length,
    fill: CHART_PALETTE[i % CHART_PALETTE.length],
  })).filter((d) => d.jumlah > 0);

  const statusDonutData = [
    { name: "Approved", value: monthlyOrders.filter((o) => ["confirmed", "completed"].includes(o.paymentStatus)).length, fill: "#10b981" },
    { name: "Pending",  value: monthlyOrders.filter((o) => ["pending", "waiting_confirmation"].includes(o.paymentStatus)).length, fill: "#f59e0b" },
    { name: "Ditolak",  value: monthlyOrders.filter((o) => ["rejected", "cancelled"].includes(o.paymentStatus)).length, fill: "#f43f5e" },
  ];

  /* ─── PDF Export ─── */
  const handleExportPDF = useCallback(async () => {
    const loadImageAsBase64 = (src: string): Promise<string> =>
      new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          const canvas = document.createElement("canvas");
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx = canvas.getContext("2d");
          if (!ctx) return reject("Canvas not supported");
          ctx.drawImage(img, 0, 0);
          resolve(canvas.toDataURL("image/png"));
        };
        img.onerror = reject;
        img.src = src;
      });

    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const pageW = doc.internal.pageSize.getWidth();
    const gold = [184, 134, 11] as [number, number, number];
    const dark = [15, 17, 23] as [number, number, number];
    const lightGold = [245, 235, 200] as [number, number, number];
    const gray = [107, 114, 128] as [number, number, number];
    const lightGray = [248, 249, 250] as [number, number, number];

    doc.setFillColor(...dark);
    doc.rect(0, 0, pageW, 48, "F");
    doc.setFillColor(...gold);
    doc.rect(0, 48, pageW, 2, "F");

    const lx = 14;
    const ly = 9;
    try {
      const logoBase64 = await loadImageAsBase64(logoAsset);
      doc.addImage(logoBase64, "PNG", lx, ly + 1, 14, 14);
    } catch {
      doc.setFillColor(...gold);
      doc.circle(lx + 7, ly + 8, 7, "F");
    }

    doc.setTextColor(184, 134, 11);
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("INDONESIA LUXE", lx + 18, ly + 8);
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.text("TRAVEL  ·  Luxury Travel Marketplace", lx + 18, ly + 15);
    doc.setTextColor(150, 130, 80);
    doc.setFontSize(7);
    doc.text("Admin Management System", lx + 18, ly + 22);

    doc.setTextColor(184, 134, 11);
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text("LAPORAN BULANAN", pageW - 14, ly + 8, { align: "right" });
    doc.setTextColor(180, 180, 180);
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.text(`${MONTH_NAMES[selectedMonth].toUpperCase()} ${selectedYear}`, pageW - 14, ly + 16, { align: "right" });
    doc.text(`Dicetak: ${new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}`, pageW - 14, ly + 23, { align: "right" });

    doc.setDrawColor(...gold);
    doc.setLineWidth(0.3);
    doc.line(14, 50, pageW - 14, 50);

    let y = 58;

    doc.setFillColor(...lightGray);
    doc.roundedRect(14, y - 4, pageW - 28, 8, 2, 2, "F");
    doc.setTextColor(...gold);
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.text("RINGKASAN EKSEKUTIF", 18, y + 1);
    y += 10;

    const kpis = [
      { label: "Total Transaksi", value: String(monthlyOrders.length), sub: `bulan ${MONTH_NAMES[selectedMonth]}` },
      { label: "Total Revenue",   value: fmtRp(monthlyRevenue),         sub: "pembayaran terkonfirmasi" },
      { label: "Transaksi Sukses",value: String(monthlyOrders.filter((o) => o.paymentStatus === "confirmed").length), sub: "status confirmed" },
      { label: "Transaksi Pending",value: String(monthlyOrders.filter((o) => o.paymentStatus === "pending").length), sub: "menunggu verifikasi" },
    ];
    const colW = (pageW - 28 - 6) / 2;
    kpis.forEach((kpi, i) => {
      const x = 14 + (i % 2) * (colW + 6);
      const ky = y + Math.floor(i / 2) * 20;
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(230, 230, 230);
      doc.setLineWidth(0.3);
      doc.roundedRect(x, ky, colW, 17, 2, 2, "FD");
      doc.setFillColor(...gold);
      doc.roundedRect(x, ky, 2.5, 17, 1, 1, "F");
      doc.setTextColor(...gray);
      doc.setFontSize(7);
      doc.setFont("helvetica", "normal");
      doc.text(kpi.label.toUpperCase(), x + 6, ky + 5);
      doc.setTextColor(...dark);
      doc.setFontSize(13);
      doc.setFont("helvetica", "bold");
      doc.text(kpi.value, x + 6, ky + 12);
      doc.setTextColor(...gray);
      doc.setFontSize(6.5);
      doc.setFont("helvetica", "normal");
      doc.text(kpi.sub, x + 6, ky + 15.5);
    });
    y += 46;

    doc.setFillColor(...lightGray);
    doc.roundedRect(14, y - 4, pageW - 28, 8, 2, 2, "F");
    doc.setTextColor(...gold);
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.text("STATISTIK PLATFORM (KESELURUHAN)", 18, y + 1);
    y += 10;

    const platformStats = [
      ["Total User",    String(totalUsers)],
      ["Total Vendor",  String(totalVendors)],
      ["Paket Tour",    String(tours.length)],
      ["Tour Approved", String(tours.filter((tp) => tp.approved).length)],
      ["Total Revenue", fmtRp(totalRevenue)],
      ["Total Orders",  String(orders.length)],
    ];
    const halfW = (pageW - 28 - 6) / 2;
    platformStats.forEach(([label, val], i) => {
      const x = i % 2 === 0 ? 14 : 14 + halfW + 6;
      const py = y + Math.floor(i / 2) * 8;
      doc.setFillColor(i % 2 === 0 ? 252 : 250, 252, 248);
      doc.rect(x, py - 1, halfW, 7, "F");
      doc.setTextColor(...gray);
      doc.setFontSize(7.5);
      doc.setFont("helvetica", "normal");
      doc.text(label, x + 3, py + 3.5);
      doc.setTextColor(...dark);
      doc.setFont("helvetica", "bold");
      doc.text(val, x + halfW - 3, py + 3.5, { align: "right" });
      doc.setDrawColor(230, 230, 230);
      doc.setLineWidth(0.2);
      doc.line(x, py + 6, x + halfW, py + 6);
    });
    y += Math.ceil(platformStats.length / 2) * 8 + 6;

    if (y > 230) { doc.addPage(); y = 20; }
    doc.setFillColor(...lightGray);
    doc.roundedRect(14, y - 4, pageW - 28, 8, 2, 2, "F");
    doc.setTextColor(...gold);
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.text("DISTRIBUSI PAKET TOUR PER KATEGORI", 18, y + 1);
    y += 12;

    const maxCat = Math.max(...CATEGORIES_LIST.map((c) => tours.filter((tp) => tp.category === c).length), 1);
    CATEGORIES_LIST.forEach((cat) => {
      const count = tours.filter((tp) => tp.category === cat).length;
      const barW = maxCat > 0 ? ((count / maxCat) * (pageW - 80)) : 0;
      doc.setTextColor(...dark);
      doc.setFontSize(7.5);
      doc.setFont("helvetica", "normal");
      doc.text(cat, 14, y + 3.5);
      doc.setFillColor(235, 235, 235);
      doc.roundedRect(68, y, pageW - 80, 5, 1, 1, "F");
      if (barW > 0) {
        doc.setFillColor(...gold);
        doc.roundedRect(68, y, barW, 5, 1, 1, "F");
      }
      doc.setTextColor(...gray);
      doc.setFontSize(7);
      doc.text(String(count), pageW - 12, y + 3.5, { align: "right" });
      y += 8;
    });
    y += 4;

    if (monthlyOrders.length > 0) {
      if (y > 210) { doc.addPage(); y = 20; }
      doc.setFillColor(...lightGray);
      doc.roundedRect(14, y - 4, pageW - 28, 8, 2, 2, "F");
      doc.setTextColor(...gold);
      doc.setFontSize(9);
      doc.setFont("helvetica", "bold");
      doc.text(`DETAIL TRANSAKSI — ${MONTH_NAMES[selectedMonth].toUpperCase()} ${selectedYear}`, 18, y + 1);
      y += 6;

      autoTable(doc, {
        startY: y,
        head: [["Tanggal", "Customer", "Tour", "Total", "Status"]],
        body: monthlyOrders.map((o) => [
          new Date(o.createdAt).toLocaleDateString("id-ID"),
          o.userName,
          (o.items?.map((i: any) => i.tourTitle).join(", ") || "-").slice(0, 38),
          fmtRp(o.totalPrice),
          o.paymentStatus,
        ]),
        styles: { fontSize: 7.5, cellPadding: 3, textColor: dark, lineColor: [235, 235, 235], lineWidth: 0.2 },
        headStyles: { fillColor: dark, textColor: [255, 255, 255], fontStyle: "bold", fontSize: 7.5 },
        alternateRowStyles: { fillColor: lightGray },
        columnStyles: { 0: { cellWidth: 22 }, 1: { cellWidth: 32 }, 2: { cellWidth: 60 }, 3: { cellWidth: 28 }, 4: { cellWidth: 22 } },
        margin: { left: 14, right: 14 },
        didParseCell: (data) => {
          if (data.row.section === "body" && data.column.index === 4) {
            const status = data.cell.text[0];
            if (status === "confirmed") data.cell.styles.textColor = [16, 185, 129];
            else if (status === "pending") data.cell.styles.textColor = [245, 158, 11];
            else if (status === "rejected") data.cell.styles.textColor = [239, 68, 68];
          }
        },
      });
    }

    const totalPages = (doc as any).internal.getNumberOfPages();
    for (let pg = 1; pg <= totalPages; pg++) {
      doc.setPage(pg);
      const ph = doc.internal.pageSize.getHeight();
      doc.setFillColor(245, 235, 200);
      doc.rect(0, ph - 12, pageW, 12, "F");
      doc.setFillColor(...gold);
      doc.rect(0, ph - 12, pageW, 0.8, "F");
      doc.setTextColor(...gold);
      doc.setFontSize(7);
      doc.setFont("helvetica", "bold");
      doc.text("INDONESIA LUXE TRAVEL", 14, ph - 4.5);
      doc.setTextColor(...gray);
      doc.setFont("helvetica", "normal");
      doc.text(`Laporan Bulanan — ${MONTH_NAMES[selectedMonth]} ${selectedYear}`, pageW / 2, ph - 4.5, { align: "center" });
      doc.text(`Hal. ${pg} / ${totalPages}`, pageW - 14, ph - 4.5, { align: "right" });
    }

    const fn = `ILT_Laporan_${MONTH_NAMES[selectedMonth]}_${selectedYear}.pdf`;
    doc.save(fn);
    toast.success("PDF berhasil diunduh!");
  }, [orders, tours, vendors, allUsers, monthlyOrders, monthlyRevenue, totalRevenue, selectedMonth, selectedYear, totalUsers, totalVendors, pendingPayments]);

  /* ── Loading ── */
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-[#0f1117]">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-[#b8860b] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-white/40 text-sm tracking-widest uppercase">Loading Dashboard</p>
      </div>
    </div>
  );

  /* ─── Sidebar ─── */
  const NAV_ITEMS = NAV_IDS.map((n) => ({ ...n, label: t(n.tKey) }));

  const SidebarContent = ({ onNav, hideLogo }: { onNav?: () => void; hideLogo?: boolean }) => (
    <>
      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const badge = item.id === "vendors" ? pendingVendors : item.id === "tours" ? pendingTours : item.id === "payments" ? pendingPayments : item.id === "promos" ? pendingPromoCount : item.id === "withdrawals" ? pendingWithdrawals : 0;
          const active = activeTab === item.id;
          return (
            <button key={item.id}
              onClick={() => { setActiveTab(item.id); setSelectedTour(null); onNav?.(); }}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm transition-all duration-200 text-left ${active ? "bg-[#b8860b]/15 text-[#e6b325] border border-[#b8860b]/30" : "text-white/50 hover:text-white hover:bg-white/5"}`}
            >
              <item.icon className="w-4 h-4 shrink-0" />
              <span className="flex-1">{item.label}</span>
              {badge > 0 && <span className="bg-red-500 text-white text-[10px] rounded-full w-5 h-5 flex items-center justify-center">{badge}</span>}
            </button>
          );
        })}
      </nav>
    </>
  );

  /* ══ RENDER ══ */
  return (
    <div className="min-h-screen bg-[#f4f5f7] flex">

      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-64 bg-[#0f1117] text-white shrink-0 sticky top-0 h-screen overflow-y-auto">
        <SidebarContent />
      </aside>

      {/* Mobile sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
            <motion.aside initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="fixed left-0 top-0 h-full w-72 bg-[#0f1117] text-white z-50 lg:hidden flex flex-col overflow-y-auto">
              <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 shrink-0">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rotate-45 bg-[#b8860b] rounded-sm" />
                  <p className="text-[#b8860b] tracking-widest text-sm" style={{ fontFamily: "'Playfair Display', serif" }}>LUXE TRAVEL</p>
                  <span className="text-white/20 text-[10px] tracking-widest uppercase ml-1">Admin</span>
                </div>
                <button onClick={() => setSidebarOpen(false)} className="text-white/40 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <SidebarContent onNav={() => setSidebarOpen(false)} hideLogo />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">

        <main className="flex-1 p-3 sm:p-5 overflow-auto">
          <AnimatePresence mode="popLayout">
            <motion.div key={activeTab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0 } }} transition={{ duration: 0.2 }}>

              {/* ══════════ OVERVIEW ══════════ */}
              {activeTab === "overview" && (
                <div className="space-y-6">
                  {/* Hero Slideshow */}
                  <div className="relative rounded-2xl overflow-hidden h-36 sm:h-60 lg:h-72 shadow-xl">
                    <AnimatePresence mode="sync">
                      <motion.div key={slideIndex} initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.2, ease: "easeInOut" }} className="absolute inset-0">
                        <img src={SLIDES[slideIndex].url} alt={SLIDES[slideIndex].title} className="w-full h-full object-cover" />
                      </motion.div>
                    </AnimatePresence>
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                    <div className="absolute bottom-5 left-5 sm:bottom-7 sm:left-8">
                      <AnimatePresence mode="wait">
                        <motion.div key={slideIndex} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }}>
                          <p className="text-white/60 text-xs tracking-widest uppercase mb-1 flex items-center gap-1.5"><MapPin className="w-3 h-3" /> {SLIDES[slideIndex].location}</p>
                          <h3 className="text-white text-xl sm:text-3xl" style={{ fontFamily: "'Playfair Display', serif" }}>{SLIDES[slideIndex].title}</h3>
                        </motion.div>
                      </AnimatePresence>
                    </div>
                    <div className="absolute bottom-5 right-5 sm:bottom-7 sm:right-8 flex gap-1.5">
                      {SLIDES.map((_, i) => (
                        <button key={i} onClick={() => { setSlideIndex(i); if (slideTimer.current) { clearInterval(slideTimer.current); slideTimer.current = setInterval(() => setSlideIndex((p) => (p + 1) % SLIDES.length), 4500); } }}
                          className={`rounded-full transition-all duration-300 ${i === slideIndex ? "w-5 h-1.5 bg-[#e6b325]" : "w-1.5 h-1.5 bg-white/40 hover:bg-white/70"}`} />
                      ))}
                    </div>
                    <div className="absolute top-4 right-4 bg-black/40 backdrop-blur-sm rounded-xl px-3 py-1.5 border border-white/10">
                      <p className="text-white/80 text-xs tracking-wide">Live Destinations</p>
                    </div>
                  </div>

                   {/* KPI Strip */}
                   <KpiStrip items={[
                     { label: t("admin.totalUsers"),        value: totalUsers,          sub: `${allUsers.filter((u) => u.role === "user").length} ${t("admin.active")}` },
                     { label: t("admin.totalVendors"),      value: totalVendors,        sub: `${pendingVendors} ${t("admin.pending")}` },
                     { label: t("admin.totalTours"),        value: tours.length,        sub: `${tours.filter((tr) => tr.approved).length} ${t("admin.live")}` },
                     { label: t("admin.totalTransactions"), value: orders.length,       sub: t("admin.allTime") },
                     { label: t("admin.pendingPayment"),    value: pendingPayments,     sub: t("admin.needReview") },
                     { label: t("admin.totalRevenue"),      value: fmtRp(totalRevenue), sub: t("admin.confirmed") },
                   ]} />


                  {/* Monitoring Section (Replacing Charts) */}
                  <div className="grid lg:grid-cols-2 gap-6">
                    
                    {/* Akan Berangkat Section */}
                    <section className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex flex-col h-[400px]">
                      <div className="flex items-center justify-between mb-4 shrink-0">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-5 h-5 text-amber-500" />
                          <h3 className="text-sm font-semibold text-gray-800">Akan Berangkat (H-4)</h3>
                        </div>
                        <span className="text-[10px] bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full font-bold">
                          {monitoringData.soon.length} Pesanan
                        </span>
                      </div>

                      <div className="flex-1 overflow-y-auto space-y-3 pr-1 custom-scrollbar">
                        {monitoringData.soon.length === 0 ? (
                          <div className="h-full flex flex-col items-center justify-center text-center opacity-40">
                            <Clock className="w-8 h-8 mb-2" />
                            <p className="text-xs">Tidak ada jadwal terdekat</p>
                          </div>
                        ) : (
                          monitoringData.soon.map((dep, idx) => (
                            <div key={idx} 
                              onClick={() => { setSelectedLogisticsOrder(dep.order); setActiveTab("logistics-detail"); }}
                              className="bg-gray-50 border border-gray-100 rounded-xl p-3 hover:border-amber-200 transition-colors cursor-pointer group shadow-sm hover:shadow-md">
                              <div className="flex items-center justify-between mb-2">
                                <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase ${dep.daysRemaining === 1 ? 'bg-red-500 text-white' : 'bg-amber-500 text-white'}`}>
                                  {getCountdownLabel(dep.daysRemaining)}
                                </span>
                                <span className="text-[10px] text-gray-400 font-mono italic flex items-center gap-1 group-hover:text-amber-600">
                                  #{dep.orderId.slice(-6)} <ChevronRight className="w-2.5 h-2.5" />
                                </span>
                              </div>
                              <h4 className="text-xs font-bold text-gray-900 line-clamp-1">{dep.tourTitle}</h4>
                              <div className="flex items-center justify-between mt-2">
                                <p className="text-[10px] text-gray-500 flex items-center gap-1">
                                  <Users className="w-3 h-3" /> {dep.participants} Peserta
                                </p>
                                <span className="text-[10px] font-semibold text-gray-700">
                                  {new Date(dep.date).toLocaleDateString("id-ID", { day: 'numeric', month: 'short' })}
                                </span>
                              </div>
                              <div className="mt-1 flex justify-end">
                                <span className="text-[9px] text-gray-400 italic">by {dep.vendorName}</span>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </section>

                    {/* Sedang Berjalan Section */}
                    <section className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex flex-col h-[400px]">
                      <div className="flex items-center justify-between mb-4 shrink-0">
                        <div className="flex items-center gap-2">
                          <TrendingUp className="w-5 h-5 text-emerald-500" />
                          <h3 className="text-sm font-semibold text-gray-800">Sedang Berjalan (Hari Ini)</h3>
                        </div>
                        <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-bold">
                          {monitoringData.running.length} Aktif
                        </span>
                      </div>

                      <div className="flex-1 overflow-y-auto space-y-3 pr-1 custom-scrollbar">
                        {monitoringData.running.length === 0 ? (
                          <div className="h-full flex flex-col items-center justify-center text-center opacity-40">
                            <Package className="w-8 h-8 mb-2" />
                            <p className="text-xs">Tidak ada keberangkatan hari ini</p>
                          </div>
                        ) : (
                          monitoringData.running.map((dep, idx) => (
                            <div key={idx} 
                              onClick={() => { setSelectedLogisticsOrder(dep.order); setActiveTab("logistics-detail"); }}
                              className="bg-emerald-50/30 border border-emerald-100 rounded-xl p-3 border-l-4 border-l-emerald-500 shadow-sm cursor-pointer hover:shadow-md hover:border-emerald-300 transition-all group">
                              <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-1.5 animate-pulse">
                                  <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                                  <span className="text-[9px] text-emerald-600 font-bold uppercase tracking-wider">On Progress</span>
                                </div>
                                <span className="text-[10px] text-gray-400 font-mono italic flex items-center gap-1 group-hover:text-emerald-600">
                                  #{dep.orderId.slice(-6)} <ChevronRight className="w-2.5 h-2.5" />
                                </span>
                              </div>
                              <h4 className="text-xs font-bold text-gray-900 line-clamp-1">{dep.tourTitle}</h4>
                              <div className="flex items-center justify-between mt-2">
                                <p className="text-[10px] text-gray-500 flex items-center gap-1">
                                  <Users className="w-3 h-3" /> {dep.participants} Peserta
                                </p>
                                <span className="text-[9px] font-bold text-white bg-emerald-500 px-2 py-0.5 rounded">Running</span>
                              </div>
                              <div className="mt-1 flex justify-end">
                                <span className="text-[9px] text-gray-400 italic">by {dep.vendorName}</span>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </section>

                  </div>

                  {/* Alerts */}
                  {totalAlerts > 0 && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
                      <div className="w-8 h-8 bg-amber-100 rounded-xl flex items-center justify-center shrink-0"><AlertCircle className="w-4 h-4 text-amber-600" /></div>
                      <div className="flex-1 min-w-0">
                        <p className="text-amber-800 text-sm mb-1.5">{t("admin.needAttention")}</p>
                        <div className="flex flex-wrap gap-2">
                          {pendingVendors > 0 && <button onClick={() => setActiveTab("vendors")} className="flex items-center gap-1 bg-white border border-amber-200 text-amber-700 text-xs px-3 py-1 rounded-full hover:bg-amber-50 transition">{pendingVendors} Vendor Pending <ChevronRight className="w-3 h-3" /></button>}
                          {pendingTours > 0 && <button onClick={() => { setActiveTab("tours"); setSelectedTour(null); }} className="flex items-center gap-1 bg-white border border-amber-200 text-amber-700 text-xs px-3 py-1 rounded-full hover:bg-amber-50 transition">{pendingTours} Tour Pending <ChevronRight className="w-3 h-3" /></button>}
                          {pendingPayments > 0 && <button onClick={() => setActiveTab("payments")} className="flex items-center gap-1 bg-white border border-amber-200 text-amber-700 text-xs px-3 py-1 rounded-full hover:bg-amber-50 transition">{pendingPayments} Pembayaran Pending <ChevronRight className="w-3 h-3" /></button>}
                          {pendingPromoCount > 0 && <button onClick={() => setActiveTab("promos")} className="flex items-center gap-1 bg-white border border-amber-200 text-amber-700 text-xs px-3 py-1 rounded-full hover:bg-amber-50 transition">{pendingPromoCount} Promo / Gift Card Pending <ChevronRight className="w-3 h-3" /></button>}
                          {pendingWithdrawals > 0 && <button onClick={() => setActiveTab("withdrawals")} className="flex items-center gap-1 bg-white border border-amber-200 text-amber-700 text-xs px-3 py-1 rounded-full hover:bg-amber-50 transition">{pendingWithdrawals} Penarikan Dana Pending <ChevronRight className="w-3 h-3" /></button>}
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* Recent transactions */}
                  <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
                      <div className="flex items-center gap-2"><TrendingUp className="w-4 h-4 text-[#b8860b]" /><h3 className="text-gray-800 text-sm">{t("admin.recentTransactions")}</h3></div>
                      <button onClick={() => setActiveTab("payments")} className="text-xs text-[#b8860b] hover:underline flex items-center gap-1">{t("admin.viewAll")} <ChevronRight className="w-3 h-3" /></button>
                    </div>
                    <div className="divide-y divide-gray-50 md:hidden">
                      {orders.slice(0, 6).map((order) => (
                        <button key={order.id} onClick={() => setSelectedOrderDetail(order)} className="w-full flex items-center justify-between px-4 py-3 hover:bg-gray-50/80 transition text-left">
                          <div className="min-w-0"><p className="text-sm text-gray-800 truncate">{order.userName}</p><p className="text-xs text-gray-400">{new Date(order.createdAt).toLocaleDateString("id-ID")}</p></div>
                          <div className="flex flex-col items-end gap-1 shrink-0 ml-3"><p className="text-sm text-[#b8860b]">{fmtRp(order.totalPrice)}</p><StatusBadge status={order.paymentStatus} /></div>
                        </button>
                      ))}
                      {orders.length === 0 && <p className="text-gray-400 text-center py-10 text-sm">{t("admin.noTransactions")}</p>}
                    </div>
                    <div className="hidden md:block overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead><tr className="bg-gray-50 text-left text-xs text-gray-400 uppercase tracking-wider"><th className="px-5 py-3">{t("admin.date")}</th><th className="px-5 py-3">{t("admin.customer")}</th><th className="px-5 py-3">{t("admin.total")}</th><th className="px-5 py-3">{t("admin.payment")}</th><th className="px-5 py-3">{t("admin.status")}</th></tr></thead>
                        <tbody className="divide-y divide-gray-50">
                          {orders.slice(0, 10).map((order) => (
                            <tr key={order.id} onClick={() => setSelectedOrderDetail(order)} className="hover:bg-amber-50/40 cursor-pointer transition">
                              <td className="px-5 py-3.5 text-xs text-gray-500 whitespace-nowrap">{new Date(order.createdAt).toLocaleDateString("id-ID")}</td>
                              <td className="px-5 py-3.5"><p className="text-gray-800">{order.userName}</p><p className="text-xs text-gray-400">{order.userEmail}</p></td>
                              <td className="px-5 py-3.5 whitespace-nowrap text-[#b8860b]">{fmtRp(order.totalPrice)}</td>
                              <td className="px-5 py-3.5"><StatusBadge status={order.paymentStatus} /></td>
                              <td className="px-5 py-3.5"><StatusBadge status={order.orderStatus} /></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {orders.length === 0 && <p className="text-gray-400 text-center py-10">{t("admin.noTransactions")}</p>}
                    </div>
                  </div>
                </div>
              )}

              {/* ══════════ LOGISTICS DETAIL (FULL FRAME) ══════════ */}
              {activeTab === "logistics-detail" && selectedLogisticsOrder && (
                <div className="space-y-6">
                  {/* Header / Back */}
                  <div className="flex items-center gap-4 mb-2">
                    <button 
                      onClick={() => setActiveTab("overview")}
                      className="w-10 h-10 rounded-full bg-white border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition shadow-sm"
                    >
                      <ArrowLeft className="w-5 h-5 text-gray-600" />
                    </button>
                    <div>
                      <h2 className="text-xl font-bold text-gray-800" style={{ fontFamily: "'Playfair Display', serif" }}>
                        Detail Manifest Logistik
                      </h2>
                      <p className="text-xs text-gray-500 mt-1">
                        Informasi keberangkatan dan daftar peserta paket tour
                      </p>
                    </div>
                  </div>

                  <div className="grid lg:grid-cols-3 gap-6">
                    {/* Left Column: Tour Info */}
                    <div className="lg:col-span-2 space-y-6">
                      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                        <div className="flex items-center gap-3 mb-6">
                          <div className="w-12 h-12 bg-amber-100 rounded-2xl flex items-center justify-center text-amber-600">
                            <Package className="w-6 h-6" />
                          </div>
                          <div>
                            <p className="text-[10px] text-gray-400 uppercase tracking-widest leading-none mb-1">Paket Tour</p>
                            <h3 className="text-lg font-bold text-gray-900">{selectedLogisticsOrder.items[0]?.tourTitle}</h3>
                          </div>
                        </div>

                        <div className="grid sm:grid-cols-2 gap-6 pt-4 border-t border-gray-50">
                          <div className="flex items-start gap-3">
                            <Calendar className="w-5 h-5 text-gray-400 shrink-0" />
                            <div>
                              <p className="text-xs text-gray-400 mb-0.5">Tanggal Keberangkatan</p>
                              <p className="text-sm font-semibold text-gray-800">
                                {new Date(selectedLogisticsOrder.items[0]?.date).toLocaleDateString("id-ID", { 
                                  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' 
                                })}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-start gap-3">
                            <UserCheck className="w-5 h-5 text-gray-400 shrink-0" />
                            <div>
                              <p className="text-xs text-gray-400 mb-0.5">Vendor Pengelola</p>
                              <p className="text-sm font-semibold text-gray-800">{selectedLogisticsOrder.items[0]?.vendorName}</p>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Participant List (The Core) */}
                      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                        <div className="px-6 py-4 border-b border-gray-50 bg-gray-50/50 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Users className="w-4 h-4 text-emerald-600" />
                            <h3 className="text-sm font-bold text-gray-800">Daftar Peserta ({selectedLogisticsOrder.items[0]?.participants} Orang)</h3>
                          </div>
                          <span className="text-[10px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-bold uppercase">
                            Confirmed
                          </span>
                        </div>
                        <div className="p-6">
                          <div className="grid sm:grid-cols-2 gap-3">
                            {selectedLogisticsOrder.items[0]?.participantsList?.map((name: string, i: number) => (
                              <div key={i} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-100">
                                <div className="w-8 h-8 rounded-full bg-white border border-emerald-100 flex items-center justify-center text-[10px] font-bold text-emerald-600">
                                  {i + 1}
                                </div>
                                <span className="text-sm text-gray-700 font-medium">{name}</span>
                              </div>
                            ))}
                            {(!selectedLogisticsOrder.items[0]?.participantsList || selectedLogisticsOrder.items[0]?.participantsList.length === 0) && (
                              <div className="col-span-full py-8 text-center text-gray-400 text-sm">
                                Tidak ada data nama peserta terlampir.
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Right Column: Mini Sidebar / Contact */}
                    <div className="space-y-6">
                      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                        <h3 className="text-sm font-bold text-gray-800 mb-4">Informasi Customer</h3>
                        <div className="space-y-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 font-bold">
                              {selectedLogisticsOrder.userName.charAt(0)}
                            </div>
                            <div>
                              <p className="text-sm font-bold text-gray-900">{selectedLogisticsOrder.userName}</p>
                              <p className="text-xs text-gray-500">{selectedLogisticsOrder.userEmail}</p>
                            </div>
                          </div>
                          <div className="pt-4 border-t border-gray-50">
                            <p className="text-xs text-gray-400 mb-1">Catatan Pesanan:</p>
                            <p className="text-sm text-gray-600 italic">"{selectedLogisticsOrder.notes || 'Tidak ada catatan'}"</p>
                          </div>
                        </div>
                      </div>

                      <div className="bg-emerald-50 rounded-2xl p-6 border border-emerald-100">
                        <p className="text-[10px] text-emerald-600 font-bold uppercase tracking-widest mb-2">Status Logistik</p>
                        <div className="flex items-center gap-2 text-emerald-800">
                          <CheckCircle className="w-5 h-5" />
                          <span className="font-bold">Siap Berangkat</span>
                        </div>
                        <p className="text-xs text-emerald-600/80 mt-2">
                          Seluruh persyaratan keberangkatan telah terpenuhi oleh sistem.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ══════════ VENDORS ══════════ */}
              {activeTab === "vendors" && (() => {
                const vendorCounts = {
                  all: vendors.length,
                  pending: vendors.filter(v => !v.vendorApproved && (v as any).vendorStatus !== "rejected").length,
                  approved: vendors.filter(v => v.vendorApproved).length,
                  rejected: vendors.filter(v => (v as any).vendorStatus === "rejected").length,
                };
                const filtered = vendors.filter((v) => {
                  if (vendorFilter === "pending") return !v.vendorApproved && (v as any).vendorStatus !== "rejected";
                  if (vendorFilter === "approved") return v.vendorApproved;
                  if (vendorFilter === "rejected") return (v as any).vendorStatus === "rejected";
                  return true;
                });
                const getStatusInfo = (vendor: UserProfile) => {
                  const st = (vendor as any).vendorStatus;
                  if (vendor.vendorApproved) return { label: "Approved", dotColor: "bg-emerald-500", textColor: "text-emerald-700", bgColor: "bg-emerald-50 border-emerald-100" };
                  if (st === "rejected") return { label: lang === "id" ? "Ditolak" : "Rejected", dotColor: "bg-red-500", textColor: "text-red-600", bgColor: "bg-red-50 border-red-100" };
                  return { label: "Pending", dotColor: "bg-amber-500", textColor: "text-amber-700", bgColor: "bg-amber-50 border-amber-100" };
                };
                return (
                <div className="space-y-5">
                  {/* Header */}
                  <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm">
                    <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-gray-100">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div>
                          <h2 className="text-gray-900">{t("admin.manageVendors")}</h2>
                          <p className="text-xs text-gray-400 mt-1 tracking-wide">{vendors.length} {lang === "id" ? "vendor terdaftar" : "registered vendors"}</p>
                        </div>
                        <div className="flex gap-4 sm:gap-6">
                          {([
                            { n: vendorCounts.approved, label: "Approved", color: "text-emerald-600" },
                            { n: vendorCounts.pending, label: "Pending", color: "text-amber-600" },
                            { n: vendorCounts.rejected, label: lang === "id" ? "Ditolak" : "Rejected", color: "text-red-500" },
                          ]).map(s => (
                            <div key={s.label} className="text-center">
                              <p className={`text-lg ${s.color}`}>{s.n}</p>
                              <p className="text-[10px] text-gray-400 uppercase tracking-wider">{s.label}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="px-5 sm:px-6 flex gap-0 overflow-x-auto">
                      {([
                        { key: "all" as const, label: lang === "id" ? "Semua" : "All", count: vendorCounts.all },
                        { key: "pending" as const, label: "Pending", count: vendorCounts.pending },
                        { key: "approved" as const, label: lang === "id" ? "Disetujui" : "Approved", count: vendorCounts.approved },
                        { key: "rejected" as const, label: lang === "id" ? "Ditolak" : "Rejected", count: vendorCounts.rejected },
                      ]).map((f) => (
                        <button key={f.key} onClick={() => setVendorFilter(f.key)}
                          className={`relative text-xs px-4 py-3 whitespace-nowrap transition ${
                            vendorFilter === f.key ? "text-[#b8860b]" : "text-gray-500 hover:text-gray-800"
                          }`}>
                          {f.label}
                          <span className={`ml-1.5 text-[10px] px-1.5 py-0.5 rounded ${vendorFilter === f.key ? "bg-[#b8860b]/10 text-[#b8860b]" : "bg-gray-100 text-gray-400"}`}>{f.count}</span>
                          {vendorFilter === f.key && <span className="absolute bottom-0 left-2 right-2 h-0.5 bg-[#b8860b] rounded-t" />}
                        </button>
                      ))}
                    </div>
                  </div>

                  {filtered.length === 0 ? (
                    <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm p-16 text-center">
                      <Users className="w-8 h-8 text-gray-300 mx-auto mb-3" />
                      <p className="text-sm text-gray-400">{vendorFilter === "all" ? t("admin.noVendors") : lang === "id" ? "Tidak ada vendor dengan filter ini" : "No vendors match this filter"}</p>
                    </div>
                  ) : (
                    <>
                      {/* Desktop Table */}
                      <div className="hidden lg:block bg-white rounded-xl border border-gray-200/80 shadow-sm overflow-hidden">
                        <table className="w-full">
                          <thead>
                            <tr className="border-b border-gray-100 bg-gray-50/60">
                              <th className="text-left text-[10px] text-gray-400 uppercase tracking-wider px-6 py-3">Vendor</th>
                              <th className="text-left text-[10px] text-gray-400 uppercase tracking-wider px-4 py-3">{lang === "id" ? "Nama Usaha" : "Business"}</th>
                              <th className="text-left text-[10px] text-gray-400 uppercase tracking-wider px-4 py-3">Status</th>
                              <th className="text-left text-[10px] text-gray-400 uppercase tracking-wider px-4 py-3">{lang === "id" ? "Keterangan" : "Notes"}</th>
                              <th className="text-right text-[10px] text-gray-400 uppercase tracking-wider px-6 py-3">{lang === "id" ? "Aksi" : "Actions"}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-50">
                            {filtered.map((vendor, i) => {
                              const status = getStatusInfo(vendor);
                              return (
                                <motion.tr key={vendor.uid} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }}
                                  className="hover:bg-gray-50/50 transition group">
                                  <td className="px-6 py-4">
                                    <div className="flex items-center gap-3">
                                      <div className="w-9 h-9 rounded-full bg-gray-900 flex items-center justify-center text-white text-xs shrink-0">{vendor.displayName.charAt(0).toUpperCase()}</div>
                                      <div className="min-w-0">
                                        <p className="text-sm text-gray-900 truncate">{vendor.displayName}</p>
                                        <p className="text-xs text-gray-400 truncate">{vendor.email}</p>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="px-4 py-4">
                                    {vendor.vendorName ? <span className="text-sm text-gray-700">{vendor.vendorName}</span> : <span className="text-xs text-gray-300">—</span>}
                                  </td>
                                  <td className="px-4 py-4">
                                    <span className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded border ${status.bgColor} ${status.textColor}`}>
                                      <span className={`w-1.5 h-1.5 rounded-full ${status.dotColor}`} />
                                      {status.label}
                                    </span>
                                  </td>
                                  <td className="px-4 py-4">
                                    <p className="text-xs text-gray-400 truncate max-w-[160px]">{(vendor as any).vendorRejectReason || "—"}</p>
                                  </td>
                                  <td className="px-6 py-4">
                                    <div className="flex items-center justify-end gap-2">
                                      {!vendor.vendorApproved && (v => v !== "rejected")((vendor as any).vendorStatus) && (
                                        <button onClick={() => handleApproveVendor(vendor.uid, true)}
                                          className="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white text-xs px-3 py-1.5 rounded-lg transition">
                                          <UserCheck className="w-3.5 h-3.5" /> Approve
                                        </button>
                                      )}
                                      {!vendor.vendorApproved && (vendor as any).vendorStatus !== "rejected" && (
                                        <button onClick={() => handleRejectVendor(vendor.uid)}
                                          className="flex items-center gap-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs px-3 py-1.5 rounded-lg transition">
                                          <XCircle className="w-3.5 h-3.5" /> Reject
                                        </button>
                                      )}
                                      {vendor.vendorApproved && (
                                        <button onClick={() => handleApproveVendor(vendor.uid, false)}
                                          className="flex items-center gap-1.5 bg-amber-50 hover:bg-amber-100 text-amber-600 border border-amber-200 text-xs px-3 py-1.5 rounded-lg transition">
                                          <XCircle className="w-3.5 h-3.5" /> Revoke
                                        </button>
                                      )}
                                      <button onClick={() => handleDeleteVendor(vendor.uid, vendor.displayName)}
                                        className="p-1.5 hover:bg-red-50 rounded-lg transition">
                                        <Trash2 className="w-3.5 h-3.5 text-red-400" />
                                      </button>
                                    </div>
                                  </td>
                                </motion.tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {/* Mobile cards */}
                      <div className="lg:hidden space-y-3">
                        {filtered.map((vendor) => {
                          const status = getStatusInfo(vendor);
                          return (
                            <motion.div key={vendor.uid} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                              className="bg-white rounded-xl border border-gray-200/80 shadow-sm p-4">
                              <div className="flex items-start justify-between mb-3">
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 rounded-full bg-gray-900 flex items-center justify-center text-white text-sm shrink-0">{vendor.displayName.charAt(0).toUpperCase()}</div>
                                  <div>
                                    <p className="text-sm text-gray-900">{vendor.displayName}</p>
                                    <p className="text-xs text-gray-400">{vendor.email}</p>
                                    {vendor.vendorName && <p className="text-xs text-[#b8860b] mt-0.5">{vendor.vendorName}</p>}
                                  </div>
                                </div>
                                <span className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded border ${status.bgColor} ${status.textColor}`}>
                                  <span className={`w-1.5 h-1.5 rounded-full ${status.dotColor}`} />
                                  {status.label}
                                </span>
                              </div>
                              {(vendor as any).vendorRejectReason && (
                                <p className="text-xs text-gray-400 mb-3 bg-gray-50 rounded-lg px-3 py-2">{(vendor as any).vendorRejectReason}</p>
                              )}
                              <div className="flex gap-2 flex-wrap">
                                {!vendor.vendorApproved && (vendor as any).vendorStatus !== "rejected" && (
                                  <>
                                    <button onClick={() => handleApproveVendor(vendor.uid, true)} className="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white text-xs px-3 py-1.5 rounded-lg transition"><UserCheck className="w-3.5 h-3.5" /> Approve</button>
                                    <button onClick={() => handleRejectVendor(vendor.uid)} className="flex items-center gap-1.5 bg-red-50 text-red-600 border border-red-200 text-xs px-3 py-1.5 rounded-lg transition"><XCircle className="w-3.5 h-3.5" /> Reject</button>
                                  </>
                                )}
                                {vendor.vendorApproved && (
                                  <button onClick={() => handleApproveVendor(vendor.uid, false)} className="flex items-center gap-1.5 bg-amber-50 text-amber-600 border border-amber-200 text-xs px-3 py-1.5 rounded-lg transition"><XCircle className="w-3.5 h-3.5" /> Revoke</button>
                                )}
                                <button onClick={() => handleDeleteVendor(vendor.uid, vendor.displayName)} className="flex items-center gap-1.5 bg-red-50 text-red-500 border border-red-100 text-xs px-3 py-1.5 rounded-lg transition"><Trash2 className="w-3.5 h-3.5" /> Hapus</button>
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
                );
              })()}

              {/* ══════════ TOURS ══════════ */}
              {activeTab === "tours" && (
                <div className="space-y-4">
                  <AnimatePresence mode="wait">
                    {selectedTour ? (
                      <motion.div key="detail" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                         <TourAdminDetail
                          tour={selectedTour} onClose={() => setSelectedTour(null)}
                          onApprove={() => handleApproveTour(selectedTour.id)}
                          onReject={() => handleRejectTour(selectedTour.id)}
                          onUnapprove={() => handleUnapproveTour(selectedTour.id)}
                          onDelete={() => handleDeleteTour(selectedTour.id)}
                          onPriceUpdate={(newP) => handleUpdateTourPrice(selectedTour.id, newP)}
                          openConfirm={openConfirm}
                          closeConfirm={closeConfirm}
                          tours={tours}
                        />
                      </motion.div>
                    ) : (
                      <motion.div key="list" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
                        <div className="space-y-3">
                          {/* ── Row 1: Judul + Tombol Buat Paket Internal ── */}
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                            <div>
                              <h2 className="text-gray-800">{t("admin.approveTourTitle")}</h2>
                              <p className="text-xs text-gray-400 mt-0.5">
                                {tours.length} total · {tours.filter(t => t.packageType === "internal" || !t.vendorId || t.vendorId === "admin").length} internal (Indoluxe) · {pendingTours} pending vendor
                              </p>
                            </div>
                             <div className="flex gap-2">
                               <button
                                 onClick={() => { setShowInternalForm(true); setTimeout(() => document.getElementById("internal-form-scroll")?.scrollIntoView({ behavior: "smooth" }), 100); }}
                                 className="self-start sm:self-auto flex items-center gap-2 bg-[#b8860b] hover:bg-[#9a7209] active:scale-95 text-white text-sm px-4 py-2.5 rounded-xl transition shadow-sm shadow-amber-200/60 whitespace-nowrap"
                               >
                                 <PlusCircle className="w-4 h-4" />
                                 Buat Paket Internal
                               </button>
                             </div>
                          </div>

                          {/* ── Row 2: Filter Source & Status ── */}
                          <div className="flex flex-col gap-3 border-t border-gray-100 pt-3">
                            {/* Source Filter */}
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[11px] text-gray-400 uppercase tracking-wider mr-1">Sumber:</span>
                              {([
                                { key: "all" as const, label: "Semua Paket" },
                                { key: "vendor" as const, label: "Pihak Vendor" },
                                { key: "internal" as const, label: "Paket Internal" },
                              ]).map((f) => (
                                <button key={f.key} onClick={() => setPackageSourceFilter(f.key)}
                                  className={`text-xs px-3 py-1.5 rounded-xl border transition ${
                                    packageSourceFilter === f.key ? "bg-amber-100 text-[#b8860b] border-amber-200 font-medium" : "bg-white text-gray-600 border-gray-200 hover:border-amber-200"
                                  }`}>
                                  {f.label}
                                </button>
                              ))}
                            </div>

                            {/* Status Filter */}
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[11px] text-gray-400 uppercase tracking-wider mr-1">Filter:</span>
                              {([
                                { key: "all" as const, label: lang === "id" ? "Semua Status" : "All", count: tours.length },
                                { key: "pending" as const, label: "Pending", count: tours.filter(t => !t.approved && (t as any).approvalStatus !== "rejected").length },
                                { key: "approved" as const, label: lang === "id" ? "Disetujui" : "Approved", count: tours.filter(t => t.approved).length },
                                { key: "rejected" as const, label: lang === "id" ? "Ditolak" : "Rejected", count: tours.filter(t => (t as any).approvalStatus === "rejected").length },
                              ]).map((f) => (
                                <button key={f.key} onClick={() => setTourFilter(f.key)}
                                  className={`text-xs px-3 py-1.5 rounded-xl border transition ${
                                    tourFilter === f.key ? "bg-[#b8860b] text-white border-[#b8860b]" : "bg-white text-gray-600 border-gray-200 hover:border-[#b8860b]/40"
                                  }`}>
                                  {f.label} <span className="ml-1 opacity-70 font-normal">{f.count}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* ── Internal Package Creation Form ── */}
                        {showInternalForm && (
                          <div className="bg-white border border-[#b8860b]/30 rounded-2xl p-5 space-y-4">
                            <div className="flex items-center justify-between">
                              <div>
                                <h3 className="text-gray-900 flex items-center gap-2"><Building2 className="w-4 h-4 text-[#b8860b]" /> Buat Paket Internal Indoluxe</h3>
                                <p className="text-xs text-gray-400 mt-0.5">Paket ini dikelola langsung oleh Indonesia Luxe Travel (tanpa vendor)</p>
                              </div>
                              <button onClick={() => setShowInternalForm(false)} className="p-1.5 hover:bg-gray-100 rounded-lg"><X className="w-4 h-4 text-gray-400" /></button>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div className="sm:col-span-2">
                                <label className="text-xs text-gray-500 mb-1 block">Judul Paket *</label>
                                <input value={internalForm.title} onChange={e => setInternalForm({...internalForm, title: e.target.value})}
                                  placeholder="Contoh: Luxury Bali Escape 5D4N" className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-amber-400 transition" />
                              </div>
                              <div>
                                <label className="text-xs text-gray-500 mb-1 block">Kategori</label>
                                <select value={internalForm.category} onChange={e => setInternalForm({...internalForm, category: e.target.value})}
                                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-amber-400 transition bg-white">
                                  {["Open Trip","Private Tour","Hiking / Camping","Rafting","Snorkeling / Diving","Jeep Adventure","Local Experience"].map(c => <option key={c}>{c}</option>)}
                                </select>
                              </div>
                              <div>
                                <label className="text-xs text-gray-500 mb-1 block">Lokasi *</label>
                                <input value={internalForm.location} onChange={e => setInternalForm({...internalForm, location: e.target.value})}
                                  placeholder="Bali, NTT, Yogyakarta..." className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-amber-400 transition" />
                              </div>
                              <div>
                                <label className="text-xs text-gray-500 mb-1 block">Harga (Rp) *</label>
                                <input type="number" value={internalForm.price} onChange={e => setInternalForm({...internalForm, price: e.target.value})}
                                  placeholder="5000000" className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-amber-400 transition" />
                              </div>
                              <div>
                                <label className="text-xs text-gray-500 mb-1 block">Durasi</label>
                                <input value={internalForm.duration} onChange={e => setInternalForm({...internalForm, duration: e.target.value})}
                                  placeholder="3 Hari 2 Malam" className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-amber-400 transition" />
                              </div>
                              <div>
                                <label className="text-xs text-gray-500 mb-1 block">Maks. Peserta</label>
                                <input type="number" value={internalForm.maxParticipants} onChange={e => setInternalForm({...internalForm, maxParticipants: e.target.value})}
                                  placeholder="10" className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-amber-400 transition" />
                              </div>
                              <div className="sm:col-span-2">
                                <label className="text-xs text-gray-500 mb-1 block">URL Gambar Utama</label>
                                <input value={internalForm.imageUrl} onChange={e => setInternalForm({...internalForm, imageUrl: e.target.value})}
                                  placeholder="https://images.unsplash.com/..." className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-amber-400 transition" />
                              </div>
                              <div className="sm:col-span-2">
                                <label className="text-xs text-gray-500 mb-1 block">Deskripsi</label>
                                <textarea value={internalForm.description} onChange={e => setInternalForm({...internalForm, description: e.target.value})}
                                  rows={3} placeholder="Deskripsi paket tour..." className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-amber-400 transition resize-none" />
                              </div>
                              <div>
                                <label className="text-xs text-gray-500 mb-1 block">Highlights (pisah koma)</label>
                                <input value={internalForm.highlights} onChange={e => setInternalForm({...internalForm, highlights: e.target.value})}
                                  placeholder="Pantai, Snorkeling, Sunset..." className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-amber-400 transition" />
                              </div>
                              <div>
                                <label className="text-xs text-gray-500 mb-1 block">Sudah Termasuk (pisah koma)</label>
                                <input value={internalForm.includes} onChange={e => setInternalForm({...internalForm, includes: e.target.value})}
                                  placeholder="Guide, Makan, Akomodasi..." className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-amber-400 transition" />
                              </div>
                              <div>
                                <label className="text-xs text-gray-500 mb-1 block">Tanggal Mulai</label>
                                <input type="date" min={new Date().toISOString().split("T")[0]} value={internalForm.tourStartDate} onChange={e => setInternalForm({...internalForm, tourStartDate: e.target.value})}
                                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-amber-400 transition" />
                              </div>
                              <div>
                                <label className="text-xs text-gray-500 mb-1 block">Tanggal Selesai</label>
                                <input type="date" min={internalForm.tourStartDate || new Date().toISOString().split("T")[0]} value={internalForm.tourEndDate} onChange={e => setInternalForm({...internalForm, tourEndDate: e.target.value})}
                                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-amber-400 transition" />
                              </div>
                            </div>
                            <div className="flex gap-2 pt-3 border-t border-gray-100">
                              <button onClick={async () => {
                                if (!internalForm.title || !internalForm.location || !internalForm.price) {
                                  toast.error("Judul, lokasi, dan harga wajib diisi"); return;
                                }
                                const tourData = {
                                  title: internalForm.title, description: internalForm.description,
                                  category: internalForm.category, location: internalForm.location,
                                  price: parseInt(internalForm.price) || 0,
                                  duration: internalForm.duration,
                                  maxParticipants: parseInt(internalForm.maxParticipants) || 10,
                                  images: internalForm.imageUrl ? [internalForm.imageUrl] : [],
                                  imageUrl: internalForm.imageUrl,
                                  highlights: internalForm.highlights ? internalForm.highlights.split(",").map(s => s.trim()).filter(Boolean) : [],
                                  includes: internalForm.includes ? internalForm.includes.split(",").map(s => s.trim()).filter(Boolean) : [],
                                  itinerary: [],
                                  vendorId: "admin", vendorName: "Indonesia Luxe Travel",
                                  packageType: "internal",
                                  approved: true, approvalStatus: "approved",
                                  rating: 0, reviewCount: 0,
                                  createdAt: new Date().toISOString(),
                                  tourStartDate: internalForm.tourStartDate,
                                  tourEndDate: internalForm.tourEndDate,
                                };
                                try {
                                  await addDoc(collection(db, "tours"), tourData);
                                } catch {
                                  const local: TourPackage[] = JSON.parse(localStorage.getItem("iluxe_tours") || "[]");
                                  local.unshift({ ...tourData, id: `internal_${Date.now()}` } as TourPackage);
                                  localStorage.setItem("iluxe_tours", JSON.stringify(local));
                                }
                                toast.success("Paket internal berhasil dibuat dan langsung live!");
                                setInternalForm({ title:"",description:"",category:"Open Trip",location:"",price:"",duration:"",maxParticipants:"10",imageUrl:"",highlights:"",includes:"",itinerary:"",tourStartDate:"",tourEndDate:"" });
                                setShowInternalForm(false);
                                fetchAll();
                              }}
                                className="flex items-center gap-2 bg-[#b8860b] hover:bg-[#9a7209] text-white text-sm px-5 py-2.5 rounded-xl transition">
                                <Save className="w-4 h-4" /> Simpan & Langsung Live
                              </button>
                              <button onClick={() => setShowInternalForm(false)}
                                className="text-sm text-gray-500 border border-gray-200 px-4 py-2.5 rounded-xl hover:bg-gray-50 transition">Batal</button>
                            </div>
                          </div>
                        )}

                        {tours.filter(tp => {
                          const statusMatch = tourFilter === "all" ? true
                            : tourFilter === "approved" ? tp.approved
                            : tourFilter === "rejected" ? (tp as any).approvalStatus === "rejected"
                            : !tp.approved && (tp as any).approvalStatus !== "rejected";
                          
                          const categoryMatch = tourCategoryFilter === "all" || tp.category === tourCategoryFilter;
                          
                          const isInternal = tp.packageType === "internal" || tp.vendorId === "admin";
                          const sourceMatch = packageSourceFilter === "all" ? true
                            : packageSourceFilter === "internal" ? isInternal
                            : !isInternal;

                          return statusMatch && categoryMatch && sourceMatch;
                        }).length === 0 ? (
                          <div className="bg-white rounded-2xl border border-gray-200 p-16 text-center">
                            <Package className="w-10 h-10 text-gray-200 mx-auto mb-3" />
                            <p className="text-sm text-gray-400">Belum ada paket tour dengan filter ini</p>
                          </div>
                        ) : (
                          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                             {tours.filter(tp => {
                              const statusMatch = tourFilter === "all" ? true
                                : tourFilter === "approved" ? tp.approved
                                : tourFilter === "rejected" ? (tp as any).approvalStatus === "rejected"
                                : !tp.approved && (tp as any).approvalStatus !== "rejected";
                              
                              const categoryMatch = tourCategoryFilter === "all" || tp.category === tourCategoryFilter;
                              
                              const isInternal = tp.packageType === "internal" || tp.vendorId === "admin";
                              const sourceMatch = packageSourceFilter === "all" ? true
                                : packageSourceFilter === "internal" ? isInternal
                                : !isInternal;

                              return statusMatch && categoryMatch && sourceMatch;
                            }).map((tour) => {
                              const tStatus = (tour as any).approvalStatus;
                              return (
                                <motion.div key={tour.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                                  className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden cursor-pointer hover:shadow-md transition-all group"
                                  onClick={() => setSelectedTour(tour)}>
                                  <div className="relative h-40 bg-gray-100">
                                    {/* Package type badge */}
                                    <div className="absolute top-3 left-3 z-10">
                                      {tour.packageType === "internal" || tour.vendorId === "admin"
                                        ? <span className="bg-[#b8860b]/90 text-white text-[10px] px-2 py-0.5 rounded-full backdrop-blur-sm">✦ Indoluxe</span>
                                        : <span className="bg-indigo-500/90 text-white text-[10px] px-2 py-0.5 rounded-full backdrop-blur-sm">Vendor</span>
                                      }
                                    </div>
                                    <ImageWithFallback 
                                      src={tour.imageUrl || tour.images?.[0] || ""} 
                                      alt={tour.title} 
                                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                                    />
                                    <div className="absolute top-3 right-3">
                                      {tour.approved
                                        ? <span className="bg-emerald-500 text-white text-[10px] px-2 py-0.5 rounded-full">Live</span>
                                        : tStatus === "rejected"
                                          ? <span className="bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-full">Rejected</span>
                                          : <span className="bg-amber-500 text-white text-[10px] px-2 py-0.5 rounded-full">Pending</span>
                                      }
                                    </div>
                                  </div>
                                  <div className="p-4">
                                    <h4 className="text-sm text-gray-900 line-clamp-1 mb-1">{tour.title}</h4>
                                    <p className="text-xs text-gray-400 flex items-center gap-1 mb-2"><MapPin className="w-3 h-3" />{tour.location || "—"}</p>
                                    <div className="flex items-center justify-between">
                                      <span className="text-sm text-[#b8860b]">{fmtRp(tour.price)}</span>
                                      <span className="text-xs text-gray-400">{tour.category || "—"}</span>
                                    </div>
                                  </div>
                                </motion.div>
                              );
                            })}
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {/* ══════════ PAYMENTS ══════════ */}
              {activeTab === "payments" && (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-gray-800">{t("admin.validatePayments")}</h2>
                    <p className="text-xs text-gray-400 mt-0.5">{orders.length} total · {pendingPayments} {lang === "id" ? "menunggu validasi" : "awaiting validation"}</p>
                  </div>

                  {orders.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-gray-200 p-16 text-center">
                      <CreditCard className="w-10 h-10 text-gray-200 mx-auto mb-3" />
                      <p className="text-sm text-gray-400">{t("admin.noPayments")}</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {orders.map((order) => (
                        <motion.div key={order.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                          className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                          <button
                            onClick={() => setExpandedOrder(expandedOrder === order.id ? null : order.id)}
                            className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50/50 transition text-left">
                            <div className="flex items-center gap-4 min-w-0">
                              <div className="min-w-0">
                                <p className="text-sm text-gray-900">{order.userName}</p>
                                <p className="text-xs text-gray-400">{order.userEmail} · {new Date(order.createdAt).toLocaleDateString("id-ID")}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3 shrink-0 ml-3">
                              <span className="text-sm text-[#b8860b]">{fmtRp(order.totalPrice)}</span>
                              <StatusBadge status={order.paymentStatus} />
                              {expandedOrder === order.id ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
                            </div>
                          </button>

                          <AnimatePresence>
                            {expandedOrder === order.id && (
                              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                                className="border-t border-gray-100 overflow-hidden">
                                <div className="p-5 space-y-4">
                                  <div className="grid sm:grid-cols-2 gap-4">
                                    <div>
                                      <p className="text-[11px] text-gray-400 uppercase tracking-wider mb-2">Info Pelanggan</p>
                                      <div className="space-y-1 text-xs">
                                        <p className="text-gray-700">{order.userName}</p>
                                        <p className="text-gray-500">{order.userEmail}</p>
                                        <p className="text-gray-500">{order.userPhone}</p>
                                      </div>
                                    </div>
                                    <div>
                                      <p className="text-[11px] text-gray-400 uppercase tracking-wider mb-2">Paket Dipesan</p>
                                      <div className="space-y-1">
                                        {order.items?.map((item: any, i: number) => (
                                          <div key={i} className="flex justify-between text-xs">
                                            <span className="text-gray-700 truncate max-w-[150px]">{item.tourTitle}</span>
                                            <span className="text-gray-500 shrink-0 ml-2">{item.qty}x {fmtRp(item.price)}</span>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  </div>
                                  {/* Bukti Pembayaran — tampil langsung sebagai gambar */}
                                  <div>
                                    <p className="text-[11px] text-gray-400 uppercase tracking-wider mb-2">Bukti Pembayaran</p>
                                    {order.paymentProof ? (
                                      <div className="space-y-2">
                                        <div
                                          className="relative group cursor-zoom-in"
                                          onClick={() => setShowProof(order.paymentProof)}
                                        >
                                          <img
                                            src={order.paymentProof}
                                            alt="Bukti Transfer"
                                            className="w-full max-h-64 object-cover rounded-xl border border-gray-100 group-hover:opacity-90 transition"
                                          />
                                          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition bg-black/20 rounded-xl">
                                            <span className="bg-white/90 text-gray-800 text-xs px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow">
                                              <FileText className="w-3.5 h-3.5" /> Perbesar
                                            </span>
                                          </div>
                                        </div>
                                        <p className="text-[11px] text-gray-400 flex items-center gap-1">
                                          <FileText className="w-3 h-3" /> Klik gambar untuk memperbesar
                                        </p>
                                      </div>
                                    ) : (
                                      <div className="border border-dashed border-gray-200 rounded-xl px-4 py-4 flex items-center gap-3 bg-gray-50/50">
                                        <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center shrink-0">
                                          <FileText className="w-4 h-4 text-gray-300" />
                                        </div>
                                        <div>
                                          <p className="text-xs text-gray-500">Belum ada bukti transfer</p>
                                          <p className="text-[11px] text-gray-400 mt-0.5">User belum mengunggah bukti pembayaran</p>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                  {order.notes && (
                                    <div>
                                      <p className="text-[11px] text-gray-400 uppercase tracking-wider mb-1">Catatan</p>
                                      <p className="text-xs text-gray-600">{order.notes}</p>
                                    </div>
                                  )}
                                  <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-100">
                                    <button onClick={() => handleUpdatePayment(order.id, "confirmed")} className="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white text-xs px-4 py-2 rounded-xl transition"><CheckCircle className="w-3.5 h-3.5" /> Approve</button>
                                    <button onClick={() => handleUpdatePayment(order.id, "rejected")} className="flex items-center gap-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs px-4 py-2 rounded-xl transition"><XCircle className="w-3.5 h-3.5" /> Reject</button>
                                    <button onClick={() => handleUpdatePayment(order.id, "pending")} className="flex items-center gap-1.5 bg-white border border-amber-300 text-amber-600 hover:bg-amber-50 text-xs px-4 py-2 rounded-xl transition">Pending</button>
                                  </div>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ══════════ PROMOS & GIFT CARDS ══════════ */}
              {activeTab === "promos" && (() => {
                const promoCounts = {
                  all: vendorPromos.length,
                  pending: vendorPromos.filter(p => p.approvalStatus === "pending").length,
                  approved: vendorPromos.filter(p => p.approvalStatus === "approved").length,
                  rejected: vendorPromos.filter(p => p.approvalStatus === "rejected").length,
                };
                const gcCounts = {
                  all: vendorGiftCards.length,
                  pending: vendorGiftCards.filter(g => g.approvalStatus === "pending").length,
                  approved: vendorGiftCards.filter(g => g.approvalStatus === "approved").length,
                  rejected: vendorGiftCards.filter(g => g.approvalStatus === "rejected").length,
                };

                // ── Admin: create promo ──────────────────────────────────
                const handleCreateAdminPromo = () => {
                  const { code, label, discountType, discountValue, minPrice, category, promoGroup, period } = adminPromoForm;
                  if (!code.trim() || !label.trim() || !discountValue) { toast.error("Lengkapi kode, label, dan nilai diskon!"); return; }
                  const newPromo: VendorPromo = {
                    id: "admin-" + Date.now().toString(36),
                    code: code.trim().toUpperCase(),
                    label: label.trim(),
                    discountType,
                    discountValue: Number(discountValue),
                    minPrice: Number(minPrice) || 0,
                    category: category || undefined,
                    promoGroup: promoGroup || "Indonesia Luxe",
                    period: period || "Sepanjang Tahun 2026",
                    isActive: true,
                    createdAt: new Date().toISOString(),
                    vendorId: "admin",
                    vendorName: "✦ Indonesia Luxe",
                    approvalStatus: "approved",
                    approvedAt: new Date().toISOString(),
                  };
                  saveVendorPromo(newPromo);
                  toast.success("Kode promo Indonesia Luxe berhasil dibuat & langsung aktif!");
                  setAdminPromoForm({ code: "", label: "", discountType: "percent", discountValue: "", minPrice: "", category: "", promoGroup: "Indonesia Luxe", period: "" });
                  setShowAdminPromoForm(false);
                  reloadPromos();
                };

                // ── Admin: create gift card ──────────────────────────────
                const handleCreateAdminGC = () => {
                  const { code, initialValue, maxUsage, expiryDate } = adminGCForm;
                  if (!code.trim() || !initialValue || !expiryDate) { toast.error("Lengkapi kode, nilai, dan tanggal kadaluarsa!"); return; }
                  const newGC: GiftCard = {
                    id: "admin-gc-" + Date.now().toString(36),
                    code: code.trim().toUpperCase(),
                    initialValue: Number(initialValue),
                    maxUsage: Number(maxUsage) || 100,
                    usageCount: 0,
                    expiryDate,
                    isActive: true,
                    createdAt: new Date().toISOString(),
                    vendorId: "admin",
                    vendorName: "✦ Indonesia Luxe",
                    approvalStatus: "approved",
                    approvedAt: new Date().toISOString(),
                  };
                  saveGiftCard(newGC);
                  toast.success("Gift card Indonesia Luxe berhasil dibuat & langsung aktif!");
                  setAdminGCForm({ code: "", initialValue: "", maxUsage: "100", expiryDate: "" });
                  setShowAdminGCForm(false);
                  reloadPromos();
                };

                const handleApprovePromo = (id: string, approved: boolean) => {
                  openConfirm({
                    title: approved ? "Approve Kode Promo?" : "Reject Kode Promo?",
                    message: approved
                      ? "Kode promo akan aktif dan bisa digunakan pelanggan di checkout."
                      : "Kode promo akan ditolak. Vendor bisa mengajukan ulang.",
                    confirmLabel: approved ? "Ya, Approve" : "Ya, Reject",
                    confirmColor: approved ? "bg-emerald-500 hover:bg-emerald-600" : "bg-red-500 hover:bg-red-600",
                    withRemark: !approved,
                    remarkLabel: "Alasan Penolakan (terlihat vendor)",
                    remarkPlaceholder: "Contoh: Kode promo tidak sesuai kebijakan platform...",
                    onConfirm: (remark) => {
                      closeConfirm();
                      approveVendorPromo(id, approved, remark);
                      toast.success(approved ? "Kode promo diapprove!" : "Kode promo ditolak.");
                      reloadPromos();
                    },
                  });
                };

                const handleDeletePromoAdmin = (id: string) => {
                  openConfirm({
                    title: "Hapus Kode Promo?",
                    message: "Kode promo akan dihapus permanen.",
                    confirmLabel: "Ya, Hapus",
                    confirmColor: "bg-red-600 hover:bg-red-700",
                    onConfirm: () => {
                      closeConfirm();
                      deleteVendorPromo(id);
                      toast.success("Kode promo dihapus.");
                      reloadPromos();
                    },
                  });
                };

                const handleApproveGC = (id: string, approved: boolean) => {
                  openConfirm({
                    title: approved ? "Approve Gift Card?" : "Reject Gift Card?",
                    message: approved
                      ? "Gift card akan aktif dan bisa digunakan pelanggan di checkout."
                      : "Gift card akan ditolak. Vendor bisa mengajukan ulang.",
                    confirmLabel: approved ? "Ya, Approve" : "Ya, Reject",
                    confirmColor: approved ? "bg-emerald-500 hover:bg-emerald-600" : "bg-red-500 hover:bg-red-600",
                    withRemark: !approved,
                    remarkLabel: "Alasan Penolakan (terlihat vendor)",
                    remarkPlaceholder: "Contoh: Nominal gift card tidak sesuai batas yang diizinkan...",
                    onConfirm: (remark) => {
                      closeConfirm();
                      approveGiftCard(id, approved, remark);
                      toast.success(approved ? "Gift card diapprove!" : "Gift card ditolak.");
                      reloadPromos();
                    },
                  });
                };

                const handleDeleteGCAdmin = (id: string) => {
                  openConfirm({
                    title: "Hapus Gift Card?",
                    message: "Gift card akan dihapus permanen.",
                    confirmLabel: "Ya, Hapus",
                    confirmColor: "bg-red-600 hover:bg-red-700",
                    onConfirm: () => {
                      closeConfirm();
                      deleteGiftCard(id);
                      toast.success("Gift card dihapus.");
                      reloadPromos();
                    },
                  });
                };

                return (
                  <div className="space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div>
                        <h2 className="text-gray-800 flex items-center gap-2"><Tag className="w-5 h-5 text-[#b8860b]" /> Manajemen Promo & Gift Card</h2>
                        <p className="text-xs text-gray-400 mt-0.5">Buat promo Indonesia Luxe sendiri atau review & setujui pengajuan dari vendor</p>
                      </div>
                      <button onClick={reloadPromos} className="text-xs text-[#b8860b] border border-amber-200 px-3 py-1.5 rounded-xl hover:bg-amber-50 transition">Refresh</button>
                    </div>

                    <div className="flex gap-1 bg-gray-100 rounded-xl p-1">
                      {[
                        { id: "promos" as const, label: "Kode Promo", icon: Tag, pending: promoCounts.pending },
                        { id: "giftcards" as const, label: "Gift Cards", icon: Gift, pending: gcCounts.pending },
                      ].map((tab) => (
                        <button key={tab.id} onClick={() => setPromoSubTab(tab.id)}
                          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm transition ${promoSubTab === tab.id ? "bg-white text-[#b8860b] shadow-sm" : "text-gray-500 hover:text-gray-700"}`}>
                          <tab.icon className="w-4 h-4" />
                          <span>{tab.label}</span>
                          {tab.pending > 0 && <span className="bg-red-500 text-white text-[10px] rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center">{tab.pending}</span>}
                        </button>
                      ))}
                    </div>

                    {/* ── Kode Promo ── */}
                    {promoSubTab === "promos" && (
                      <div className="space-y-3">
                        {/* ── Buat Promo Admin ── */}
                        <div className="bg-gradient-to-br from-amber-50 to-yellow-50 border border-amber-200 rounded-2xl p-4">
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 bg-[#b8860b] rounded-xl flex items-center justify-center shrink-0">
                                <Tag className="w-4 h-4 text-white" />
                              </div>
                              <div>
                                <p className="text-sm text-gray-800">Buat Promo Indonesia Luxe</p>
                                <p className="text-[11px] text-gray-400">Langsung aktif & berlaku di seluruh checkout</p>
                              </div>
                            </div>
                            <button
                              onClick={() => { setShowAdminPromoForm(!showAdminPromoForm); setShowAdminGCForm(false); }}
                              className={`flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl transition w-full sm:w-auto justify-center ${showAdminPromoForm ? "bg-gray-200 text-gray-600" : "bg-[#b8860b] text-white hover:bg-[#9a7009]"}`}
                            >
                              {showAdminPromoForm ? <><X className="w-3.5 h-3.5" /> Tutup</> : <><PlusCircle className="w-3.5 h-3.5" /> Buat Promo</>}
                            </button>
                          </div>

                          {showAdminPromoForm && (
                            <div className="bg-white rounded-xl border border-amber-100 p-4 space-y-3">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                  <label className="text-[11px] text-gray-500 uppercase tracking-wider">Kode Promo *</label>
                                  <div className="flex gap-1 mt-1">
                                    <input
                                      value={adminPromoForm.code}
                                      onChange={e => setAdminPromoForm(f => ({ ...f, code: e.target.value.toUpperCase() }))}
                                      placeholder="LUXE2026"
                                      className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm uppercase font-mono outline-none focus:ring-2 focus:ring-amber-200"
                                    />
                                    <button
                                      onClick={() => setAdminPromoForm(f => ({ ...f, code: generateCode("LUXE") }))}
                                      className="px-2 border border-gray-200 rounded-lg text-xs text-gray-500 hover:bg-gray-50"
                                      title="Generate otomatis"
                                    >↺</button>
                                  </div>
                                </div>
                                <div>
                                  <label className="text-[11px] text-gray-500 uppercase tracking-wider">Tipe Diskon *</label>
                                  <select
                                    value={adminPromoForm.discountType}
                                    onChange={e => setAdminPromoForm(f => ({ ...f, discountType: e.target.value as "percent" | "flat" }))}
                                    className="w-full mt-1 border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-200"
                                  >
                                    <option value="percent">Persen (%)</option>
                                    <option value="flat">Flat (Rp)</option>
                                  </select>
                                </div>
                              </div>

                              <div>
                                <label className="text-[11px] text-gray-500 uppercase tracking-wider">Deskripsi / Label *</label>
                                <input
                                  value={adminPromoForm.label}
                                  onChange={e => setAdminPromoForm(f => ({ ...f, label: e.target.value }))}
                                  placeholder="Diskon 20% semua tour – Spesial Lebaran"
                                  className="w-full mt-1 border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-200"
                                />
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                  <label className="text-[11px] text-gray-500 uppercase tracking-wider">
                                    Nilai Diskon * {adminPromoForm.discountType === "percent" ? "(%)" : "(Rp)"}
                                  </label>
                                  <input
                                    type="number"
                                    value={adminPromoForm.discountValue}
                                    onChange={e => setAdminPromoForm(f => ({ ...f, discountValue: e.target.value }))}
                                    placeholder={adminPromoForm.discountType === "percent" ? "20" : "100000"}
                                    className="w-full mt-1 border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-200"
                                  />
                                </div>
                                <div>
                                  <label className="text-[11px] text-gray-500 uppercase tracking-wider">Min. Pembelian (Rp)</label>
                                  <input
                                    type="number"
                                    value={adminPromoForm.minPrice}
                                    onChange={e => setAdminPromoForm(f => ({ ...f, minPrice: e.target.value }))}
                                    placeholder="500000"
                                    className="w-full mt-1 border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-200"
                                  />
                                </div>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                  <label className="text-[11px] text-gray-500 uppercase tracking-wider">Kategori Tour (opsional)</label>
                                  <select
                                    value={adminPromoForm.category}
                                    onChange={e => setAdminPromoForm(f => ({ ...f, category: e.target.value }))}
                                    className="w-full mt-1 border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-200"
                                  >
                                    <option value="">Semua Kategori</option>
                                    {CATEGORIES_LIST.map(c => <option key={c} value={c}>{c}</option>)}
                                  </select>
                                </div>
                                <div>
                                  <label className="text-[11px] text-gray-500 uppercase tracking-wider">Nama Grup Promo</label>
                                  <input
                                    value={adminPromoForm.promoGroup}
                                    onChange={e => setAdminPromoForm(f => ({ ...f, promoGroup: e.target.value }))}
                                    placeholder="Indonesia Luxe"
                                    className="w-full mt-1 border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-200"
                                  />
                                </div>
                              </div>

                              <div>
                                <label className="text-[11px] text-gray-500 uppercase tracking-wider">Periode Berlaku</label>
                                <input
                                  value={adminPromoForm.period}
                                  onChange={e => setAdminPromoForm(f => ({ ...f, period: e.target.value }))}
                                  placeholder="01 Jan – 31 Des 2026"
                                  className="w-full mt-1 border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-200"
                                />
                              </div>

                              <div className="flex gap-2 pt-1">
                                <button onClick={() => setShowAdminPromoForm(false)} className="flex-1 py-2 border border-gray-200 rounded-xl text-sm text-gray-500 hover:bg-gray-50 transition">Batal</button>
                                <button onClick={handleCreateAdminPromo} className="flex-1 py-2 bg-[#b8860b] hover:bg-[#9a7009] text-white rounded-xl text-sm flex items-center justify-center gap-2 transition">
                                  <Save className="w-4 h-4" /> Simpan & Aktifkan
                                </button>
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="grid grid-cols-3 gap-3">
                          {[
                            { label: "Pending", value: promoCounts.pending, color: "text-amber-600", bg: "bg-amber-50 border-amber-100" },
                            { label: "Approved", value: promoCounts.approved, color: "text-emerald-600", bg: "bg-emerald-50 border-emerald-100" },
                            { label: "Rejected", value: promoCounts.rejected, color: "text-red-500", bg: "bg-red-50 border-red-100" },
                          ].map(s => (
                            <div key={s.label} className={`rounded-xl border p-3 text-center ${s.bg}`}>
                              <p className={`text-xl ${s.color}`}>{s.value}</p>
                              <p className="text-[10px] text-gray-400 uppercase tracking-wider mt-0.5">{s.label}</p>
                            </div>
                          ))}
                        </div>

                        {vendorPromos.length === 0 ? (
                          <div className="bg-white rounded-xl border border-gray-200 py-16 text-center">
                            <Tag className="w-8 h-8 text-gray-200 mx-auto mb-3" />
                            <p className="text-sm text-gray-400">Belum ada pengajuan kode promo dari vendor</p>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {vendorPromos.map((p) => (
                              <motion.div key={p.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                                className="bg-white border border-gray-200 rounded-xl p-4 flex items-start gap-3">
                                <div className={`w-10 h-10 shrink-0 rounded-xl flex items-center justify-center ${p.discountType === "percent" ? "bg-amber-50 text-amber-600" : "bg-emerald-50 text-emerald-600"}`}>
                                  {p.discountType === "percent" ? <Percent className="w-5 h-5" /> : <DollarSign className="w-5 h-5" />}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="font-mono text-sm text-gray-900 tracking-wider">{p.code}</span>
                                    {p.vendorId === "admin" && <span className="inline-flex items-center gap-1 text-[10px] bg-[#b8860b]/10 text-[#b8860b] border border-[#b8860b]/20 px-2 py-0.5 rounded-full">✦ Indonesia Luxe</span>}
                                    {p.approvalStatus === "approved" && <span className="inline-flex items-center gap-1 text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full"><ShieldCheck className="w-3 h-3" /> Approved</span>}
                                    {p.approvalStatus === "pending" && <span className="inline-flex items-center gap-1 text-[10px] bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full"><Clock className="w-3 h-3" /> Pending</span>}
                                    {p.approvalStatus === "rejected" && <span className="inline-flex items-center gap-1 text-[10px] bg-red-50 text-red-600 border border-red-200 px-2 py-0.5 rounded-full"><ShieldX className="w-3 h-3" /> Rejected</span>}
                                  </div>
                                  <p className="text-xs text-gray-500 mt-0.5">{p.label}</p>
                                  <div className="flex flex-wrap gap-x-3 mt-1 text-[11px] text-gray-400">
                                    <span>{p.vendorId === "admin" ? "Dibuat oleh" : "Vendor"}: <span className="text-gray-600">{p.vendorName || p.vendorId}</span></span>
                                    <span>{p.discountType === "percent" ? `${p.discountValue}%` : `Rp ${p.discountValue.toLocaleString("id-ID")}`}</span>
                                    {p.minPrice > 0 && <span>Min Rp {p.minPrice.toLocaleString("id-ID")}</span>}
                                    {p.category && <span>{p.category}</span>}
                                    {p.period && <span>{p.period}</span>}
                                  </div>
                                  {p.adminRemark && <p className="text-[11px] text-gray-400 mt-1 italic">Catatan admin: {p.adminRemark}</p>}
                                  <p className="text-[11px] text-gray-300 mt-0.5">Diajukan: {new Date(p.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</p>
                                  {/* Action buttons — di bawah konten agar tidak overflow di mobile */}
                                  <div className="flex flex-wrap gap-2 mt-3">
                                    {p.approvalStatus !== "approved" && (
                                      <button onClick={() => handleApprovePromo(p.id, true)}
                                        className="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white text-xs px-3 py-1.5 rounded-lg transition">
                                        <CheckCircle className="w-3.5 h-3.5" /> Approve
                                      </button>
                                    )}
                                    {p.approvalStatus !== "rejected" && (
                                      <button onClick={() => handleApprovePromo(p.id, false)}
                                        className="flex items-center gap-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs px-3 py-1.5 rounded-lg transition">
                                        <XCircle className="w-3.5 h-3.5" /> Reject
                                      </button>
                                    )}
                                    <button onClick={() => handleDeletePromoAdmin(p.id)} className="p-1.5 hover:bg-red-50 rounded-lg transition">
                                      <Trash2 className="w-3.5 h-3.5 text-red-400" />
                                    </button>
                                  </div>
                                </div>
                              </motion.div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* ── Gift Cards ── */}
                    {promoSubTab === "giftcards" && (
                      <div className="space-y-3">
                        {/* ── Buat Gift Card Admin ── */}
                        <div className="bg-gradient-to-br from-purple-50 to-violet-50 border border-purple-200 rounded-2xl p-4">
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 bg-purple-600 rounded-xl flex items-center justify-center shrink-0">
                                <Gift className="w-4 h-4 text-white" />
                              </div>
                              <div>
                                <p className="text-sm text-gray-800">Buat Gift Card Indonesia Luxe</p>
                                <p className="text-[11px] text-gray-400">Langsung aktif & bisa digunakan traveler di checkout</p>
                              </div>
                            </div>
                            <button
                              onClick={() => { setShowAdminGCForm(!showAdminGCForm); setShowAdminPromoForm(false); }}
                              className={`flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl transition w-full sm:w-auto justify-center ${showAdminGCForm ? "bg-gray-200 text-gray-600" : "bg-purple-600 text-white hover:bg-purple-700"}`}
                            >
                              {showAdminGCForm ? <><X className="w-3.5 h-3.5" /> Tutup</> : <><PlusCircle className="w-3.5 h-3.5" /> Buat Gift Card</>}
                            </button>
                          </div>

                          {showAdminGCForm && (
                            <div className="bg-white rounded-xl border border-purple-100 p-4 space-y-3">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                  <label className="text-[11px] text-gray-500 uppercase tracking-wider">Kode Gift Card *</label>
                                  <div className="flex gap-1 mt-1">
                                    <input
                                      value={adminGCForm.code}
                                      onChange={e => setAdminGCForm(f => ({ ...f, code: e.target.value.toUpperCase() }))}
                                      placeholder="LUXEGIFT2026"
                                      className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm uppercase font-mono outline-none focus:ring-2 focus:ring-purple-200"
                                    />
                                    <button
                                      onClick={() => setAdminGCForm(f => ({ ...f, code: generateCode("GIFT") }))}
                                      className="px-2 border border-gray-200 rounded-lg text-xs text-gray-500 hover:bg-gray-50"
                                      title="Generate otomatis"
                                    >↺</button>
                                  </div>
                                </div>
                                <div>
                                  <label className="text-[11px] text-gray-500 uppercase tracking-wider">Nilai (Rp) *</label>
                                  <input
                                    type="number"
                                    value={adminGCForm.initialValue}
                                    onChange={e => setAdminGCForm(f => ({ ...f, initialValue: e.target.value }))}
                                    placeholder="200000"
                                    className="w-full mt-1 border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-purple-200"
                                  />
                                </div>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                  <label className="text-[11px] text-gray-500 uppercase tracking-wider">Maks. Pengguna</label>
                                  <input
                                    type="number"
                                    value={adminGCForm.maxUsage}
                                    onChange={e => setAdminGCForm(f => ({ ...f, maxUsage: e.target.value }))}
                                    placeholder="100"
                                    className="w-full mt-1 border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-purple-200"
                                  />
                                  <p className="text-[10px] text-gray-400 mt-0.5">Berapa traveler yang bisa pakai kode ini</p>
                                </div>
                                <div>
                                  <label className="text-[11px] text-gray-500 uppercase tracking-wider">Kadaluarsa *</label>
                                  <input
                                    type="date"
                                    value={adminGCForm.expiryDate}
                                    onChange={e => setAdminGCForm(f => ({ ...f, expiryDate: e.target.value }))}
                                    className="w-full mt-1 border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-purple-200"
                                  />
                                </div>
                              </div>

                              <div className="flex gap-2 pt-1">
                                <button onClick={() => setShowAdminGCForm(false)} className="flex-1 py-2 border border-gray-200 rounded-xl text-sm text-gray-500 hover:bg-gray-50 transition">Batal</button>
                                <button onClick={handleCreateAdminGC} className="flex-1 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-sm flex items-center justify-center gap-2 transition">
                                  <Save className="w-4 h-4" /> Simpan & Aktifkan
                                </button>
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="grid grid-cols-3 gap-3">
                          {[
                            { label: "Pending", value: gcCounts.pending, color: "text-amber-600", bg: "bg-amber-50 border-amber-100" },
                            { label: "Approved", value: gcCounts.approved, color: "text-emerald-600", bg: "bg-emerald-50 border-emerald-100" },
                            { label: "Rejected", value: gcCounts.rejected, color: "text-red-500", bg: "bg-red-50 border-red-100" },
                          ].map(s => (
                            <div key={s.label} className={`rounded-xl border p-3 text-center ${s.bg}`}>
                              <p className={`text-xl ${s.color}`}>{s.value}</p>
                              <p className="text-[10px] text-gray-400 uppercase tracking-wider mt-0.5">{s.label}</p>
                            </div>
                          ))}
                        </div>

                        {vendorGiftCards.length === 0 ? (
                          <div className="bg-white rounded-xl border border-gray-200 py-16 text-center">
                            <Gift className="w-8 h-8 text-gray-200 mx-auto mb-3" />
                            <p className="text-sm text-gray-400">Belum ada pengajuan gift card dari vendor</p>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {vendorGiftCards.map((g) => {
                              const expired = new Date(g.expiryDate) < new Date();
                              return (
                                <motion.div key={g.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                                  className="bg-white border border-gray-200 rounded-xl p-4">
                                  <div className="flex items-start justify-between mb-3">
                                    <div className="flex items-center gap-2">
                                      <div className="w-9 h-9 bg-purple-50 rounded-xl flex items-center justify-center">
                                        <Gift className="w-4 h-4 text-purple-500" />
                                      </div>
                                      <div>
                                        <span className="font-mono text-sm text-gray-900 tracking-wider">{g.code}</span>
                                        <div className="mt-0.5 flex flex-wrap gap-1">
                                          {g.vendorId === "admin" && <span className="inline-flex items-center gap-1 text-[10px] bg-[#b8860b]/10 text-[#b8860b] border border-[#b8860b]/20 px-2 py-0.5 rounded-full">✦ Indonesia Luxe</span>}
                                          {g.approvalStatus === "approved" && <span className="inline-flex items-center gap-1 text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full"><ShieldCheck className="w-3 h-3" /> Approved</span>}
                                          {g.approvalStatus === "pending" && <span className="inline-flex items-center gap-1 text-[10px] bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full"><Clock className="w-3 h-3" /> Pending</span>}
                                          {g.approvalStatus === "rejected" && <span className="inline-flex items-center gap-1 text-[10px] bg-red-50 text-red-600 border border-red-200 px-2 py-0.5 rounded-full"><ShieldX className="w-3 h-3" /> Rejected</span>}
                                        </div>
                                      </div>
                                    </div>
                                    <button onClick={() => handleDeleteGCAdmin(g.id)} className="p-1 hover:bg-red-50 rounded">
                                      <Trash2 className="w-3.5 h-3.5 text-red-400" />
                                    </button>
                                  </div>
                                  <div className="space-y-1 text-xs mb-3">
                                    <div className="flex justify-between text-gray-500">
                                      <span>{g.vendorId === "admin" ? "Dibuat oleh" : "Vendor"}</span>
                                      <span className="text-gray-700">{g.vendorName || g.vendorId}</span>
                                    </div>
                                    <div className="flex justify-between text-gray-500">
                                      <span>Nominal / Pengguna</span>
                                      <span className="text-gray-900">Rp {g.initialValue.toLocaleString("id-ID")}</span>
                                    </div>
                                    <div className="flex justify-between text-gray-500">
                                      <span>Kuota Penggunaan</span>
                                      <span className="text-gray-700">{g.usageCount}/{g.maxUsage} ({g.maxUsage - g.usageCount} sisa)</span>
                                    </div>
                                    <div className="w-full h-1 bg-gray-100 rounded-full overflow-hidden my-0.5">
                                      <div className="h-full bg-purple-400 rounded-full" style={{ width: `${g.maxUsage > 0 ? Math.round((g.usageCount / g.maxUsage) * 100) : 0}%` }} />
                                    </div>
                                    <div className="flex justify-between text-gray-500">
                                      <span>Masa Berlaku</span>
                                      <span className={expired ? "text-red-500" : "text-gray-700"}>
                                        {expired ? "Kadaluarsa · " : ""}{new Date(g.expiryDate).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                                      </span>
                                    </div>
                                    <div className="flex justify-between text-gray-500">
                                      <span>Diajukan</span>
                                      <span className="text-gray-500">{new Date(g.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</span>
                                    </div>
                                  </div>
                                  {g.adminRemark && <p className="text-[11px] text-gray-400 mb-2 italic">Catatan: {g.adminRemark}</p>}
                                  <div className="flex gap-2">
                                    {g.approvalStatus !== "approved" && (
                                      <button onClick={() => handleApproveGC(g.id, true)}
                                        className="flex-1 flex items-center justify-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white text-xs py-2 rounded-lg transition">
                                        <CheckCircle className="w-3.5 h-3.5" /> Approve
                                      </button>
                                    )}
                                    {g.approvalStatus !== "rejected" && (
                                      <button onClick={() => handleApproveGC(g.id, false)}
                                        className="flex-1 flex items-center justify-center gap-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs py-2 rounded-lg transition">
                                        <XCircle className="w-3.5 h-3.5" /> Reject
                                      </button>
                                    )}
                                  </div>
                                </motion.div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* ══════════ PERSETUJUAN HARGA ══════════ */}
              {activeTab === "prices" && (
                <AdminPriceApproval onRefresh={fetchAll} openConfirm={openConfirm} closeConfirm={closeConfirm} />
              )}

              {/* ══════════ WITHDRAWALS ══════════ */}
              {activeTab === "withdrawals" && (() => {
                const pendingWds  = withdrawals.filter(w => w.status === "pending");
                const approvedWds = withdrawals.filter(w => w.status === "approved");
                const rejectedWds = withdrawals.filter(w => w.status === "rejected");

                const handleProcessWithdrawal = (id: string, approve: boolean) => {
                  openConfirm({
                    title: approve ? "Approve Penarikan Dana?" : "Reject Penarikan Dana?",
                    message: approve
                      ? "Dana akan dikirim ke rekening vendor. Pastikan transfer sudah dilakukan."
                      : "Penarikan akan ditolak dan saldo akan dikembalikan ke wallet vendor.",
                    confirmLabel: approve ? "Ya, Approve & Transfer" : "Ya, Reject",
                    confirmColor: approve ? "bg-emerald-500 hover:bg-emerald-600" : "bg-red-500 hover:bg-red-600",
                    withRemark: !approve,
                    remarkLabel: "Alasan Penolakan (terlihat vendor)",
                    remarkPlaceholder: "Contoh: Nomor rekening tidak valid...",
                    onConfirm: (remark) => {
                      closeConfirm();
                      const ok = processWithdrawal(id, approve, remark);
                      if (ok) {
                        toast.success(approve ? "Penarikan diapprove! Segera lakukan transfer." : "Penarikan ditolak. Saldo dikembalikan.");
                        reloadWithdrawals();
                      }
                    },
                  });
                };

                return (
                  <div className="space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div>
                        <h2 className="text-gray-800 flex items-center gap-2"><Wallet className="w-5 h-5 text-[#b8860b]" /> Manajemen Penarikan Dana Vendor</h2>
                        <p className="text-xs text-gray-400 mt-0.5">Review dan proses permintaan penarikan dana dari vendor</p>
                      </div>
                      <button onClick={reloadWithdrawals} className="text-xs text-[#b8860b] border border-amber-200 px-3 py-1.5 rounded-xl hover:bg-amber-50 transition">Refresh</button>
                    </div>

                    {/* Stats */}
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        { label: "Pending", value: pendingWds.length, color: "text-amber-600", bg: "bg-amber-50 border-amber-100" },
                        { label: "Approved", value: approvedWds.length, color: "text-emerald-600", bg: "bg-emerald-50 border-emerald-100" },
                        { label: "Rejected", value: rejectedWds.length, color: "text-red-500", bg: "bg-red-50 border-red-100" },
                      ].map(s => (
                        <div key={s.label} className={`rounded-xl border p-3 text-center ${s.bg}`}>
                          <p className={`text-xl ${s.color}`}>{s.value}</p>
                          <p className="text-[10px] text-gray-400 uppercase tracking-wider mt-0.5">{s.label}</p>
                        </div>
                      ))}
                    </div>

                    {withdrawals.length === 0 ? (
                      <div className="bg-white rounded-xl border border-gray-200 py-16 text-center">
                        <Wallet className="w-8 h-8 text-gray-200 mx-auto mb-3" />
                        <p className="text-sm text-gray-400">Belum ada permintaan penarikan dana dari vendor</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {[...pendingWds, ...approvedWds, ...rejectedWds].map((wd) => (
                          <motion.div key={wd.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                            className="bg-white border border-gray-200 rounded-xl p-5">
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${wd.status === "pending" ? "bg-amber-50" : wd.status === "approved" ? "bg-emerald-50" : "bg-red-50"}`}>
                                  {wd.status === "pending"  ? <Clock className={`w-5 h-5 text-amber-500`} /> :
                                   wd.status === "approved" ? <CheckCircle className={`w-5 h-5 text-emerald-600`} /> :
                                                              <XCircle className={`w-5 h-5 text-red-500`} />}
                                </div>
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="text-gray-900">{wd.vendorName}</span>
                                    {wd.status === "pending" && <span className="inline-flex items-center gap-1 text-[10px] bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full"><Clock className="w-3 h-3" /> Pending</span>}
                                    {wd.status === "approved" && <span className="inline-flex items-center gap-1 text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full"><CheckCircle className="w-3 h-3" /> Approved</span>}
                                    {wd.status === "rejected" && <span className="inline-flex items-center gap-1 text-[10px] bg-red-50 text-red-600 border border-red-200 px-2 py-0.5 rounded-full"><XCircle className="w-3 h-3" /> Rejected</span>}
                                  </div>
                                  {wd.vendorEmail && <p className="text-xs text-gray-400">{wd.vendorEmail}</p>}
                                </div>
                              </div>
                              <p className="text-amber-700 shrink-0 ml-3">Rp {wd.amount.toLocaleString("id-ID")}</p>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs mb-3">
                              <div className="bg-gray-50 rounded-lg px-3 py-2">
                                <p className="text-gray-400 mb-0.5">Bank</p>
                                <p className="text-gray-700">{wd.bankName}</p>
                              </div>
                              <div className="bg-gray-50 rounded-lg px-3 py-2">
                                <p className="text-gray-400 mb-0.5">No. Rekening</p>
                                <p className="text-gray-700 font-mono">{wd.accountNumber}</p>
                              </div>
                              <div className="bg-gray-50 rounded-lg px-3 py-2">
                                <p className="text-gray-400 mb-0.5">A/N</p>
                                <p className="text-gray-700">{wd.accountName}</p>
                              </div>
                              <div className="bg-gray-50 rounded-lg px-3 py-2">
                                <p className="text-gray-400 mb-0.5">Diajukan</p>
                                <p className="text-gray-600">{new Date(wd.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</p>
                              </div>
                            </div>

                            {wd.notes && <p className="text-xs text-gray-500 mb-3 bg-blue-50 border border-blue-100 rounded-lg px-3 py-2">📝 {wd.notes}</p>}
                            {wd.adminRemark && <p className="text-xs text-red-500 mb-3 bg-red-50 border border-red-100 rounded-lg px-3 py-2">💬 Admin: {wd.adminRemark}</p>}
                            {wd.processedAt && <p className="text-[11px] text-gray-400 mb-2">Diproses: {new Date(wd.processedAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</p>}

                            {wd.status === "pending" && (
                              <div className="flex gap-2 pt-3 border-t border-gray-100">
                                <button onClick={() => handleProcessWithdrawal(wd.id, true)}
                                  className="flex-1 flex items-center justify-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white text-xs py-2.5 rounded-xl transition">
                                  <CheckCircle className="w-3.5 h-3.5" /> Approve & Transfer
                                </button>
                                <button onClick={() => handleProcessWithdrawal(wd.id, false)}
                                  className="flex-1 flex items-center justify-center gap-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs py-2.5 rounded-xl transition">
                                  <XCircle className="w-3.5 h-3.5" /> Reject
                                </button>
                              </div>
                            )}
                          </motion.div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* ══════════ REPORTS ══════════ */}
              {activeTab === "reports" && (
                <div className="space-y-4" ref={reportRef}>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <h2 className="text-gray-800 flex items-center gap-2"><FileText className="w-5 h-5 text-[#b8860b]" /> {t("admin.monthlyReport")}</h2>
                      <p className="text-xs text-gray-400 mt-0.5">{t("admin.analyticsSubtitle")}</p>
                    </div>
                    <div className="flex gap-2 flex-wrap">
                      <select value={selectedMonth} onChange={(e) => setSelectedMonth(parseInt(e.target.value))} className="border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none bg-white text-gray-700 focus:border-[#b8860b] transition">
                        {MONTH_NAMES.map((m, i) => <option key={i} value={i}>{m}</option>)}
                      </select>
                      <select value={selectedYear} onChange={(e) => setSelectedYear(parseInt(e.target.value))} className="border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none bg-white text-gray-700 focus:border-[#b8860b] transition">
                        {[2024, 2025, 2026].map((y) => <option key={y} value={y}>{y}</option>)}
                      </select>
                      <button onClick={handleExportPDF} className="flex items-center gap-2 bg-[#0f1117] hover:bg-[#1a1d2e] text-white px-4 py-2 rounded-xl text-xs transition group">
                        <Download className="w-3.5 h-3.5 text-[#e6b325] group-hover:animate-bounce" />
                        {t("admin.exportPDF")}
                      </button>
                    </div>
                  </div>

                  <KpiStrip items={[
                    { label: t("admin.totalTransactions"), value: monthlyOrders.length, sub: `${MONTH_NAMES[selectedMonth]} ${selectedYear}` },
                    { label: t("admin.totalRevenue"),      value: fmtRp(monthlyRevenue), sub: t("admin.confirmed") },
                    { label: "Confirmed", value: monthlyOrders.filter((o) => o.paymentStatus === "confirmed").length, sub: t("admin.successTx") },
                    { label: "Pending",   value: monthlyOrders.filter((o) => o.paymentStatus === "pending").length, sub: t("admin.awaitingVerification") },
                  ]} />

                  <div className="grid lg:grid-cols-3 gap-4">
                    <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <h3 className="text-gray-800 text-sm">{t("admin.dailyTrend")}</h3>
                          <p className="text-xs text-gray-400 mt-0.5">{t("admin.dailyTrendSub")}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="flex items-center gap-1 text-[11px] text-gray-500"><span className="w-3 h-3 rounded-sm inline-block bg-[#b8860b]/80" /> Revenue</span>
                          <span className="flex items-center gap-1 text-[11px] text-gray-500"><span className="w-3 h-1.5 rounded-full inline-block bg-[#10b981]" /> Transaksi</span>
                        </div>
                      </div>
                      {(() => {
                        const totalRev = dailyChartData.reduce((s, d) => s + d.revenue, 0);
                        const totalTrx = dailyChartData.reduce((s, d) => s + d.transaksi, 0);
                        const activeDays = dailyChartData.filter((d) => d.transaksi > 0).length;
                        return (
                          <>
                            <div className="grid grid-cols-3 gap-2 mb-5">
                              <div className="bg-amber-50 rounded-xl p-3 border border-amber-100">
                                <p className="text-[10px] text-amber-600 mb-0.5">Total Revenue</p>
                                <p className="text-sm text-amber-800">{fmtRp(totalRev)}</p>
                              </div>
                              <div className="bg-emerald-50 rounded-xl p-3 border border-emerald-100">
                                <p className="text-[10px] text-emerald-600 mb-0.5">Total Transaksi</p>
                                <p className="text-sm text-emerald-800">{totalTrx} order</p>
                              </div>
                              <div className="bg-indigo-50 rounded-xl p-3 border border-indigo-100">
                                <p className="text-[10px] text-indigo-600 mb-0.5">Hari Aktif</p>
                                <p className="text-sm text-indigo-800">{activeDays} hari</p>
                              </div>
                            </div>
                            {totalTrx > 0 ? (
                              <ResponsiveContainer width="100%" height={200}>
                                <ComposedChart id={`rpt-composed-${uid}`} data={dailyChartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                                  <XAxis dataKey="label" tick={{ fontSize: 9, fill: "#9ca3af" }} axisLine={false} tickLine={false} interval={4} />
                                  <YAxis yAxisId="left" tick={{ fontSize: 9, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                                  <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 9, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                                  <Tooltip content={<ChartTooltip />} />
                                  <Bar yAxisId="left" dataKey="revenue" name="Revenue" fill="#b8860b" opacity={0.8} radius={[3, 3, 0, 0]} />
                                  <Line yAxisId="right" type="monotone" dataKey="transaksi" name="Transaksi" stroke="#10b981" strokeWidth={2} dot={false} />
                                </ComposedChart>
                              </ResponsiveContainer>
                            ) : (
                              <div className="h-[200px] flex items-center justify-center"><p className="text-gray-300 text-sm">Belum ada data</p></div>
                            )}
                          </>
                        );
                      })()}
                    </div>

                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                      <h3 className="text-gray-800 text-sm mb-4">{t("admin.orderStatusDist")}</h3>
                      {statusDonutData.some(d => d.value > 0) ? (
                        <>
                          <ResponsiveContainer width="100%" height={150}>
                            <PieChart id={`rpt-pie-${uid}`}>
                              <Pie data={statusDonutData} cx="50%" cy="50%" innerRadius={40} outerRadius={60} paddingAngle={3} dataKey="value">
                                {statusDonutData.map((entry, i) => <Cell key={`rpt-pie-cell-${entry.name ?? i}`} fill={entry.fill} />)}
                              </Pie>
                              <Tooltip content={<ChartTooltip />} />
                            </PieChart>
                          </ResponsiveContainer>
                          <div className="flex flex-col gap-2 mt-2">
                            {statusDonutData.map((d) => (
                              <div key={`rpt-leg-${d.name}`} className="flex items-center justify-between text-xs">
                                <span className="flex items-center gap-1.5 text-gray-600">
                                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: d.fill }} />
                                  {d.name}
                                </span>
                                <div className="flex items-center gap-2">
                                  <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                    <div className="h-full rounded-full" style={{ width: `${monthlyOrders.length > 0 ? (d.value / monthlyOrders.length) * 100 : 0}%`, background: d.fill }} />
                                  </div>
                                  <span className="text-gray-800 w-14 text-right">
                                    {d.value} <span className="text-gray-400">({monthlyOrders.length > 0 ? Math.round((d.value / monthlyOrders.length) * 100) : 0}%)</span>
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </>
                      ) : (
                        <div className="h-[150px] flex items-center justify-center"><p className="text-gray-300 text-sm">Belum ada data</p></div>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-4">
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                      <div className="flex items-start justify-between mb-1">
                        <h3 className="text-gray-800 text-sm">{t("admin.categoryDistribution")}</h3>
                        <span className="text-[10px] text-[#b8860b] bg-amber-50 border border-amber-100 px-2 py-0.5 rounded-full whitespace-nowrap">Klik → lihat paket</span>
                      </div>
                      <p className="text-xs text-gray-400 mb-4">{t("admin.categoryDistributionSub")}</p>
                      {categoryData.length > 0 ? (
                        <>
                          <ResponsiveContainer width="100%" height={240}>
                            <BarChart
                              id={`rpt-bar-${uid}`}
                              data={categoryData}
                              layout="vertical"
                              margin={{ top: 0, right: 44, left: 0, bottom: 0 }}
                              onClick={(data) => {
                                if (data?.activePayload?.[0]) {
                                  const clickedName = data.activePayload[0].payload?.name as string;
                                  const fullCat = categoryData.find(c => c.name === clickedName)?.fullName ?? clickedName;
                                  setActiveTab("tours");
                                  setTourFilter("all");
                                  setTourCategoryFilter(fullCat);
                                  setSelectedTour(null);
                                }
                              }}
                              style={{ cursor: "pointer" }}
                            >
                              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                              <XAxis type="number" tick={{ fontSize: 9, fill: "#9ca3af" }} axisLine={false} tickLine={false} allowDecimals={false} />
                              <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: "#374151" }} axisLine={false} tickLine={false} width={86} />
                              <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(184,134,11,0.06)" }} />
                              <Bar dataKey="jumlah" name="Paket" radius={[0, 6, 6, 0]}>
                                {categoryData.map((entry, i) => <Cell key={`cat-bar-${entry.name ?? i}`} fill={entry.fill} />)}
                                <LabelList dataKey="jumlah" position="right" style={{ fontSize: 12, fontWeight: "700", fill: "#374151" }} />
                              </Bar>
                            </BarChart>
                          </ResponsiveContainer>
                          <p className="text-[10px] text-gray-400 mt-1 text-center">↑ Klik bar untuk langsung melihat daftar paket kategori tersebut</p>
                        </>
                      ) : (
                        <div className="h-[220px] flex items-center justify-center"><p className="text-gray-300 text-sm">Belum ada data</p></div>
                      )}
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
                      <p className="text-sm text-gray-700">Detail Transaksi — {MONTH_NAMES[selectedMonth]} {selectedYear}</p>
                      <span className="text-xs text-gray-400">{monthlyOrders.length} transaksi</span>
                    </div>
                    {monthlyOrders.length === 0 ? (
                      <div className="p-12 text-center"><p className="text-gray-400 text-sm">{t("admin.noDataPeriod")}</p></div>
                    ) : (
                      <>
                        <div className="divide-y divide-gray-50 md:hidden">
                          {monthlyOrders.map((order) => (
                            <button key={order.id} onClick={() => setSelectedOrderDetail(order)} className="w-full text-left px-4 py-3.5 hover:bg-amber-50/40 transition">
                              <div className="flex justify-between items-start mb-1"><p className="text-sm text-gray-800 truncate max-w-[55%]">{order.userName}</p><p className="text-sm text-[#b8860b] shrink-0">{fmtRp(order.totalPrice)}</p></div>
                              <p className="text-xs text-gray-400 mb-1.5 truncate">{order.items?.map((i: any) => i.tourTitle).join(", ")}</p>
                              <div className="flex justify-between items-center"><span className="text-xs text-gray-400">{new Date(order.createdAt).toLocaleDateString("id-ID")}</span><StatusBadge status={order.paymentStatus} /></div>
                            </button>
                          ))}
                        </div>
                        <div className="hidden md:block overflow-x-auto">
                          <table className="w-full text-sm">
                            <thead><tr className="bg-gray-50 text-left text-xs text-gray-400 uppercase tracking-wider"><th className="px-5 py-3">{t("admin.date")}</th><th className="px-5 py-3">{t("admin.customer")}</th><th className="px-5 py-3">Tour</th><th className="px-5 py-3">{t("admin.total")}</th><th className="px-5 py-3">{t("admin.status")}</th></tr></thead>
                            <tbody className="divide-y divide-gray-50">
                              {monthlyOrders.map((order) => (
                                <tr key={order.id} onClick={() => setSelectedOrderDetail(order)} className="hover:bg-amber-50/40 cursor-pointer transition">
                                  <td className="px-5 py-3.5 text-xs text-gray-500 whitespace-nowrap">{new Date(order.createdAt).toLocaleDateString("id-ID")}</td>
                                  <td className="px-5 py-3.5 text-gray-800">{order.userName}</td>
                                  <td className="px-5 py-3.5 text-xs text-gray-500 max-w-[200px] truncate">{order.items?.map((i: any) => i.tourTitle).join(", ")}</td>
                                  <td className="px-5 py-3.5 text-[#b8860b] whitespace-nowrap">{fmtRp(order.totalPrice)}</td>
                                  <td className="px-5 py-3.5"><StatusBadge status={order.paymentStatus} /></td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}

            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Order Detail — Right-side slide panel */}
      <AnimatePresence>
        {selectedOrderDetail && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/40 z-40" onClick={() => setSelectedOrderDetail(null)} />
            <motion.div initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="fixed right-0 top-0 h-full w-full sm:w-[420px] bg-white z-50 flex flex-col shadow-2xl overflow-y-auto">
              <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 shrink-0">
                <h3 className="text-gray-800 text-sm">Detail Pesanan</h3>
                <button onClick={() => setSelectedOrderDetail(null)} className="p-1.5 hover:bg-gray-100 rounded-lg transition"><X className="w-4 h-4 text-gray-400" /></button>
              </div>
              <div className="p-5 space-y-4 flex-1">
                <div>
                  <p className="text-[11px] text-gray-400 uppercase tracking-wider mb-2">Pelanggan</p>
                  <div className="space-y-1">
                    <p className="text-sm text-gray-900">{selectedOrderDetail.userName}</p>
                    <p className="text-xs text-gray-500">{selectedOrderDetail.userEmail}</p>
                    <p className="text-xs text-gray-500">{selectedOrderDetail.userPhone}</p>
                  </div>
                </div>
                <div>
                  <p className="text-[11px] text-gray-400 uppercase tracking-wider mb-2">Paket Dipesan</p>
                  <div className="space-y-2">
                    {selectedOrderDetail.items?.map((item: any, i: number) => (
                      <div key={i} className="bg-gray-50 rounded-xl overflow-hidden border border-gray-100">
                        <div className="flex justify-between items-start text-xs px-3 py-2.5 border-b border-gray-100">
                          <span className="text-gray-700 flex-1 min-w-0 pr-2 font-bold">{item.tourTitle}</span>
                          <div className="text-right shrink-0">
                            <p className="text-gray-500">{item.qty}x</p>
                            <p className="text-[#b8860b]">{fmtRp(item.price)}</p>
                          </div>
                        </div>
                        {/* Participants List */}
                        <div className="p-3 bg-white space-y-2">
                          <p className="text-[10px] text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
                            <Users className="w-3 h-3" /> Daftar Peserta ({item.participants || item.qty} orang)
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {item.participantsList?.length > 0 ? (
                              item.participantsList.map((name: string, pIdx: number) => (
                                <span key={pIdx} className="text-[11px] bg-gray-50 text-gray-700 px-2 py-1 rounded-lg border border-gray-100">
                                  {name}
                                </span>
                              ))
                            ) : (
                              <p className="text-[11px] text-gray-400 italic">Tidak ada detail nama peserta</p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex justify-between items-center bg-amber-50 border border-amber-100 rounded-xl px-4 py-3">
                  <span className="text-sm text-amber-700">Total</span>
                  <span className="text-amber-800">{fmtRp(selectedOrderDetail.totalPrice)}</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-[10px] text-gray-400 mb-1">Status Bayar</p>
                    <StatusBadge status={selectedOrderDetail.paymentStatus} />
                  </div>
                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-[10px] text-gray-400 mb-1">Status Order</p>
                    <StatusBadge status={selectedOrderDetail.orderStatus} />
                  </div>
                </div>
                <div>
                  <p className="text-[11px] text-gray-400 uppercase tracking-wider mb-2">Bukti Pembayaran</p>
                  {selectedOrderDetail.paymentProof ? (
                    <div
                      className="relative group cursor-zoom-in"
                      onClick={() => setShowProof(selectedOrderDetail.paymentProof)}
                    >
                      <img
                        src={selectedOrderDetail.paymentProof}
                        alt="Bukti Transfer"
                        className="w-full max-h-56 object-cover rounded-xl border border-gray-100 group-hover:opacity-90 transition"
                      />
                      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition bg-black/20 rounded-xl">
                        <span className="bg-white/90 text-gray-800 text-xs px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow">
                          <FileText className="w-3.5 h-3.5" /> Perbesar
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="border border-dashed border-gray-200 rounded-xl px-4 py-3 flex items-center gap-2 bg-gray-50/50">
                      <FileText className="w-4 h-4 text-gray-300 shrink-0" />
                      <p className="text-xs text-gray-400">Belum ada bukti transfer</p>
                    </div>
                  )}
                </div>
                {selectedOrderDetail.notes && (
                  <div>
                    <p className="text-[11px] text-gray-400 uppercase tracking-wider mb-1">Catatan</p>
                    <p className="text-xs text-gray-600">{selectedOrderDetail.notes}</p>
                  </div>
                )}
                <p className="text-xs text-gray-400">Tanggal: {new Date(selectedOrderDetail.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</p>
              </div>
              <div className="px-5 pb-5 shrink-0 flex flex-col gap-2 border-t border-gray-100 pt-4">
                <button onClick={() => { handleUpdatePayment(selectedOrderDetail.id, "confirmed"); setSelectedOrderDetail(null); }}
                  className="w-full flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white py-2.5 rounded-xl text-sm transition">
                  <CheckCircle className="w-4 h-4" /> Approve Pembayaran
                </button>
                <button onClick={() => { handleUpdatePayment(selectedOrderDetail.id, "rejected"); setSelectedOrderDetail(null); }}
                  className="w-full flex items-center justify-center gap-2 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 py-2.5 rounded-xl text-sm transition">
                  <XCircle className="w-4 h-4" /> Reject Pembayaran
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Payment Proof Modal */}
      <AnimatePresence>
        {showProof && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
              onClick={() => setShowProof(null)}>
              <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
                className="relative max-w-lg w-full" onClick={e => e.stopPropagation()}>
                <button onClick={() => setShowProof(null)}
                  className="absolute -top-3 -right-3 w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-lg z-10">
                  <X className="w-4 h-4 text-gray-600" />
                </button>
                <img src={showProof} alt="Bukti Pembayaran" className="w-full rounded-2xl shadow-2xl" />
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Confirm Modal */}
      <AnimatePresence>
        {confirmModal && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
              onClick={closeConfirm}>
              <motion.div initial={{ opacity: 0, scale: 0.95, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 10 }}
                className="bg-white rounded-2xl shadow-2xl p-6 max-w-md w-full" onClick={e => e.stopPropagation()}>
                <h3 className="text-gray-900 mb-2">{confirmModal.title}</h3>
                <p className="text-sm text-gray-500 mb-4">{confirmModal.message}</p>

                {confirmModal.withRemark && (
                  <div className="mb-4">
                    <label className="text-xs text-gray-500 block mb-1.5">{confirmModal.remarkLabel}</label>
                    <textarea
                      id="confirm-remark"
                      rows={3}
                      placeholder={confirmModal.remarkPlaceholder}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-[#b8860b] focus:ring-1 focus:ring-amber-200 transition resize-none"
                    />
                  </div>
                )}

                <div className="flex gap-3 justify-end">
                  <button onClick={closeConfirm}
                    className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition">
                    Batal
                  </button>
                  <button
                    onClick={() => {
                      const remark = confirmModal.withRemark
                        ? (document.getElementById("confirm-remark") as HTMLTextAreaElement)?.value
                        : undefined;
                      confirmModal.onConfirm(remark);
                    }}
                    className={`px-4 py-2 text-sm text-white rounded-xl transition ${confirmModal.confirmColor || "bg-[#b8860b] hover:bg-[#9a7209]"}`}>
                    {confirmModal.confirmLabel}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
