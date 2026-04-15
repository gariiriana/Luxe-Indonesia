import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { collection, getDocs, query, where, orderBy, addDoc } from "firebase/firestore";
import { db } from "../lib/firebase";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { ImageWithFallback } from "../components/figma/ImageWithFallback";
import {
  Package, Calendar, Clock, MessageCircle,
  ChevronDown, ChevronUp, ChevronLeft,
  AlertTriangle, Star, CheckCircle, Send, Camera, X, ImagePlus,
} from "lucide-react";

interface OrderItem {
  tourId: string;
  tourTitle: string;
  tourImage: string;
  price: number;
  date: string;
  participants: number;
  vendorName: string;
  category: string;
  subtotal: number;
}

interface Order {
  id: string;
  items: OrderItem[];
  totalPrice: number;
  paymentStatus: "pending" | "confirmed" | "rejected";
  orderStatus: "waiting_confirmation" | "confirmed" | "completed" | "cancelled";
  paymentProof: string;
  createdAt: string;
  userName: string;
  userEmail: string;
  userPhone: string;
  notes: string;
  rejectionReason?: string;
}

const STATUS_MAP: Record<string, { labelKey: string; color: string }> = {
  pending: { labelKey: "bookings.pending", color: "bg-yellow-100 text-yellow-700" },
  confirmed: { labelKey: "bookings.confirmed", color: "bg-green-100 text-green-700" },
  rejected: { labelKey: "bookings.rejected", color: "bg-red-100 text-red-700" },
  waiting_confirmation: { labelKey: "bookings.waitingConfirmation", color: "bg-yellow-100 text-yellow-700" },
  completed: { labelKey: "bookings.completed", color: "bg-blue-100 text-blue-700" },
  cancelled: { labelKey: "bookings.cancelled", color: "bg-gray-100 text-gray-600" },
};

const RATING_LABELS = ["", "Sangat Buruk", "Buruk", "Cukup", "Bagus", "Luar Biasa!"];

// Helper: shorten order ID nicely e.g. "ORD-CONFIRMED-001" → "ORD-001"
const shortOrderId = (id: string) => {
  const parts = id.split("-");
  if (parts.length >= 3) return `${parts[0]}-${parts[parts.length - 1]}`;
  return id.slice(0, 10);
};

