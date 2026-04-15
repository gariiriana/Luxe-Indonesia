import React, { useState, useEffect, useRef, useMemo } from "react";
import { useParams, useNavigate } from "react-router";
import { motion, AnimatePresence } from "motion/react";
import { doc, getDoc, collection, getDocs, query, where, orderBy, addDoc } from "firebase/firestore";
import { db } from "../lib/firebase";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useLanguage } from "../context/LanguageContext";
import { SAMPLE_TOURS, TourPackage } from "./HomePage";
import { ImageWithFallback } from "../components/figma/ImageWithFallback";
import { toast } from "sonner";
import { findPromo, calcDiscount, validatePromo, PromoCode } from "../lib/promos";
import { getUserLuxePoints, setUserLuxePoints } from "../lib/vendorPromos";
import {
  Star, MapPin, Clock, Users, Check, ShoppingCart,
  Calendar, Send, User, LogIn,
  Compass, ChevronLeft, ChevronRight, Minus, Plus, Ticket, X,
  Tag,
} from "lucide-react";
import { getTourPriceOverrides, calcActivePrice, type PriceOverride } from "../lib/priceOverrides";

function fmtDate(d?: string): string {
  if (!d) return "";
  const dt = new Date(d + "T00:00:00");
  return dt.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

function fmtDateRange(start?: string, end?: string): string {
  if (!start) return "Tanggal menyesuaikan";
  if (!end || start === end) return fmtDate(start);
  const s = new Date(start + "T00:00:00");
  const e = new Date(end + "T00:00:00");
  const sameMonth = s.getMonth() === e.getMonth() && s.getFullYear() === e.getFullYear();
  if (sameMonth) {
    return `${s.getDate()} – ${e.getDate()} ${e.toLocaleDateString("id-ID", { month: "short", year: "numeric" })}`;
  }
  return `${fmtDate(start)} – ${fmtDate(end)}`;
}

interface Review {
  id: string;
  tourId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  photos?: string[];
  createdAt: string;
  status: "pending" | "approved" | "rejected";
}

// ── Category fallback images — konstanta di luar component ──────────────────
const CATEGORY_FALLBACK_IMAGES: Record<string, string[]> = {
    "Open Trip": [
      "https://images.unsplash.com/photo-1694271486260-1a1859d4c745?w=1080&q=80",
      "https://images.unsplash.com/photo-1580844946486-f08607088f08?w=1080&q=80",
      "https://images.unsplash.com/photo-1597822759119-98ac55426359?w=1080&q=80",
      "https://images.unsplash.com/photo-1770535849160-bcf1a18d1edf?w=1080&q=80",
      "https://images.unsplash.com/photo-1724227106989-b862915c9514?w=1080&q=80",
    ],
    "Private Tour": [
      "https://images.unsplash.com/photo-1554689021-c9e70753d301?w=1080&q=80",
      "https://images.unsplash.com/photo-1720728659932-0233fb9b6616?w=1080&q=80",
      "https://images.unsplash.com/photo-1664918706173-6349ca225dd0?w=1080&q=80",
      "https://images.unsplash.com/photo-1559628233-100c798642d4?w=1080&q=80",
      "https://images.unsplash.com/photo-1613278103929-b945a707411a?w=1080&q=80",
    ],
    "Hiking / Camping": [
      "https://images.unsplash.com/photo-1559628233-e9287b161a30?w=1080&q=80",
      "https://images.unsplash.com/photo-1620339478629-7f0a3fac877d?w=1080&q=80",
      "https://images.unsplash.com/photo-1718886723864-9ef3be5cfc60?w=1080&q=80",
      "https://images.unsplash.com/photo-1642499429179-8fde64e1bc11?w=1080&q=80",
      "https://images.unsplash.com/photo-1722080768101-67d7e9a4d6b5?w=1080&q=80",
    ],
    "Rafting": [
      "https://images.unsplash.com/photo-1711024069413-d3b1bb99cfaf?w=1080&q=80",
      "https://images.unsplash.com/photo-1643215721864-cd4c354ac298?w=1080&q=80",
      "https://images.unsplash.com/photo-1561271484-3a69b8e31344?w=1080&q=80",
      "https://images.unsplash.com/photo-1757209152148-e1fc8140fab7?w=1080&q=80",
      "https://images.unsplash.com/photo-1559628233-100c798642d4?w=1080&q=80",
    ],
    "Snorkeling / Diving": [
      "https://images.unsplash.com/photo-1696855179868-9c40f02b4706?w=1080&q=80",
      "https://images.unsplash.com/photo-1637060547629-9ce13edceb9f?w=1080&q=80",
      "https://images.unsplash.com/photo-1745917784534-e5d66fe5d351?w=1080&q=80",
      "https://images.unsplash.com/photo-1724258190817-387e7f4b6d92?w=1080&q=80",
      "https://images.unsplash.com/photo-1770535849160-bcf1a18d1edf?w=1080&q=80",
    ],
    "Jeep Adventure": [
      "https://images.unsplash.com/photo-1759741753063-a3d126020677?w=1080&q=80",
      "https://images.unsplash.com/photo-1704287824391-b3bc1e04ea33?w=1080&q=80",
      "https://images.unsplash.com/photo-1642499429179-8fde64e1bc11?w=1080&q=80",
      "https://images.unsplash.com/photo-1718886723864-9ef3be5cfc60?w=1080&q=80",
      "https://images.unsplash.com/photo-1559628233-e9287b161a30?w=1080&q=80",
    ],
    "Local Experience": [
      "https://images.unsplash.com/photo-1613278103929-b945a707411a?w=1080&q=80",
      "https://images.unsplash.com/photo-1554689021-c9e70753d301?w=1080&q=80",
      "https://images.unsplash.com/photo-1664918706173-6349ca225dd0?w=1080&q=80",
      "https://images.unsplash.com/photo-1596402184320-417e7178b2cd?w=1080&q=80",
      "https://images.unsplash.com/photo-1559628233-100c798642d4?w=1080&q=80",
    ],
  "default": [
    "https://images.unsplash.com/photo-1594805938422-b330ad42a7bb?w=1080&q=80",
    "https://images.unsplash.com/photo-1559628233-e9287b161a30?w=1080&q=80",
    "https://images.unsplash.com/photo-1696855179868-9c40f02b4706?w=1080&q=80",
    "https://images.unsplash.com/photo-1613278103929-b945a707411a?w=1080&q=80",
    "https://images.unsplash.com/photo-1735094365748-07b16a185749?w=1080&q=80",
  ],
};

export function TourDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentUser, userProfile } = useAuth();
  const { addItem } = useCart();
  const { lang, t } = useLanguage();

  const [tour, setTour] = useState<TourPackage | null>(null);
  const [selectedPickup, setSelectedPickup]   = useState("");
  const [priceOverrides, setPriceOverrides]   = useState<PriceOverride[]>([]);
  const [selectedDate, setSelectedDate] = useState("");
  const [participants, setParticipants] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [[page, direction], setPage] = useState([0, 0]);
  const [autoPlayPaused, setAutoPlayPaused] = useState(false);
  const [loading, setLoading] = useState(true);
  const addBtnRef = useRef<HTMLButtonElement>(null);
  const autoPlayRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [selectedEndDate, setSelectedEndDate] = useState("");
  const [promoInput, setPromoInput] = useState("");
  const [promoApplied, setPromoApplied] = useState<PromoCode | null>(null);
  const [promoError, setPromoError] = useState("");
  const [firestorePickupPoints, setFirestorePickupPoints] = useState<string[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [newReview, setNewReview] = useState({ rating: 5, comment: "" });

  // ── allImages: sumber tunggal kebenaran untuk slideshow ─────────────────
  const allImages = useMemo(() => {
    if (!tour) return [];
    // Kumpulkan semua foto dari tour (images array + imageUrl backward compat)
    const set = new Set<string>();
    (tour.images || []).filter(Boolean).forEach((u) => set.add(u as string));
    if (tour.imageUrl && !set.has(tour.imageUrl)) set.add(tour.imageUrl);
    const own = Array.from(set);

    // Jika kurang dari 4 foto, tambahkan fallback berbasis kategori
    if (own.length < 4) {
      const cat = tour.category || "";
      const fallbacks = CATEGORY_FALLBACK_IMAGES[cat] || CATEGORY_FALLBACK_IMAGES["default"];
      for (const fb of fallbacks) {
        if (!set.has(fb)) {
          set.add(fb);
          own.push(fb);
          if (own.length >= 5) break;
        }
      }
    }

    return own.slice(0, 5);
  }, [tour]);

  // ── Autoplay slideshow — reset index saat tour berganti ──────────────────
  useEffect(() => {
    setActiveImage(0);
  }, [tour?.id]);

  // ─────────────────────────────────────────────────────────────────────────

  const paginate = (newDirection: number) => {
    const nextIdx = (activeImage + newDirection + allImages.length) % allImages.length;
    setActiveImage(nextIdx);
    setPage([page + newDirection, newDirection]);
  };

  useEffect(() => {
    if (autoPlayPaused || allImages.length <= 1) return;
    const timer = setInterval(() => {
      paginate(1);
    }, 3500);
    return () => clearInterval(timer);
  }, [activeImage, autoPlayPaused, allImages.length, page]);

  const slideVariants = {
    enter: (direction: number) => ({
      x: direction > 0 ? "100%" : "-100%",
      opacity: 0,
      scale: 1.1,
    }),
    center: {
      zIndex: 1,
      x: 0,
      opacity: 1,
      scale: 1,
    },
    exit: (direction: number) => ({
      zIndex: 0,
      x: direction < 0 ? "100%" : "-100%",
      opacity: 0,
      scale: 0.9,
    }),
  };

  const handleApplyPromo = () => {
    if (!promoInput.trim()) { setPromoError("Masukkan kode promo terlebih dahulu."); return; }
    const promo = findPromo(promoInput);
    if (!promo) { setPromoApplied(null); setPromoError("Kode promo tidak valid atau sudah tidak berlaku."); return; }
    const subtotal = (tour?.price ?? 0) * participants;
    const check = validatePromo(promo, subtotal, tour?.category);
    if (!check.valid) { setPromoApplied(null); setPromoError(check.error ?? "Promo tidak dapat digunakan."); return; }
    setPromoApplied(promo);
    setPromoError("");
  };

  const handleRemovePromo = () => { setPromoApplied(null); setPromoInput(""); setPromoError(""); };

  useEffect(() => {
    async function fetchTour() {
      setLoading(true);
      try {
        if (id?.startsWith("sample-")) {
          setTour(SAMPLE_TOURS.find((t) => t.id === id) || null);
        } else {
          let found: TourPackage | null = null;
          try {
            const snap = await getDoc(doc(db, "tours", id!));
            if (snap.exists()) found = { id: snap.id, ...snap.data() } as TourPackage;
          } catch {}
          if (!found) {
            try {
              const local: TourPackage[] = JSON.parse(localStorage.getItem("iluxe_tours") || "[]");
              found = local.find((t) => t.id === id) || null;
            } catch {}
          }
          if (!found) found = SAMPLE_TOURS.find((t) => t.id === id) || null;
          setTour(found);
        }
      } catch (err) {
        console.error("Error fetching tour:", err);
        setTour(SAMPLE_TOURS.find((t) => t.id === id) || null);
      } finally {
        setLoading(false);
      }
    }

    async function fetchReviews() {
      const fallback: Review[] = [
        { id: "r1", tourId: id || "", userId: "u1", userName: "Andi Pratama", rating: 5, comment: "Pengalaman luar biasa! Guide sangat ramah dan profesional. Pemandangan sawah Tegallalang bikin speechless, dan air terjunnya sejuk banget. Wajib coba!", createdAt: "2026-02-10", status: "approved",
          photos: [
            "https://images.unsplash.com/photo-1583090883675-aef1d1d37452?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600",
            "https://images.unsplash.com/photo-1644145051127-4fe33d5b1338?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600",
          ]
        },
        { id: "r2", tourId: id || "", userId: "u2", userName: "Sari Dewi", rating: 4, comment: "Tour yang sangat menyenangkan. Rekomen banget! Templenya indah sekali, guide lokal sangat informatif & sabar. Worth it banget buat yang baru pertama ke Bali.", createdAt: "2026-02-08", status: "approved",
          photos: [
            "https://images.unsplash.com/photo-1736828172307-237fab644994?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600",
            "https://images.unsplash.com/photo-1554205163-e7049e5c39c0?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600",
          ]
        },
        { id: "r3", tourId: id || "", userId: "u3", userName: "Budi Santoso", rating: 5, comment: "Worth every penny! Fasilitas bagus, makanan enak. Snorkelingnya amazing, terumbu karangnya masih sangat terjaga. Paling suka waktu island hopping di sore hari.", createdAt: "2026-01-25", status: "approved",
          photos: [
            "https://images.unsplash.com/photo-1703769605296-b5ab3cece3d9?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600",
            "https://images.unsplash.com/photo-1595842427698-2183e9f769d7?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600",
            "https://images.unsplash.com/photo-1706010934298-95a2bb373ce1?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=600",
          ]
        },
      ];
      try {
        const q = query(collection(db, "reviews"), where("tourId", "==", id), orderBy("createdAt", "desc"));
        const snap = await getDocs(q);
        setReviews(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Review)));
      } catch {
        try {
          const local: Review[] = JSON.parse(localStorage.getItem("iluxe_reviews") || "[]");
          const tourReviews = local.filter((r) => r.tourId === id);
          setReviews(tourReviews.length > 0 ? tourReviews : fallback);
        } catch {
          setReviews(fallback);
        }
      }
    }

    fetchTour();
    fetchReviews();

    if (id && !id.startsWith("sample-")) {
      setPriceOverrides(getTourPriceOverrides(id));
    }
  }, [id]);

  const handleManualNav = (idx: number) => {
    setActiveImage(idx);
    setAutoPlayPaused(true);
    setTimeout(() => setAutoPlayPaused(false), 6000);
  };

  const goBack = () => { if (window.history.length > 1) navigate(-1); else navigate("/"); };

  const flyToCart = (ref: HTMLButtonElement | null, imgSrc: string) => {
    const cartEl = document.getElementById("navbar-cart-icon");
    if (!ref || !cartEl) return;
    const btnRect = ref.getBoundingClientRect();
    const cartRect = cartEl.getBoundingClientRect();
    const startX = btnRect.left + btnRect.width / 2 - 24;
    const startY = btnRect.top + btnRect.height / 2 - 24;
    const endX = cartRect.left + cartRect.width / 2 - 12;
    const endY = cartRect.top + cartRect.height / 2 - 12;
    const flyEl = document.createElement("div");
    flyEl.style.cssText = `position:fixed;left:${startX}px;top:${startY}px;width:48px;height:48px;border-radius:50%;overflow:hidden;z-index:99999;pointer-events:none;box-shadow:0 4px 15px rgba(245,158,11,.5);border:2px solid #f59e0b;`;
    const img = document.createElement("img");
    img.src = imgSrc;
    img.style.cssText = "width:100%;height:100%;object-fit:cover;";
    flyEl.appendChild(img);
    document.body.appendChild(flyEl);
    flyEl.animate(
      [
        { left: `${startX}px`, top: `${startY}px`, transform: "scale(1)", opacity: "1" },
        { left: `${startX + (endX - startX) * 0.4}px`, top: `${Math.min(startY, endY) - 80}px`, transform: "scale(0.6)", opacity: "0.9", offset: 0.4 },
        { left: `${endX}px`, top: `${endY}px`, transform: "scale(0.15)", opacity: "0" },
      ],
      { duration: 1400, easing: "cubic-bezier(0.25,0.46,0.45,0.94)", fill: "forwards" }
    ).onfinish = () => {
      flyEl.remove();
      cartEl.style.transition = "transform 0.15s";
      cartEl.style.transform = "scale(1.4)";
      setTimeout(() => { cartEl.style.transform = "scale(0.85)"; setTimeout(() => { cartEl.style.transform = "scale(1.15)"; setTimeout(() => { cartEl.style.transform = "scale(1)"; }, 100); }, 100); }, 150);
    };
  };

  const buildBookingDate = (t: TourPackage) => {
    const isPriv = t.category === "Private Tour";
    if (isPriv) return `${selectedDate}${selectedEndDate && selectedEndDate !== selectedDate ? ` s/d ${selectedEndDate}` : ""}`;
    if (t.tourStartDate) return `${t.tourStartDate}${t.tourEndDate && t.tourEndDate !== t.tourStartDate ? ` s/d ${t.tourEndDate}` : ""}`;
    return "";
  };

  // ── Fetch pickup points langsung dari Firestore (fallback jika tidak ada di objek tour) ──
  useEffect(() => {
    if (!id || id.startsWith("sample-") || !tour) return;
    // Jika tour sudah punya pickupPoints yang valid, skip re-fetch
    if ((tour.pickupPoints ?? []).filter(Boolean).length > 0) return;
    getDoc(doc(db, "tours", id)).then(snap => {
      if (snap.exists()) {
        const pts: string[] = (snap.data().pickupPoints ?? []).filter(Boolean);
        setFirestorePickupPoints(pts);
      }
    }).catch(() => {});
  }, [id, tour]);

  // Gabungkan pickupPoints dari objek tour + hasil fetch Firestore
  const pickupList = [
    ...((tour?.pickupPoints ?? []).filter(Boolean) as string[]),
    ...firestorePickupPoints.filter(pt => !(tour?.pickupPoints ?? []).includes(pt)),
  ];

  const handleAddToCart = () => {
    if (!currentUser) { toast.error("Silakan login terlebih dahulu untuk memesan"); navigate("/login"); return; }
    if (!tour) return;
    if (tour.category === "Private Tour" && !selectedDate) { toast.error("Pilih tanggal keberangkatan terlebih dahulu"); return; }
    // Non-private dengan pickup list → wajib pilih; Private Tour → opsional (tulis bebas)
    if (tour.category !== "Private Tour" && pickupList.length > 0 && !selectedPickup) { toast.error("Pilih titik jemputan terlebih dahulu"); return; }
    flyToCart(addBtnRef.current, tour.images?.[0] || "");
    addItem({ tourId: tour.id, tourTitle: tour.title, tourImage: tour.images?.[0] || "", price: activePrice, date: buildBookingDate(tour), participants, vendorId: tour.vendorId, vendorName: tour.vendorName, category: tour.category, pickupPoint: selectedPickup || undefined, pickupPoints: pickupList.length > 0 ? pickupList : undefined, bookerName: "", bookerEmail: "", bookerWhatsApp: "" });
  };

  const handleOrderNow = () => {
    if (!currentUser) { toast.error("Silakan login terlebih dahulu untuk memesan"); navigate("/login"); return; }
    if (!tour) return;
    if (tour.category === "Private Tour" && !selectedDate) { toast.error("Pilih tanggal keberangkatan terlebih dahulu"); return; }
    // Tidak ada guard pickup di sini — user bisa pilih titik jemput di halaman checkout
    addItem({ tourId: tour.id, tourTitle: tour.title, tourImage: tour.images?.[0] || "", price: activePrice, date: buildBookingDate(tour), participants, vendorId: tour.vendorId, vendorName: tour.vendorName, category: tour.category, pickupPoint: selectedPickup || undefined, pickupPoints: pickupList.length > 0 ? pickupList : undefined, bookerName: "", bookerEmail: "", bookerWhatsApp: "" });
    navigate("/checkout");
  };

  const handleSubmitReview = async () => {
    if (!currentUser || !userProfile) { toast.error(t("tour.loginToReview")); navigate("/login"); return; }
    const reviewData: Omit<Review, "id"> = { tourId: id || "", userId: currentUser.uid, userName: userProfile.displayName, rating: newReview.rating, comment: newReview.comment, createdAt: new Date().toISOString(), status: "pending" };
    let reviewId = "";
    try { const docRef = await addDoc(collection(db, "reviews"), reviewData); reviewId = docRef.id; } catch { reviewId = "local-" + Date.now().toString(36); }
    try { const local: Review[] = JSON.parse(localStorage.getItem("iluxe_reviews") || "[]"); local.unshift({ id: reviewId, ...reviewData }); localStorage.setItem("iluxe_reviews", JSON.stringify(local)); } catch {}
    try { const current = getUserLuxePoints(currentUser.uid); setUserLuxePoints(currentUser.uid, current + 100); toast.success("Terima kasih! Ulasan dikirim & kamu mendapat +100 Luxe Points ⭐"); } catch { toast.success(t("tour.reviewPending")); }
    setReviews((prev) => [{ id: reviewId, ...reviewData }, ...prev]);
    setNewReview({ rating: 5, comment: "" });
    setShowReviewForm(false);
  };

  const approvedReviews = reviews.filter((r) => r.status === "approved");
  const myPendingReviews = reviews.filter((r) => r.status === "pending" && r.userId === currentUser?.uid);

  const isPrivate = tour?.category === "Private Tour";
  const today = new Date().toISOString().split("T")[0];

  // Calculate current active price based on selected date and find the active override
  const priceInfo = useMemo(() => {
    if (!tour) return { activePrice: 0, activeOverride: null };
    const dateToCheck = isPrivate ? selectedDate : (tour.tourStartDate || "");
    if (!dateToCheck) return { activePrice: tour.price, activeOverride: null };

    const override = priceOverrides.find((o) => {
      if (o.approvalStatus !== "approved") return false;
      const target = new Date(dateToCheck);
      const start = new Date(o.startDate);
      const end = new Date(o.endDate);
      target.setHours(0,0,0,0);
      start.setHours(0,0,0,0);
      end.setHours(0,0,0,0);
      return target >= start && target <= end;
    });

    return {
      activePrice: override ? override.newPrice : tour.price,
      activeOverride: override || null
    };
  }, [tour, selectedDate, priceOverrides, isPrivate]);

  const { activePrice, activeOverride } = priceInfo;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!tour) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">{t("tour.tourNotFound")}</p>
      </div>
    );
  }

  const subtotalCalc = activePrice * participants;
  const discountCalc = promoApplied ? calcDiscount(promoApplied, subtotalCalc) : 0;
  const totalCalc = subtotalCalc - discountCalc;
  const categoryChips = tour.category ? tour.category.split(" / ").map((s) => s.trim().toUpperCase()) : [];
  const sisaKuota = Math.max(1, (tour.maxParticipants || 10) - Math.min(tour.reviewCount || 0, (tour.maxParticipants || 10) - 1));

  return (
    <div className="min-h-screen bg-white">

      {/* ══ HERO SLIDESHOW ════════════════════════════════════════════════════ */}
      <div 
        className="relative w-full h-[260px] sm:h-[400px] lg:h-[500px] bg-gray-900 overflow-hidden group"
        onMouseEnter={() => setAutoPlayPaused(true)}
        onMouseLeave={() => setAutoPlayPaused(false)}
      >
        {/* Progress Bar (Auto-slide indicator) */}
        {!autoPlayPaused && allImages.length > 1 && (
          <div className="absolute top-0 left-0 right-0 h-1 z-[25] bg-white/20">
            <motion.div 
              key={activeImage}
              initial={{ width: "0%" }}
              animate={{ width: "100%" }}
              transition={{ duration: 3.5, ease: "linear" }}
              className="h-full bg-amber-500"
            />
          </div>
        )}

        {/* Slides */}
        <AnimatePresence mode="popLayout" initial={false} custom={direction}>
          {allImages.length > 0 ? (
            <motion.div
              key={page}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{
                x: { type: "spring", stiffness: 300, damping: 30 },
                opacity: { duration: 0.4 },
                scale: { duration: 0.6 }
              }}
              className="absolute inset-0"
            >
              <ImageWithFallback
                src={allImages[activeImage]}
                alt={`${tour.title} - foto ${activeImage + 1}`}
                className="w-full h-full object-cover"
              />
            </motion.div>
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-amber-100 to-amber-50">
              <Compass className="w-16 h-16 text-amber-300" />
            </div>
          )}
        </AnimatePresence>

        {/* Navigation Arrows */}
        {allImages.length > 1 && (
          <>
            <button
              onClick={(e) => { e.stopPropagation(); paginate(-1); }}
              className="absolute left-4 top-1/2 -translate-y-1/2 z-30 w-10 h-10 bg-black/30 hover:bg-black/50 backdrop-blur-md text-white rounded-full flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 border border-white/10"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); paginate(1); }}
              className="absolute right-4 top-1/2 -translate-y-1/2 z-30 w-10 h-10 bg-black/30 hover:bg-black/50 backdrop-blur-md text-white rounded-full flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 border border-white/10"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </>
        )}

        {/* Indicators (Dots & Counter) */}
        <div className="absolute bottom-6 left-0 right-0 z-30 flex flex-col items-center gap-3">
          <div className="flex gap-1.5 px-3 py-1.5 bg-black/20 backdrop-blur-md rounded-full border border-white/10">
            {allImages.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setActiveImage(idx)}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  idx === activeImage ? "w-6 bg-amber-500" : "w-1.5 bg-white/40 hover:bg-white/60"
                }`}
              />
            ))}
          </div>
          <span className="text-white text-[10px] uppercase tracking-widest font-bold drop-shadow-lg">
            {activeImage + 1} / {allImages.length}
          </span>
        </div>

        {/* Dark gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" style={{ zIndex: 10 }} />

        {/* Top Actions: Back & Category */}
        <div className="absolute top-4 left-4 right-4 z-30 flex items-center justify-between">
          <button
            onClick={goBack}
            className="w-10 h-10 bg-black/50 hover:bg-black/70 backdrop-blur-md text-white rounded-full flex items-center justify-center transition border border-white/10"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="flex gap-2">
            {categoryChips.map((chip, idx) => (
              <span key={idx} className="bg-amber-500 text-white text-[10px] font-bold px-3 py-1.5 rounded-full shadow-lg">
                {chip}
              </span>
            ))}
          </div>
        </div>

      </div>

      {/* ══ CONTENT ══════════════════════════════════════════════════════════ */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="lg:grid lg:grid-cols-3 lg:gap-10 lg:items-start">

          {/* ── LEFT ─────────────────────────────────────────────────────── */}
          <div className="lg:col-span-2">

            {/* Category breadcrumb */}
            <div className="flex items-center gap-1.5 flex-wrap pt-5 pb-3">
              {categoryChips.map((chip, i) => (
                <span key={i} className="flex items-center gap-1.5">
                  {i > 0 && <span className="text-amber-400 text-xs">·</span>}
                  <span className="text-[11px] tracking-widest text-amber-600 uppercase">{chip}</span>
                </span>
              ))}
              {(tour.packageType === "internal" || tour.vendorId === "admin") && (
                <span className="ml-1 text-[10px] bg-[#b8860b] text-white px-2 py-0.5 rounded-full tracking-wide">✦ Indoluxe Exclusive</span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl text-gray-900 leading-tight mb-2">{tour.title}</h1>

            <div className="flex items-center gap-1.5 text-sm text-gray-500 mb-5">
              <MapPin className="w-4 h-4 text-amber-500 shrink-0" />
              <span>Meeting Point: {tour.location || "Lokasi akan dikonfirmasi"}</span>
            </div>

            {/* Info strip */}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 py-4 border-y border-gray-100 mb-7">
              {tour.duration && (
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-amber-50 flex items-center justify-center shrink-0"><Clock className="w-3.5 h-3.5 text-amber-600" /></div>
                  <div><p className="text-[10px] text-gray-400 uppercase tracking-wide leading-none">Durasi</p><p className="text-sm text-gray-800">{tour.duration}</p></div>
                </div>
              )}
              {tour.maxParticipants && (
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-amber-50 flex items-center justify-center shrink-0"><Users className="w-3.5 h-3.5 text-amber-600" /></div>
                  <div><p className="text-[10px] text-gray-400 uppercase tracking-wide leading-none">Maks.</p><p className="text-sm text-gray-800">{tour.maxParticipants} Orang</p></div>
                </div>
              )}
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-amber-50 flex items-center justify-center shrink-0"><Compass className="w-3.5 h-3.5 text-amber-600" /></div>
                <div><p className="text-[10px] text-gray-400 uppercase tracking-wide leading-none">Tipe</p><p className="text-sm text-gray-800">{tour.category}</p></div>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-amber-50 flex items-center justify-center shrink-0"><Star className="w-3.5 h-3.5 text-amber-500" /></div>
                <div>
                  <p className="text-[10px] text-gray-400 uppercase tracking-wide leading-none">Rating</p>
                  <p className="text-sm text-gray-800">{tour.rating > 0 ? tour.rating.toFixed(1) : "0.0"}<span className="text-gray-400 text-xs ml-1">{tour.reviewCount || 0} Ulasan</span></p>
                </div>
              </div>
            </div>

            {/* Vendor */}
            <div className="flex items-center gap-2.5 mb-7 pb-5 border-b border-gray-100">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#b8860b] to-amber-400 flex items-center justify-center text-white text-sm shrink-0">
                {(tour.vendorName || "I").charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="text-[10px] text-gray-400">Diselenggarakan oleh</p>
                <p className="text-sm text-gray-800">{tour.vendorName || "Indonesia Luxe Travel"}</p>
              </div>
            </div>

            {/* About */}
            <section className="mb-8">
              <h2 className="text-lg text-gray-900 mb-3">Tentang Aktivitas Ini</h2>
              <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-wrap">{tour.description || "Deskripsi akan segera tersedia."}</p>
            </section>

            {/* Highlights */}
            {(tour.highlights || []).filter(Boolean).length > 0 && (
              <section className="mb-8">
                <h2 className="text-lg text-gray-900 mb-4">Highlights</h2>
                <div className="space-y-3">
                  {tour.highlights.filter(Boolean).map((h, i) => (
                    <div key={i} className="flex items-start gap-3">
                      <div className="w-5 h-5 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0 mt-0.5"><Check className="w-3 h-3 text-emerald-600" /></div>
                      <p className="text-sm text-gray-600 leading-relaxed">{h}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Includes */}
            {(tour.includes || []).filter(Boolean).length > 0 && (
              <section className="mb-8 pt-5 border-t border-gray-100">
                <h2 className="text-lg text-gray-900 mb-4">{t("tour.includes")}</h2>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {tour.includes.filter(Boolean).map((item, i) => (
                    <div key={i} className="flex items-start gap-2.5">
                      <div className="w-5 h-5 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0 mt-0.5"><Check className="w-3 h-3 text-amber-600" /></div>
                      <p className="text-sm text-gray-600">{item}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Itinerary */}
            {(tour.itinerary || []).filter(Boolean).length > 0 && (
              <section className="mb-8 pt-5 border-t border-gray-100">
                <h2 className="text-lg text-gray-900 mb-5">{t("tour.itinerary")}</h2>
                <div className="space-y-0">
                  {tour.itinerary.filter(Boolean).map((item, i, arr) => (
                    <div key={i} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div className="w-7 h-7 rounded-full bg-[#b8860b] text-white text-xs flex items-center justify-center shrink-0 mt-0.5">{i + 1}</div>
                        {i < arr.length - 1 && <div className="w-px flex-1 bg-amber-200 my-1" />}
                      </div>
                      <p className="text-sm text-gray-600 pb-4 leading-relaxed pt-1">{item}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Pickup Points Info Section */}
            {pickupList.length > 0 && (
              <section className="mb-8 pt-5 border-t border-gray-100">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4 text-blue-500" />
                  </div>
                  <h2 className="text-lg text-gray-900">Titik Penjemputan</h2>
                </div>
                <div className="bg-blue-50/60 border border-blue-100 rounded-2xl p-4">
                  <p className="text-xs text-blue-600 mb-3 leading-relaxed">
                    ✦ Indonesia Luxe akan menjemput kamu di salah satu titik berikut. Pilih titik terdekat saat memesan.
                  </p>
                  <div className="space-y-2">
                    {pickupList.map((pt, i) => (
                      <div key={i} className="flex items-start gap-3 bg-white rounded-xl px-4 py-3 border border-blue-100 shadow-sm">
                        <div className="w-6 h-6 rounded-full bg-blue-500 text-white text-[10px] flex items-center justify-center shrink-0 mt-0.5">{i + 1}</div>
                        <div>
                          <p className="text-sm text-gray-800">{pt}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-[11px] text-blue-500 mt-3 flex items-center gap-1">
                    <Clock className="w-3 h-3" /> Jadwal penjemputan akan dikonfirmasi via WhatsApp setelah booking dikonfirmasi.
                  </p>
                </div>
              </section>
            )}

            {/* Reviews */}
            <section className="mb-12 pt-5 border-t border-gray-100">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg text-gray-900">{t("tour.reviews")} <span className="text-gray-400 text-sm">({approvedReviews.length})</span></h2>
              </div>

              {myPendingReviews.map((review) => (
                <div key={review.id} className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-3">
                  <div className="flex items-center gap-2 mb-1.5">
                    <div className="flex items-center gap-0.5">{[1,2,3,4,5].map((s) => <Star key={s} className={`w-3 h-3 ${s <= review.rating ? "fill-amber-500 text-amber-500" : "text-gray-300"}`} />)}</div>
                    <span className="text-xs bg-yellow-200 text-yellow-800 px-2 py-0.5 rounded-full">⏳ {t("tour.reviewPending")}</span>
                  </div>
                  <p className="text-gray-600 text-sm">{review.comment}</p>
                </div>
              ))}

              <div className="space-y-5">
                {approvedReviews.map((review) => (
                  <div key={review.id} className="flex gap-3 pb-5 border-b border-gray-100 last:border-0">
                    <div className="w-9 h-9 rounded-full bg-amber-100 flex items-center justify-center text-amber-700 shrink-0"><User className="w-4 h-4" /></div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-sm text-gray-900">{review.userName}</p>
                        <span className="text-xs text-gray-400">{new Date(review.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</span>
                      </div>
                      <div className="flex items-center gap-0.5 mb-1.5">
                        {[1,2,3,4,5].map((s) => <Star key={s} className={`w-3 h-3 ${s <= review.rating ? "fill-amber-500 text-amber-500" : "text-gray-300"}`} />)}
                      </div>
                      <p className="text-gray-600 text-sm leading-relaxed">{review.comment}</p>
                      {/* Foto review */}
                      {review.photos && review.photos.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-3">
                          {review.photos.map((src, idx) => (
                            <a
                              key={idx}
                              href={src}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block w-20 h-20 rounded-xl overflow-hidden border border-gray-100 hover:opacity-90 transition shrink-0"
                            >
                              <img src={src} alt={`foto-ulasan-${idx + 1}`} className="w-full h-full object-cover" />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                {approvedReviews.length === 0 && myPendingReviews.length === 0 && (
                  <div className="text-center py-10">
                    <Star className="w-8 h-8 text-gray-200 mx-auto mb-2" />
                    <p className="text-gray-400 text-sm">Belum ada ulasan. Jadilah yang pertama!</p>
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* ── RIGHT SIDEBAR ─────────────────────────────────────────────── */}
          <div className="hidden lg:block">
            <div className="sticky top-20">
              <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-lg">
                <div className="px-5 pt-5 pb-4 border-b border-gray-100">
                  <p className="text-[10px] text-gray-400 uppercase tracking-widest mb-1">{t("tour.startFrom")}</p>
                  <div className="flex items-end justify-between">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-semibold text-[#b8860b]">Rp {activePrice.toLocaleString("id-ID")}</span>
                      {activeOverride && (
                        <span className="text-sm text-gray-300 line-through">Rp {tour.price.toLocaleString("id-ID")}</span>
                      )}
                    </div>
                    {activeOverride && (
                      <div className="flex flex-col gap-1 mt-0.5">
                        <div className="flex items-center gap-1.5 animate-bounce-subtle">
                          <Tag className="w-3.5 h-3.5 text-emerald-500 fill-emerald-50" />
                          <span className="text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-100">
                            {activeOverride.vendorNote || "HARGA SPESIAL"}
                          </span>
                        </div>
                        <p className="text-[9px] text-gray-400 font-medium ml-1">
                          Valid: {activeOverride.startDate} – {activeOverride.endDate}
                        </p>
                      </div>
                    )}
                  </div>
                  </div>
                  <p className="text-gray-400 text-xs mt-1">per {lang === "id" ? "orang" : "pax"}</p>
                </div>

                <div className="px-5 py-4 space-y-4">
                  {/* Tanggal */}
                  {isPrivate ? (
                    <div className="space-y-3">
                      <div className="flex items-center gap-1.5 text-[11px] text-purple-600 bg-purple-50 border border-purple-100 rounded-xl px-3 py-2">
                        <Calendar className="w-3.5 h-3.5 shrink-0" /><span>Pilih tanggal perjalanan Anda sendiri</span>
                      </div>
                      <div>
                        <label className="text-xs text-gray-500 mb-1 block">Tanggal Mulai <span className="text-red-400">*</span></label>
                        <input type="date" min={today} value={selectedDate}
                          onChange={(e) => { setSelectedDate(e.target.value); if (selectedEndDate && selectedEndDate < e.target.value) setSelectedEndDate(""); }}
                          className={`w-full border rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-purple-200 transition ${!selectedDate ? "border-red-200 bg-red-50" : "border-gray-200"}`} />
                      </div>
                      <div>
                        <label className="text-xs text-gray-500 mb-1 block">Tanggal Selesai <span className="text-gray-400">(opsional)</span></label>
                        <input type="date" min={selectedDate || today} value={selectedEndDate} onChange={(e) => setSelectedEndDate(e.target.value)} disabled={!selectedDate}
                          className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-purple-200 disabled:opacity-40 transition" />
                      </div>
                      {selectedDate && (
                        <p className="text-xs text-purple-600 flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" /> {fmtDateRange(selectedDate, selectedEndDate || undefined)}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-center gap-1.5 mb-1"><Calendar className="w-3.5 h-3.5 text-gray-400" /><p className="text-xs text-gray-400">Tanggal Paket</p></div>
                      <p className="text-sm text-gray-800 pl-5">{fmtDateRange(tour.tourStartDate, tour.tourEndDate)}</p>
                    </div>
                  )}

                  {/* Sisa Kuota */}
                  <div>
                    <div className="flex items-center gap-1.5 mb-1"><Users className="w-3.5 h-3.5 text-gray-400" /><p className="text-xs text-gray-400">Sisa Kuota</p></div>
                    <p className="text-sm pl-5">
                      <span className={sisaKuota <= 5 ? "text-red-500" : "text-gray-800"}>{sisaKuota} pax</span>
                      {sisaKuota <= 5 && <span className="text-[10px] text-red-400 ml-1.5">Hampir penuh!</span>}
                    </p>
                  </div>

                  {/* Jumlah Peserta */}
                  <div>
                    <div className="flex items-center gap-1.5 mb-2"><User className="w-3.5 h-3.5 text-gray-400" /><p className="text-xs text-gray-400">Jumlah Peserta</p></div>
                    <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden">
                      <button onClick={() => setParticipants(Math.max(1, participants - 1))} className="w-10 h-10 flex items-center justify-center text-gray-500 hover:bg-gray-50 transition shrink-0"><Minus className="w-3.5 h-3.5" /></button>
                      <span className="flex-1 text-center text-sm text-gray-900 border-x border-gray-200 h-10 flex items-center justify-center">{participants}</span>
                      <button onClick={() => setParticipants(Math.min(tour.maxParticipants, participants + 1))} className="w-10 h-10 flex items-center justify-center text-gray-500 hover:bg-gray-50 transition shrink-0"><Plus className="w-3.5 h-3.5" /></button>
                    </div>
                    <p className="text-[10px] text-gray-400 mt-1 pl-1">Maks. {tour.maxParticipants} orang</p>
                  </div>

                  {/* Titik Jemput — Private Tour: text input bebas; Non-private: dropdown SELALU muncul */}
                  <div>
                    <div className="flex items-center gap-1.5 mb-2">
                      <MapPin className="w-3.5 h-3.5 text-gray-400" />
                      <p className="text-xs text-gray-400">
                        {tour.category === "Private Tour" ? "Lokasi Penjemputan" : "Titik Jemput / Kumpul"}
                        {tour.category !== "Private Tour" && <span className="text-red-400 ml-0.5">*</span>}
                      </p>
                    </div>
                    {tour.category === "Private Tour" ? (
                      <>
                        <input
                          type="text"
                          value={selectedPickup}
                          onChange={(e) => setSelectedPickup(e.target.value)}
                          placeholder="Bandara Ngurah Rai T2, Hotel Kuta..."
                          className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-300 transition bg-white placeholder:text-gray-400"
                        />
                        <p className="text-[11px] text-gray-400 mt-1.5 pl-1">CS akan konfirmasi jadwal jemput via WhatsApp</p>
                      </>
                    ) : (
                      <>
                        <div className="relative">
                          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-400 pointer-events-none z-10" />
                          <select
                            value={selectedPickup}
                            onChange={(e) => setSelectedPickup(e.target.value)}
                            className={`w-full border rounded-xl pl-9 pr-8 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-300 transition bg-white appearance-none cursor-pointer ${!selectedPickup ? "border-gray-200 text-gray-400" : "border-gray-300 text-gray-800"}`}
                          >
                            <option value="">— Pilih titik jemput —</option>
                            {pickupList.map((pt, i) => (
                              <option key={i} value={pt}>{pt}</option>
                            ))}
                          </select>
                          <svg className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                        </div>
                        {selectedPickup ? (
                          <p className="text-[11px] text-blue-600 flex items-center gap-1 mt-1.5 pl-1">
                            <Check className="w-3 h-3 shrink-0" /> {selectedPickup.split(" - ")[0]}
                          </p>
                        ) : pickupList.length === 0 ? (
                          <p className="text-[11px] text-gray-400 flex items-center gap-1 mt-1.5 pl-1">
                            <Clock className="w-3 h-3 shrink-0" /> Akan dikonfirmasi CS via WhatsApp
                          </p>
                        ) : null}
                      </>
                    )}
                  </div>

                  {/* Kode Promo */}
                  <div>
                    <div className="flex items-center gap-1.5 mb-2"><Ticket className="w-3.5 h-3.5 text-gray-400" /><p className="text-xs text-gray-400">Kode Promo</p></div>
                    {promoApplied ? (
                      <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2.5">
                        <div className="flex items-center gap-2">
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span className="text-xs text-emerald-700 font-mono">{promoApplied.code}</span>
                          <span className="text-xs text-emerald-600">· {promoApplied.discountType === "percent" ? `${promoApplied.discountValue}% off` : `Rp ${promoApplied.discountValue.toLocaleString("id-ID")} off`}</span>
                        </div>
                        <button onClick={handleRemovePromo} className="w-5 h-5 rounded-full bg-red-100 flex items-center justify-center hover:bg-red-200 transition"><X className="w-3 h-3 text-red-500" /></button>
                      </div>
                    ) : (
                      <div className="flex gap-1.5">
                        <input type="text" value={promoInput} onChange={(e) => { setPromoInput(e.target.value.toUpperCase()); setPromoError(""); }} onKeyDown={(e) => e.key === "Enter" && handleApplyPromo()} placeholder="Contoh: LUXENEW20"
                          className="flex-1 border border-gray-200 rounded-xl px-3 py-2.5 text-xs font-mono placeholder:font-sans outline-none focus:ring-2 focus:ring-amber-200 focus:border-amber-300 transition" />
                        <button onClick={handleApplyPromo} className="bg-amber-500 hover:bg-amber-600 text-white px-3.5 py-2.5 rounded-xl text-xs transition shrink-0">Pakai</button>
                      </div>
                    )}
                    {promoError && <p className="text-red-500 text-[11px] mt-1 pl-1">{promoError}</p>}
                  </div>

                  {/* Price breakdown */}
                  <div className="bg-gray-50 rounded-xl px-4 py-3 space-y-1.5">
                    <div className="flex justify-between text-xs text-gray-500">
                      <span>Rp {activePrice.toLocaleString("id-ID")} × {participants} orang</span>
                      <span>Rp {subtotalCalc.toLocaleString("id-ID")}</span>
                    </div>
                    {promoApplied && (
                      <div className="flex justify-between text-xs text-emerald-600">
                        <span>Diskon ({promoApplied.code})</span><span>- Rp {discountCalc.toLocaleString("id-ID")}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-sm text-gray-900 pt-1.5 border-t border-gray-200">
                      <span>{t("tour.total")}</span><span className="text-[#b8860b]">Rp {totalCalc.toLocaleString("id-ID")}</span>
                    </div>
                  </div>

                  {/* CTA */}
                  {currentUser ? (
                    <div className="space-y-2">
                      <button ref={addBtnRef} onClick={handleAddToCart} className="w-full flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-600 text-white py-3 rounded-xl text-sm transition">
                        <ShoppingCart className="w-4 h-4" /> {t("tour.addToCart")}
                      </button>
                      <button onClick={handleOrderNow} className="w-full flex items-center justify-center gap-2 bg-[#b8860b] hover:bg-[#9a7009] text-white py-3 rounded-xl text-sm transition">
                        <Send className="w-4 h-4" /> Pesan Sekarang
                      </button>
                    </div>
                  ) : (
                    <button onClick={() => navigate("/login")} className="w-full flex items-center justify-center gap-2 bg-gray-800 hover:bg-gray-900 text-white py-3 rounded-xl text-sm transition">
                      <LogIn className="w-4 h-4" /> Login untuk Memesan
                    </button>
                  )}
                  <p className="text-[10px] text-gray-400 text-center">Pembayaran aman · Konfirmasi instan · CS 24/7</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ══ MOBILE STICKY BAR ════════════════════════════════════════════════ */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-100 shadow-[0_-4px_20px_rgba(0,0,0,0.08)]">
        {isPrivate && (
          <div className="px-3 pt-2.5 pb-1.5 flex gap-2 border-b border-purple-100 bg-purple-50/60">
            <div className="flex-1">
              <p className="text-[10px] text-purple-500 mb-0.5">Tgl Mulai <span className="text-red-400">*</span></p>
              <input type="date" min={today} value={selectedDate} onChange={(e) => { setSelectedDate(e.target.value); if (selectedEndDate && selectedEndDate < e.target.value) setSelectedEndDate(""); }}
                className="w-full border border-purple-200 rounded-lg px-2 py-1 text-xs outline-none focus:ring-1 focus:ring-purple-400 bg-white" />
            </div>
            <div className="flex-1">
              <p className="text-[10px] text-purple-500 mb-0.5">Tgl Selesai <span className="text-gray-400">(opsional)</span></p>
              <input type="date" min={selectedDate || today} value={selectedEndDate} onChange={(e) => setSelectedEndDate(e.target.value)} disabled={!selectedDate}
                className="w-full border border-purple-200 rounded-lg px-2 py-1 text-xs outline-none focus:ring-1 focus:ring-purple-400 bg-white disabled:opacity-40" />
            </div>
          </div>
        )}
        {!isPrivate && (
          <div className="flex items-center justify-between px-4 pt-2.5 pb-1">
            <div>
              <p className="text-[10px] text-gray-400 leading-none">Mulai dari</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <p className="text-[#b8860b] leading-tight font-semibold text-sm">Rp {activePrice.toLocaleString("id-ID")}</p>
                {activeOverride && <span className="text-[9px] text-gray-300 line-through">Rp {tour.price.toLocaleString("id-ID")}</span>}
              </div>
              {activeOverride && (
                <p className="text-[9px] text-emerald-600 font-bold mt-0.5 flex items-center gap-1">
                  ✨ {activeOverride.vendorNote || "Promo Spesial"}
                </p>
              )}
            </div>
            {tour.tourStartDate && (
              <span className="text-[10px] text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full flex items-center gap-1">
                <Calendar className="w-3 h-3" />{fmtDateRange(tour.tourStartDate, tour.tourEndDate)}
              </span>
            )}
          </div>
        )}
        {isPrivate && (
          <div className="flex items-center justify-between px-4 pt-1.5 pb-0.5">
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <p className="text-[#b8860b] leading-tight font-semibold text-sm">Rp {activePrice.toLocaleString("id-ID")}</p>
                {activeOverride && <span className="text-[10px] text-gray-300 line-through">Rp {tour.price.toLocaleString("id-ID")}</span>}
              </div>
              {activeOverride && (
                <p className="text-[9px] text-emerald-600 font-bold flex items-center gap-1">
                  ✨ {activeOverride.vendorNote}
                </p>
              )}
            </div>
            {selectedDate && (
              <span className="text-[10px] text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full flex items-center gap-1">
                <Check className="w-3 h-3" />{fmtDateRange(selectedDate, selectedEndDate || undefined)}
              </span>
            )}
          </div>
        )}
        {/* Pickup point row — mobile sticky bar — selalu tampil untuk semua paket */}
        <div className="px-3 py-2 border-b border-blue-100 bg-blue-50/60">
          <div className="flex items-center gap-1.5 mb-1">
            <MapPin className="w-3 h-3 text-blue-500 shrink-0" />
            <p className="text-[10px] text-blue-600">
              {tour?.category === "Private Tour" ? "Lokasi Penjemputan" : <>Titik Jemput <span className="text-red-400">*</span></>}
            </p>
            {selectedPickup && <span className="text-[10px] text-blue-600 truncate ml-auto">✓ {selectedPickup.split(" - ")[0]}</span>}
          </div>
          {tour?.category === "Private Tour" ? (
            <input
              type="text"
              value={selectedPickup}
              onChange={(e) => setSelectedPickup(e.target.value)}
              placeholder="Tulis lokasi jemput/kumpul Anda..."
              className="w-full border border-blue-200 rounded-lg px-2 py-1.5 text-xs outline-none focus:ring-1 focus:ring-blue-300 bg-white transition placeholder:text-gray-400"
            />
          ) : (
            <div className="relative">
              <MapPin className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-blue-400 pointer-events-none z-10" />
              <select
                value={selectedPickup}
                onChange={(e) => setSelectedPickup(e.target.value)}
                className={`w-full border rounded-lg pl-7 pr-6 py-1.5 text-xs outline-none focus:ring-1 focus:ring-blue-300 bg-white transition appearance-none cursor-pointer ${!selectedPickup ? "border-blue-200 text-gray-400" : "border-blue-400 text-gray-800"}`}
              >
                <option value="">— Pilih titik jemput —</option>
                {pickupList.map((pt, i) => (
                  <option key={i} value={pt}>{pt}</option>
                ))}
              </select>
              <svg className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-blue-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 px-3 pb-2.5 pt-1">
          <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden shrink-0">
            <button onClick={() => setParticipants(Math.max(1, participants - 1))} className="w-8 h-8 flex items-center justify-center text-gray-500 hover:bg-gray-50 transition"><Minus className="w-3 h-3" /></button>
            <span className="w-7 text-center text-xs border-x border-gray-200 h-8 flex items-center justify-center">{participants}</span>
            <button onClick={() => setParticipants(Math.min(tour.maxParticipants, participants + 1))} className="w-8 h-8 flex items-center justify-center text-gray-500 hover:bg-gray-50 transition"><Plus className="w-3 h-3" /></button>
          </div>
          {currentUser ? (
            <>
              <button ref={addBtnRef} onClick={handleAddToCart} className="flex-1 flex items-center justify-center gap-1.5 bg-amber-500 hover:bg-amber-600 text-white py-2.5 rounded-lg text-xs transition">
                <ShoppingCart className="w-3.5 h-3.5 shrink-0" /> Keranjang
              </button>
              <button onClick={handleOrderNow} className="flex-1 flex items-center justify-center gap-1.5 bg-[#b8860b] hover:bg-[#9a7009] text-white py-2.5 rounded-lg text-xs transition">
                <Send className="w-3.5 h-3.5 shrink-0" /> Pesan
              </button>
            </>
          ) : (
            <button onClick={() => navigate("/login")} className="flex-1 flex items-center justify-center gap-1.5 bg-gray-800 hover:bg-gray-900 text-white py-2.5 rounded-lg text-xs transition">
              <LogIn className="w-3.5 h-3.5 shrink-0" /> Login untuk Memesan
            </button>
          )}
        </div>
      </div>

      <div className={`lg:hidden ${isPrivate ? "h-[175px]" : "h-[130px]"}`} />
    </div>
  );
}