export function BookingsPage() {
  const { currentUser, userProfile } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);

  // ── Review state per tourId ─────────────────────────────────────────────
  // key: tourId → { rating, comment, photos }
  const [reviewInputs, setReviewInputs] = useState<Record<string, { rating: number; comment: string; photos: string[] }>>({});
  const [submittingTourId, setSubmittingTourId] = useState<string | null>(null);
  const [reviewedTourIds, setReviewedTourIds] = useState<Set<string>>(new Set());

  // Load already-reviewed tours from localStorage on mount
  useEffect(() => {
    if (!currentUser) return;
    try {
      const local = JSON.parse(localStorage.getItem("iluxe_reviews") || "[]");
      const reviewed = new Set<string>(
        local
          .filter((r: any) => r.userId === currentUser.uid)
          .map((r: any) => r.tourId as string)
      );
      setReviewedTourIds(reviewed);
    } catch {}
  }, [currentUser]);

  // Helper: get or init input for a tourId
  const getInput = (tourId: string) =>
    reviewInputs[tourId] ?? { rating: 5, comment: "", photos: [] };

  const setRating = (tourId: string, rating: number) =>
    setReviewInputs((prev) => ({
      ...prev,
      [tourId]: { ...getInput(tourId), rating },
    }));

  const setComment = (tourId: string, comment: string) =>
    setReviewInputs((prev) => ({
      ...prev,
      [tourId]: { ...getInput(tourId), comment },
    }));

  const addPhotos = (tourId: string, files: FileList) => {
    const current = getInput(tourId).photos;
    const remaining = 4 - current.length;
    if (remaining <= 0) return;
    const toProcess = Array.from(files).slice(0, remaining);
    toProcess.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const base64 = e.target?.result as string;
        setReviewInputs((prev) => {
          const cur = prev[tourId] ?? { rating: 5, comment: "", photos: [] };
          if (cur.photos.length >= 4) return prev;
          return { ...prev, [tourId]: { ...cur, photos: [...cur.photos, base64] } };
        });
      };
      reader.readAsDataURL(file);
    });
  };

  const removePhoto = (tourId: string, idx: number) =>
    setReviewInputs((prev) => {
      const cur = getInput(tourId);
      return { ...prev, [tourId]: { ...cur, photos: cur.photos.filter((_, i) => i !== idx) } };
    });

  const handleSubmitReview = async (tourId: string) => {
    if (!currentUser) return;
    const input = getInput(tourId);
    if (!input.comment.trim()) {
      alert("Tulis ulasan terlebih dahulu ya!");
      return;
    }
    setSubmittingTourId(tourId);
    const displayName =
      (userProfile as any)?.displayName || currentUser.displayName || "Traveler";
    const reviewData = {
      tourId,
      userId: currentUser.uid,
      userName: displayName,
      rating: input.rating,
      comment: input.comment,
      photos: input.photos,
      createdAt: new Date().toISOString(),
      status: "approved" as const,
    };
    let reviewId = "local-" + Date.now().toString(36);
    try {
      const ref = await addDoc(collection(db, "reviews"), reviewData);
      reviewId = ref.id;
    } catch {}
    try {
      const local = JSON.parse(localStorage.getItem("iluxe_reviews") || "[]");
      local.unshift({ id: reviewId, ...reviewData });
      localStorage.setItem("iluxe_reviews", JSON.stringify(local));
    } catch {}
    setReviewedTourIds((prev) => new Set([...prev, tourId]));
    setReviewInputs((prev) => {
      const next = { ...prev };
      delete next[tourId];
      return next;
    });
    setSubmittingTourId(null);
  };

  useEffect(() => {
    async function fetchOrders() {
      if (!currentUser) return;
      try {
        const q = query(
          collection(db, "orders"),
          where("userId", "==", currentUser.uid),
          orderBy("createdAt", "desc")
        );
        const snap = await getDocs(q);
        const firestoreOrders = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Order));
        if (firestoreOrders.length > 0) {
          setOrders(firestoreOrders);
        } else {
          loadLocalOrders();
        }
      } catch {
        loadLocalOrders();
      }
      setLoading(false);
    }

    function loadLocalOrders() {
      try {
        const localData = JSON.parse(localStorage.getItem("iluxe_orders") || "[]");
        const userOrders = localData.filter((o: any) => o.userId === currentUser?.uid);
        if (userOrders.length > 0) {
          setOrders(userOrders as Order[]);
        } else {
          setOrders([
            {
              id: "ORD-CONFIRMED-001",
              items: [
                {
                  tourId: "tour-bali-ubud",
                  tourTitle: "Private Tour Ubud: Tegallalang Rice Terrace & Waterfall 1D",
                  tourImage:
                    "https://images.unsplash.com/photo-1537953773345-d172ccf13cf1?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080",
                  price: 850000,
                  date: "2026-02-28",
                  participants: 2,
                  vendorName: "Bali Luxe Tours",
                  category: "Private Tour",
                  subtotal: 1700000,
                },
                {
                  tourId: "tour-bali-seminyak",
                  tourTitle: "Sunset Cruise Seminyak + Dinner Romantis di Atas Kapal",
                  tourImage:
                    "https://images.unsplash.com/photo-1573790387438-4da905039392?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080",
                  price: 1200000,
                  date: "2026-02-28",
                  participants: 2,
                  vendorName: "Bali Luxe Tours",
                  category: "Cruise",
                  subtotal: 2400000,
                },
              ],
              totalPrice: 4100000,
              paymentStatus: "confirmed",
              orderStatus: "confirmed",
              paymentProof: "https://images.unsplash.com/photo-1652503698072-175651f77634?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxiYW5rJTIwdHJhbnNmZXIlMjByZWNlaXB0JTIwbW9iaWxlJTIwYmFua2luZyUyMHNjcmVlbnNob3R8ZW58MXx8fHwxNzczMzkxNjI2fDA&ixlib=rb-4.1.0&q=80&w=1080",
              createdAt: "2026-02-25T08:30:00Z",
              userName: "User",
              userEmail: "user@gmail.com",
              userPhone: "081234567890",
              notes: "Tolong siapkan guide berbahasa Indonesia",
            },
            {
              id: "ORD-CONFIRMED-002",
              items: [
                {
                  tourId: "tour-raja-ampat",
                  tourTitle: "Open Trip Raja Ampat 4D3N — Snorkeling & Island Hopping",
                  tourImage:
                    "https://images.unsplash.com/photo-1516690561799-46d8f74f9abf?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080",
                  price: 5500000,
                  date: "2026-02-10",
                  participants: 1,
                  vendorName: "Papua Dive & Tour",
                  category: "Open Trip",
                  subtotal: 5500000,
                },
              ],
              totalPrice: 5500000,
              paymentStatus: "confirmed",
              orderStatus: "completed",
              paymentProof: "https://images.unsplash.com/photo-1652503698072-175651f77634?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxiYW5rJTIwdHJhbnNmZXIlMjByZWNlaXB0JTIwbW9iaWxlJTIwYmFua2luZyUyMHNjcmVlbnNob3R8ZW58MXx8fHwxNzczMzkxNjI2fDA&ixlib=rb-4.1.0&q=80&w=1080",
              createdAt: "2026-02-05T14:00:00Z",
              userName: "User",
              userEmail: "user@gmail.com",
              userPhone: "081234567890",
              notes: "",
            },
            {
              id: "ORD-001",
              items: [
                {
                  tourId: "sample-1",
                  tourTitle: "Open Trip Labuan Bajo & Komodo Island 3D2N",
                  tourImage:
                    "https://images.unsplash.com/photo-1694271486260-1a1859d4c745?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxLb21vZG8lMjBpc2xhbmQlMjBhZHZlbnR1cmUlMjBoaWtpbmd8ZW58MXx8fHwxNzcyMDM1NTUzfDA&ixlib=rb-4.1.0&q=80&w=1080",
                  price: 3500000,
                  date: "2026-03-15",
                  participants: 2,
                  vendorName: "Komodo Explorer",
                  category: "Open Trip",
                  subtotal: 7000000,
                },
              ],
              totalPrice: 7000000,
              paymentStatus: "pending",
              orderStatus: "waiting_confirmation",
              paymentProof: "",
              createdAt: "2026-02-20T10:00:00Z",
              userName: "User",
              userEmail: "user@gmail.com",
              userPhone: "081234567890",
              notes: "",
            },
          ]);
        }
      } catch {
        setOrders([]);
      }
    }

    fetchOrders();
  }, [currentUser]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sticky header */}
      <div className="sticky top-16 z-30 bg-white border-b border-gray-100">
        <div className="max-w-4xl mx-auto px-4">
          <div className="flex items-center h-14 gap-3">
            <button
              onClick={() =>
                window.history.state?.idx > 0 ? navigate(-1) : navigate("/profile")
              }
              className="p-2 -ml-2 hover:bg-gray-50 rounded-full transition"
            >
              <ChevronLeft className="w-5 h-5 text-gray-700" />
            </button>
            <h1 className="flex-1 text-gray-900 text-base flex items-center gap-2">
              <Package className="w-4 h-4 text-amber-500" />
              {t("bookings.title")}
            </h1>
            <span className="text-sm text-gray-400">{orders.length} order</span>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6">
        {orders.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl shadow">
            <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-gray-500 text-xl mb-2">{t("bookings.empty")}</h3>
            <p className="text-gray-400 mb-6">{t("bookings.emptyHint")}</p>
            <Link
              to="/search"
              className="inline-flex items-center gap-2 bg-amber-500 text-white px-6 py-3 rounded-full hover:bg-amber-600 transition"
            >
              {t("bookings.findTour")}
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Flatten orders × items → each item jadi 1 card */}
            {orders.flatMap((order) =>
              order.items.map((item, itemIndex) => {
                const cardKey = `${order.id}-${item.tourId}-${itemIndex}`;
                const alreadyReviewed = reviewedTourIds.has(item.tourId);
                const input = getInput(item.tourId);
                const isSubmitting = submittingTourId === item.tourId;
                const isExpanded = expandedOrder === cardKey;

                return (
                  <div key={cardKey} className="bg-white rounded-2xl shadow overflow-hidden">

                    {/* ── Card Header (accordion toggle) ── */}
                    <div
                      className="px-4 py-3 cursor-pointer hover:bg-gray-50 transition select-none"
                      onClick={() => setExpandedOrder(isExpanded ? null : cardKey)}
                    >
                      <div className="flex items-start gap-3">
                        {/* Thumbnail */}
                        <ImageWithFallback
                          src={item.tourImage}
                          alt={item.tourTitle}
                          className="w-12 h-12 object-cover rounded-xl shrink-0"
                        />

                        {/* Konten kanan */}
                        <div className="flex-1 min-w-0">
                          {/* Baris 1: Judul + chevron */}
                          <div className="flex items-start gap-2">
                            <p className="flex-1 text-sm text-gray-900 line-clamp-2 leading-snug">
                              {item.tourTitle}
                            </p>
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4 text-gray-400 shrink-0 mt-0.5" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-gray-400 shrink-0 mt-0.5" />
                            )}
                          </div>

                          {/* Baris 2: Vendor */}
                          <p className="text-[11px] text-gray-400 mt-0.5">
                            by {item.vendorName}
                          </p>

                          {/* Baris 3: Tanggal · Badge · Harga */}
                          <div className="flex items-center justify-between gap-2 mt-2">
                            <span className="text-[11px] text-gray-400 whitespace-nowrap">
                              {new Date(order.createdAt).toLocaleDateString("id-ID", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span
                                className={`text-[11px] px-2 py-0.5 rounded-full whitespace-nowrap ${
                                  STATUS_MAP[order.paymentStatus]?.color || "bg-gray-100"
                                }`}
                              >
                                {STATUS_MAP[order.paymentStatus]?.labelKey
                                  ? t(STATUS_MAP[order.paymentStatus].labelKey)
                                  : order.paymentStatus}
                              </span>
                              <span className="text-sm text-[#b8860b] whitespace-nowrap">
                                Rp {item.subtotal.toLocaleString("id-ID")}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* ── Detail Panel ── */}
                    {isExpanded && (
                      <div className="border-t border-gray-100 p-4 space-y-4">

                        {/* Info paket */}
                        <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-gray-500">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-amber-400" />
                            {item.date}
                          </span>
                          <span className="flex items-center gap-1">
                            <Package className="w-3 h-3 text-amber-400" />
                            {item.participants} {t("tour.people")}
                          </span>
                          <span className="inline-flex items-center bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full">
                            {item.category}
                          </span>
                        </div>

                        {/* ── Bukti Pembayaran ── */}
                        {order.paymentProof ? (
                          <div>
                            <p className="text-xs text-gray-400 uppercase tracking-wider mb-2">Bukti Transfer</p>
                            <a
                              href={order.paymentProof}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block"
                            >
                              <ImageWithFallback
                                src={order.paymentProof}
                                alt="Bukti Transfer"
                                className="w-full max-h-52 object-cover rounded-xl border border-gray-100 hover:opacity-90 transition"
                              />
                              <p className="text-[11px] text-gray-400 mt-1.5 flex items-center gap-1">
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                                Tap untuk memperbesar
                              </p>
                            </a>
                          </div>
                        ) : (
                          <div className="border border-dashed border-gray-200 rounded-xl px-4 py-3 flex items-center gap-3">
                            <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center shrink-0">
                              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                            </div>
                            <div>
                              <p className="text-xs text-gray-500">Bukti transfer belum diunggah</p>
                              <p className="text-[11px] text-gray-400 mt-0.5">Hubungi CS jika ada pertanyaan</p>
                            </div>
                          </div>
                        )}

                        {/* ── Inline Review Form — hanya untuk booking confirmed ── */}
                        {order.paymentStatus === "confirmed" && (
                          <>
                            {alreadyReviewed ? (
                              <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-3">
                                <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                                <div>
                                  <p className="text-sm text-emerald-700">Ulasan sudah terkirim</p>
                                  <p className="text-[11px] text-emerald-500 mt-0.5">
                                    Terima kasih! Ulasanmu sudah tampil di halaman paket ini.
                                  </p>
                                </div>
                              </div>
                            ) : (
                              <div className="bg-amber-50/60 border border-amber-100 rounded-2xl p-4 space-y-3">
                                <div className="flex items-center gap-2">
                                  <Star className="w-4 h-4 text-amber-500" />
                                  <p className="text-sm text-gray-700">Bagaimana pengalaman kamu?</p>
                                </div>

                                {/* Bintang rating */}
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  {[1, 2, 3, 4, 5].map((star) => (
                                    <button
                                      key={star}
                                      type="button"
                                      onClick={() => setRating(item.tourId, star)}
                                      className="transition-transform hover:scale-110 active:scale-95"
                                    >
                                      <Star
                                        className={`w-8 h-8 transition ${
                                          star <= input.rating
                                            ? "fill-amber-400 text-amber-400"
                                            : "text-gray-200"
                                        }`}
                                      />
                                    </button>
                                  ))}
                                  <span className="text-xs text-amber-600 ml-1">
                                    {RATING_LABELS[input.rating]}
                                  </span>
                                </div>

                                {/* Textarea komentar */}
                                <textarea
                                  value={input.comment}
                                  onChange={(e) => setComment(item.tourId, e.target.value)}
                                  placeholder="Ceritakan pengalamanmu — detail & jujur akan membantu traveler lain..."
                                  rows={3}
                                  className="w-full border border-amber-200 bg-white rounded-xl px-4 py-3 text-sm text-gray-800 placeholder:text-gray-400 outline-none focus:ring-2 focus:ring-amber-300 focus:border-amber-300 resize-none transition"
                                />

                                {/* Upload Foto */}
                                <div>
                                  <div className="flex items-center gap-1.5 mb-2">
                                    <Camera className="w-3.5 h-3.5 text-amber-500" />
                                    <p className="text-xs text-gray-500">Foto Perjalanan <span className="text-gray-400">(opsional, maks. 4 foto)</span></p>
                                  </div>

                                  {/* Preview grid */}
                                  {input.photos.length > 0 && (
                                    <div className="flex flex-wrap gap-2 mb-2">
                                      {input.photos.map((src, idx) => (
                                        <div key={idx} className="relative w-16 h-16 rounded-xl overflow-hidden border border-amber-200 group">
                                          <img src={src} alt={`foto-${idx + 1}`} className="w-full h-full object-cover" />
                                          <button
                                            type="button"
                                            onClick={() => removePhoto(item.tourId, idx)}
                                            className="absolute top-0.5 right-0.5 w-5 h-5 bg-black/60 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition"
                                          >
                                            <X className="w-3 h-3 text-white" />
                                          </button>
                                        </div>
                                      ))}
                                      {/* Slot tambah foto jika belum 4 */}
                                      {input.photos.length < 4 && (
                                        <label className="w-16 h-16 rounded-xl border-2 border-dashed border-amber-200 flex flex-col items-center justify-center cursor-pointer hover:border-amber-400 hover:bg-amber-50 transition">
                                          <ImagePlus className="w-5 h-5 text-amber-400" />
                                          <span className="text-[9px] text-amber-400 mt-0.5">Tambah</span>
                                          <input
                                            type="file"
                                            accept="image/*"
                                            multiple
                                            className="hidden"
                                            onChange={(e) => e.target.files && addPhotos(item.tourId, e.target.files)}
                                          />
                                        </label>
                                      )}
                                    </div>
                                  )}

                                  {/* Area upload awal (jika belum ada foto) */}
                                  {input.photos.length === 0 && (
                                    <label className="flex items-center gap-3 border-2 border-dashed border-amber-200 rounded-xl px-4 py-3 cursor-pointer hover:border-amber-400 hover:bg-amber-50/60 transition group">
                                      <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center shrink-0 group-hover:bg-amber-200 transition">
                                        <Camera className="w-4.5 h-4.5 text-amber-500" />
                                      </div>
                                      <div>
                                        <p className="text-xs text-gray-600">Tambahkan foto perjalananmu</p>
                                        <p className="text-[11px] text-gray-400 mt-0.5">JPG, PNG · Maks. 4 foto · Akan tampil di halaman paket</p>
                                      </div>
                                      <input
                                        type="file"
                                        accept="image/*"
                                        multiple
                                        className="hidden"
                                        onChange={(e) => e.target.files && addPhotos(item.tourId, e.target.files)}
                                      />
                                    </label>
                                  )}
                                </div>

                                <div className="flex items-center justify-end gap-3">
                                  <button
                                    type="button"
                                    onClick={() => handleSubmitReview(item.tourId)}
                                    disabled={isSubmitting || !input.comment.trim()}
                                    className="flex items-center gap-1.5 bg-[#b8860b] hover:bg-[#9a7009] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs px-4 py-2 rounded-xl transition shrink-0"
                                  >
                                    {isSubmitting ? (
                                      <div className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                                    ) : (
                                      <Send className="w-3.5 h-3.5" />
                                    )}
                                    Kirim Ulasan
                                  </button>
                                </div>
                              </div>
                            )}
                          </>
                        )}

                        {/* ── Rejection Notice ── */}
                        {order.paymentStatus === "rejected" && (
                          <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                            <div className="flex items-start gap-3">
                              <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
                                <AlertTriangle className="w-4 h-4 text-red-500" />
                              </div>
                              <div className="flex-1">
                                <p className="text-sm text-red-700 mb-1">
                                  {t("bookings.rejectedByVendor")}
                                </p>
                                {order.rejectionReason ? (
                                  <>
                                    <p className="text-[10px] text-red-400 uppercase tracking-wider mb-1">
                                      {t("bookings.vendorReason")}
                                    </p>
                                    <p className="text-sm text-red-600 bg-white/60 rounded-lg px-3 py-2 border border-red-100">
                                      "{order.rejectionReason}"
                                    </p>
                                  </>
                                ) : (
                                  <p className="text-xs text-red-400">{t("bookings.noReason")}</p>
                                )}
                                <a
                                  href={`https://wa.me/6287711172386?text=Halo%20Indonesia%20Luxe!%20Booking%20saya%20ditolak%20(Order%20%23${order.id.slice(0, 8)}).%20Mohon%20bantuannya.`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="mt-3 inline-flex items-center gap-1.5 text-xs text-green-600 hover:text-green-700 border border-green-200 bg-white px-3 py-1.5 rounded-lg transition"
                                >
                                  <MessageCircle className="w-3.5 h-3.5" />
                                  {t("bookings.contactCSHelp")}
                                </a>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* ── Status Info ── */}
                        <div className="bg-gray-50 rounded-xl p-3 grid grid-cols-2 gap-3 text-xs">
                          <div>
                            <p className="text-gray-400 mb-1">{t("bookings.paymentStatus")}</p>
                            <span className={`inline-block px-2 py-0.5 rounded-full ${STATUS_MAP[order.paymentStatus]?.color}`}>
                              {STATUS_MAP[order.paymentStatus]?.labelKey
                                ? t(STATUS_MAP[order.paymentStatus].labelKey)
                                : order.paymentStatus}
                            </span>
                          </div>
                          <div>
                            <p className="text-gray-400 mb-1">{t("bookings.bookingStatus")}</p>
                            <span className={`inline-block px-2 py-0.5 rounded-full ${STATUS_MAP[order.orderStatus]?.color}`}>
                              {STATUS_MAP[order.orderStatus]?.labelKey
                                ? t(STATUS_MAP[order.orderStatus].labelKey)
                                : order.orderStatus}
                            </span>
                          </div>
                        </div>

                        {/* ── Actions ── */}
                        <a
                          href={`https://wa.me/6287711172386?text=Halo%20Indonesia%20Luxe!%20Saya%20ingin%20konfirmasi%20Order%20ID:%20${order.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-green-600 hover:text-green-700 text-sm border border-green-300 px-3 py-2 rounded-lg transition"
                        >
                          <MessageCircle className="w-4 h-4" /> {t("bookings.contactCS")}
                        </a>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}