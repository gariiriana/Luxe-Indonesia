import React, { useState, useEffect, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { db } from "../lib/firebase";
import { collection, getDocs, addDoc, updateDoc, doc, query, where, orderBy } from "firebase/firestore";
import { TourPackage } from "./HomePage";
import { ImageWithFallback } from "../components/figma/ImageWithFallback";
import { toast } from "sonner";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import logoAsset from "figma:asset/ae9eab705407af4cfde9de69b6a193e9e9945690.png";
import {
  LayoutDashboard, Package, PlusCircle, BarChart3, ShoppingBag,
  X, Save, Upload, Users, CheckCircle, Star, MessageSquare,
  FileDown, XCircle, Search, User, Phone, Globe, MapPin,
  Building2, Camera, Tag, ArrowLeft, Clock, Calendar,
  ChevronLeft, ChevronRight, Info, Percent, Gift, Menu,
  TrendingUp, AlertCircle, Edit2, Check, Wallet, Trash2,
} from "lucide-react";
import { VendorWaitingApproval } from "./VendorWaitingApproval";
import { PromoManager } from "../components/vendor/PromoManager";
import { WalletManager } from "../components/vendor/WalletManager";
import { generateDummyData } from "../lib/generateDummyData";
import { ScrollableTable } from "../components/vendor/ScrollableTable";
import { getWalletBalance } from "../lib/vendorWallet";
import { getVendorPriceOverrides, savePriceOverride, deletePriceOverride, PriceOverride } from "../lib/priceOverrides";
import { PriceManager } from "../components/PriceManager";
import { isDepartingSoon, getDaysRemaining, getCountdownLabel } from "../lib/dateUtils";

const CATEGORIES = [
  "Open Trip", "Private Tour", "Hiking / Camping", "Rafting",
  "Snorkeling / Diving", "Jeep Adventure", "Local Experience",
];

// ── Travel Slideshow ───────────────────────────────────────────────────────
const TRAVEL_SLIDES = [
  { url: "https://images.unsplash.com/photo-1715755455989-76413081ad10?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxCYWxpJTIwcmljZSUyMHRlcnJhY2UlMjBJbmRvbmVzaWElMjB0cmF2ZWx8ZW58MXx8fHwxNzcyMjY1NTEzfDA&ixlib=rb-4.1.0&q=80&w=1080", title: "Tegalalang, Bali", desc: "Sawah terasering ikonik di jantung Ubud" },
  { url: "https://images.unsplash.com/photo-1620549146260-938c38c31c13?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxCb3JvYnVkdXIlMjB0ZW1wbGUlMjBzdW5yaXNlJTIwSmF2YSUyMEluZG9uZXNpYXxlbnwxfHx8fDE3NzIyNjU1MTV8MA&ixlib=rb-4.1.0&q=80&w=1080", title: "Borobudur, Jawa Tengah", desc: "Candi Buddha terbesar di dunia, warisan UNESCO" },
  { url: "https://images.unsplash.com/photo-1703769605311-a8a837521cbb?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxSYWphJTIwQW1wYXQlMjBQYXB1YSUyMEluZG9uZXNpYSUyMHR1cnF1b2lzZSUyMHdhdGVyfGVufDF8fHx8MTc3MjI2NTUxNnww&ixlib=rb-4.1.0&q=80&w=1080", title: "Raja Ampat, Papua Barat", desc: "Surga bawah laut dengan biodiversitas tertinggi" },
  { url: "https://images.unsplash.com/photo-1751643274240-91affce4d875?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxCcm9tbyUyMHZvbGNhbm8lMjBJbmRvbmVzaWElMjBjcmF0ZXIlMjBzdW5yaXNlfGVufDF8fHx8MTc3MjI2NTUxNnww&ixlib=rb-4.1.0&q=80&w=1080", title: "Gunung Bromo, Jawa Timur", desc: "Kaldera vulkanik yang memukau saat fajar menyingsing" },
  { url: "https://images.unsplash.com/photo-1755788057728-9d2c064dceb6?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxLb21vZG8lMjBpc2xhbmQlMjBkcmFnb24lMjBJbmRvbmVzaWElMjBhZHZlbnR1cmV8ZW58MXx8fHwxNzcyMjY1NTE1fDA&ixlib=rb-4.1.0&q=80&w=1080", title: "Taman Nasional Komodo, NTT", desc: "Rumah sang naga purba, destinasi petualangan kelas dunia" },
  { url: "https://images.unsplash.com/photo-1606021241077-10c39c571d76?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxMb21ib2slMjBwaW5rJTIwYmVhY2glMjBJbmRvbmVzaWElMjBzbm9ya2VsaW5nfGVufDF8fHx8MTc3MjI2NTUxOXww&ixlib=rb-4.1.0&q=80&w=1080", title: "Pink Beach, Lombok", desc: "Pantai pasir merah muda langka, keajaiban alam NTB" },
];

function TravelSlideshow() {
  const [current, setCurrent] = useState(0);
  const [fading, setFading] = useState(false);
  useEffect(() => {
    const timer = setInterval(() => {
      setFading(true);
      setTimeout(() => { setCurrent((c) => (c + 1) % TRAVEL_SLIDES.length); setFading(false); }, 600);
    }, 4500);
    return () => clearInterval(timer);
  }, []);
  const goTo = (idx: number) => {
    if (idx === current) return;
    setFading(true);
    setTimeout(() => { setCurrent(idx); setFading(false); }, 600);
  };
  const slide = TRAVEL_SLIDES[current];
  return (
    <div className="relative w-full h-48 sm:h-64 lg:h-80 rounded-2xl overflow-hidden shadow-lg">
      <img src={slide.url} alt={slide.title} className="absolute inset-0 w-full h-full object-cover" style={{ opacity: fading ? 0 : 1, transition: "opacity 0.6s ease" }} />
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
      <div className="absolute top-4 left-4">
        <span className="text-[10px] sm:text-xs tracking-[0.2em] text-[#e8c97a] uppercase bg-black/30 backdrop-blur-sm px-2.5 py-1 rounded-full">✦ Indonesia Luxe Travel</span>
      </div>
      <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-6" style={{ opacity: fading ? 0 : 1, transition: "opacity 0.5s ease" }}>
        <p className="text-white text-base sm:text-xl mb-0.5 drop-shadow">{slide.title}</p>
        <p className="text-white/75 text-[11px] sm:text-sm leading-snug drop-shadow hidden sm:block">{slide.desc}</p>
      </div>
      <div className="absolute bottom-4 right-12 sm:bottom-6 sm:right-14 flex gap-1.5 items-center">
        {TRAVEL_SLIDES.map((_, i) => (
          <button key={i} onClick={() => goTo(i)} className="rounded-full focus:outline-none" style={{ width: i === current ? 20 : 6, height: 6, background: i === current ? "#e8c97a" : "rgba(255,255,255,0.45)", transition: "all 0.3s" }} />
        ))}
      </div>
      <button onClick={() => goTo((current - 1 + TRAVEL_SLIDES.length) % TRAVEL_SLIDES.length)} className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center text-white hover:bg-black/50 transition-colors">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="15 18 9 12 15 6" /></svg>
      </button>
      <button onClick={() => goTo((current + 1) % TRAVEL_SLIDES.length)} className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center text-white hover:bg-black/50 transition-colors">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6" /></svg>
      </button>
    </div>
  );
}

interface VendorOrder {
  id: string; userName: string; userEmail: string; userPhone: string;
  items: any[]; totalPrice: number; paymentStatus: string;
  orderStatus: string; createdAt: string; paymentProof?: string;
  bankName?: string; notes?: string; rejectionReason?: string;
}
interface VendorReview {
  id: string; tourId: string; userId: string; userName: string;
  rating: number; comment: string; createdAt: string;
  status: "pending" | "approved" | "rejected";
}

// ── Status badge ──────────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  const { t } = useLanguage();
  const cfg: Record<string, { dot: string; text: string; label: string }> = {
    confirmed: { dot: "bg-emerald-500", text: "text-emerald-700", label: "Confirmed" },
    approved:  { dot: "bg-emerald-500", text: "text-emerald-700", label: "Approved" },
    pending:   { dot: "bg-amber-400",   text: "text-amber-700",   label: "Pending" },
    rejected:  { dot: "bg-red-500",     text: "text-red-600",     label: "Rejected" },
    cancelled: { dot: "bg-red-500",     text: "text-red-600",     label: "Cancelled" },
    completed: { dot: "bg-blue-500",    text: "text-blue-600",    label: "Completed" },
  };
  const c = cfg[status] ?? { dot: "bg-gray-400", text: "text-gray-500", label: status };
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs ${c.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${c.dot}`} />
      {c.label}
    </span>
  );
}

// ── Tour Detail Inline View ──────────────────────────────────────────────────
function TourDetailView({ 
  tour, onBack, openConfirm, closeConfirm 
}: { 
  tour: TourPackage; 
  onBack: () => void;
  openConfirm: (cfg: any) => void;
  closeConfirm: () => void;
}) {
  const { t, lang } = useLanguage();
  const [imgIdx, setImgIdx] = useState(0);
  const [showPriceManagement, setShowPriceManagement] = useState(false);
  const validImages = tour.images?.filter(Boolean) || [];

  return (
    <div className="space-y-4">
      <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-amber-700 transition">
        <ArrowLeft className="w-4 h-4" />
        {lang === "id" ? "Kembali ke Daftar Paket" : "Back to Package List"}
      </button>

      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
        {validImages.length > 0 && (
          <div className="relative bg-gray-100 aspect-[16/9]">
            <img src={validImages[imgIdx]} alt={tour.title} className="w-full h-full object-cover" />
            {validImages.length > 1 && (
              <>
                <button onClick={() => setImgIdx((imgIdx - 1 + validImages.length) % validImages.length)} className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center text-white hover:bg-black/50 transition">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button onClick={() => setImgIdx((imgIdx + 1) % validImages.length)} className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center text-white hover:bg-black/50 transition">
                  <ChevronRight className="w-4 h-4" />
                </button>
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                  {validImages.map((_, i) => (
                    <button key={i} onClick={() => setImgIdx(i)} className={`w-2 h-2 rounded-full transition ${i === imgIdx ? "bg-white" : "bg-white/40"}`} />
                  ))}
                </div>
              </>
            )}
            <div className="absolute top-3 right-3">
              <span className={`text-xs px-3 py-1 rounded-full backdrop-blur-sm ${tour.approved ? "bg-emerald-500/90 text-white" : "bg-amber-400/90 text-white"}`}>
                {tour.approved ? (lang === "id" ? "Disetujui" : "Approved") : (lang === "id" ? "Menunggu" : "Pending")}
              </span>
            </div>
          </div>
        )}

        <div className="p-5 sm:p-6 space-y-5">
          <div>
            <h3 className="text-lg text-gray-900">{tour.title}</h3>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-2.5">
              <span className="flex items-center gap-1.5 text-xs text-gray-500"><MapPin className="w-3.5 h-3.5 text-gray-400" /> {tour.location}</span>
              {tour.duration && <span className="flex items-center gap-1.5 text-xs text-gray-500"><Clock className="w-3.5 h-3.5 text-gray-400" /> {tour.duration}</span>}
              {tour.maxParticipants && <span className="flex items-center gap-1.5 text-xs text-gray-500"><Users className="w-3.5 h-3.5 text-gray-400" /> {lang === "id" ? `Maks. ${tour.maxParticipants} peserta` : `Max. ${tour.maxParticipants} participants`}</span>}
              <span className="flex items-center gap-1.5 text-xs text-gray-500"><Tag className="w-3.5 h-3.5 text-gray-400" /> {tour.category}</span>
            </div>
            {(tour.tourStartDate || tour.tourEndDate) && (
              <div className="flex items-center gap-1.5 text-xs text-gray-500 mt-2">
                <Calendar className="w-3.5 h-3.5 text-gray-400" />
                {tour.tourStartDate && tour.tourEndDate ? `${tour.tourStartDate} — ${tour.tourEndDate}` : tour.tourStartDate || tour.tourEndDate}
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4 bg-amber-50 border border-amber-100 rounded-2xl px-5 py-4 sm:px-4 sm:py-3">
            <div className="flex-1">
              <p className="text-[10px] sm:text-xs text-amber-600 uppercase tracking-wider font-medium">{lang === "id" ? "Harga per orang" : "Price per person"}</p>
              <p className="text-xl sm:text-lg text-amber-800 font-semibold mt-0.5">
                {tour.price?.toLocaleString("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 })}
              </p>
            </div>
            
            <div className="flex flex-row items-center justify-between sm:justify-end gap-4 border-t border-amber-200/50 pt-4 sm:pt-0 sm:border-0">
              <div className="sm:text-right order-2 sm:order-1">
                <div className="flex items-center gap-1"><Star className="w-4 h-4 text-amber-500 fill-amber-500" /><span className="text-sm text-gray-900 font-medium">{tour.rating?.toFixed(1) || "0.0"}</span></div>
                <p className="text-[10px] text-gray-400 mt-0.5 whitespace-nowrap">{tour.reviewCount || 0} {lang === "id" ? "ulasan" : "reviews"}</p>
              </div>

              {tour.approved && (
                <button 
                  onClick={() => setShowPriceManagement(!showPriceManagement)}
                  className={`flex items-center justify-center gap-2 px-4 py-2.5 sm:py-1.5 rounded-xl text-xs font-semibold transition order-1 sm:order-2 flex-1 sm:flex-none ${showPriceManagement ? "bg-amber-600 text-white shadow-inner" : "bg-amber-500 text-white hover:bg-amber-600 shadow-md shadow-amber-200"}`}
                >
                  <PlusCircle className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                  <span className="whitespace-nowrap">{lang === "id" ? "Ajukan Harga Khusus" : "Request Special Price"}</span>
                </button>
              )}
            </div>
          </div>

          {/* Price Management Section (History always visible, Form toggled) */}
          {tour.approved && (
            <div className="pt-2">
              <PriceManager 
                tours={[tour]} 
                targetTour={tour} 
                initialShowForm={showPriceManagement}
                openConfirm={openConfirm}
                closeConfirm={closeConfirm}
                onClose={() => setShowPriceManagement(false)} 
              />
            </div>
          )}

          {tour.description && (
            <div>
              <p className="text-xs text-gray-400 mb-1.5">{lang === "id" ? "Deskripsi" : "Description"}</p>
              <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">{tour.description}</p>
            </div>
          )}

          {(tour.highlights ?? []).filter(Boolean).length > 0 && (
            <div>
              <p className="text-xs text-gray-400 mb-2">{lang === "id" ? "Highlights" : "Highlights"}</p>
              <div className="flex flex-wrap gap-2">
                {tour.highlights.filter(Boolean).map((h, i) => (
                  <span key={i} className="inline-flex items-center gap-1 text-xs bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full border border-emerald-100">
                    <CheckCircle className="w-3 h-3" /> {h}
                  </span>
                ))}
              </div>
            </div>
          )}

          {(tour.includes ?? []).filter(Boolean).length > 0 && (
            <div>
              <p className="text-xs text-gray-400 mb-2">{lang === "id" ? "Sudah Termasuk" : "Included"}</p>
              <ul className="grid sm:grid-cols-2 gap-x-4 gap-y-1.5">
                {tour.includes.filter(Boolean).map((item, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm text-gray-600">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> {item}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {(tour.itinerary ?? []).filter(Boolean).length > 0 && (
            <div>
              <p className="text-xs text-gray-400 mb-2">{lang === "id" ? "Itinerary" : "Itinerary"}</p>
              <div className="space-y-2">
                {tour.itinerary.filter(Boolean).map((step, i) => (
                  <div key={i} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className="w-6 h-6 rounded-full bg-amber-100 flex items-center justify-center text-[10px] text-amber-700 shrink-0">{i + 1}</div>
                      {i < tour.itinerary.filter(Boolean).length - 1 && <div className="w-px flex-1 bg-amber-200 mt-1" />}
                    </div>
                    <p className="text-sm text-gray-700 pb-2">{step}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Pickup Points */}
          {((tour as any).pickupPoints ?? []).filter(Boolean).length > 0 && (
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <MapPin className="w-3.5 h-3.5 text-blue-500" />
                <p className="text-xs text-blue-700">Titik Penjemputan</p>
              </div>
              <div className="space-y-1.5">
                {(tour as any).pickupPoints.filter(Boolean).map((pt: string, i: number) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className="w-5 h-5 rounded-full bg-blue-200 flex items-center justify-center text-[9px] text-blue-700 shrink-0">{i + 1}</div>
                    <p className="text-xs text-blue-800">{pt}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Meta info */}
          <div className="bg-gray-50 rounded-xl px-4 py-3 space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-gray-400">Status</span>
              <StatusBadge status={tour.approved ? "approved" : (tour as any).approvalStatus === "rejected" ? "rejected" : "pending"} />
            </div>
            {tour.createdAt && (
              <div className="flex justify-between text-xs">
                <span className="text-gray-400">{lang === "id" ? "Tanggal Dibuat" : "Created Date"}</span>
                <span className="text-gray-600">{new Date(tour.createdAt).toLocaleDateString(lang === "id" ? "id-ID" : "en-US", { day: "numeric", month: "long", year: "numeric" })}</span>
              </div>
            )}
            <div className="flex justify-between text-xs">
              <span className="text-gray-400">ID</span>
              <span className="text-gray-400 font-mono">{tour.id?.slice(0, 16)}…</span>
            </div>
          </div>

          {/* Admin remark / rejection note */}
          {!tour.approved && (
            <div className="space-y-2">
              {tour.adminRemark && (
                <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-start gap-2.5">
                  <XCircle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-red-600 mb-1">
                      {lang === "id" ? "Catatan dari Admin:" : "Admin Remarks:"}
                    </p>
                    <p className="text-xs text-red-800 leading-relaxed">{tour.adminRemark}</p>
                  </div>
                </div>
              )}
              <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                <p className="text-xs text-amber-800">
                  {lang === "id"
                    ? "Paket ini sedang menunggu persetujuan admin. Setelah disetujui, paket akan tampil di halaman utama dan dapat dipesan oleh user."
                    : "This package is awaiting admin approval. Once approved, it will appear on the homepage and can be booked by users."}
                </p>
              </div>
            </div>
          )}

          <button onClick={onBack} className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 py-2.5 rounded-xl text-sm transition-colors">
            {lang === "id" ? "Tutup" : "Close"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Payment Proof Lightbox ───────────────────────────────────────────────────
function PaymentProofLightbox({ url, onClose }: { url: string; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/75" />
      <div className="relative max-w-md w-full bg-white rounded-xl overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <img src={url} alt="Bukti Pembayaran" className="w-full max-h-[70vh] object-contain" />
        <button onClick={onClose} className="absolute top-2 right-2 bg-black/50 text-white p-1.5 rounded-full hover:bg-black/70 transition">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

// ── Default form state ───────────────────────────────────────────────────────
const DEFAULT_FORM = {
  title: "", description: "", category: CATEGORIES[0], location: "",
  price: "", duration: "", maxParticipants: "", images: ["", "", ""],
  highlights: ["", "", ""], includes: ["", "", ""], itinerary: ["", "", ""],
  tourStartDate: "", tourEndDate: "",
  pickupPoints: ["", "", ""], // titik jemput
};

// ── Vendor Profile Editor ─────────────────────────────────────────────────────
function VendorProfileEditor() {
  const { userProfile, updateProfile } = useAuth();
  const { lang } = useLanguage();
  const photoInputRef = useRef<HTMLInputElement>(null);

  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string>(userProfile?.photoURL || "");
  const [form, setForm] = useState({
    displayName: userProfile?.displayName || "",
    vendorName: userProfile?.vendorName || "",
    phone: (userProfile as any)?.phone || "",
    vendorDescription: userProfile?.vendorDescription || "",
    photoURL: userProfile?.photoURL || "",
  });

  // Sync form when userProfile changes
  useEffect(() => {
    setForm({
      displayName: userProfile?.displayName || "",
      vendorName: userProfile?.vendorName || "",
      phone: (userProfile as any)?.phone || "",
      vendorDescription: userProfile?.vendorDescription || "",
      photoURL: userProfile?.photoURL || "",
    });
    setPhotoPreview(userProfile?.photoURL || "");
  }, [userProfile]);

  function handlePhotoFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Ukuran foto maksimal 2MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const base64 = ev.target?.result as string;
      setPhotoPreview(base64);
      setForm((prev) => ({ ...prev, photoURL: base64 }));
    };
    reader.readAsDataURL(file);
  }

  async function handleSave() {
    if (!form.displayName.trim()) {
      toast.error("Nama tidak boleh kosong");
      return;
    }
    setSaving(true);
    try {
      await updateProfile({
        displayName: form.displayName.trim(),
        vendorName: form.vendorName.trim(),
        phone: form.phone.trim(),
        vendorDescription: form.vendorDescription.trim(),
        photoURL: form.photoURL,
      } as any);
      toast.success("Profil berhasil diperbarui!");
      setEditMode(false);
    } catch {
      toast.error("Gagal menyimpan profil");
    }
    setSaving(false);
  }

  function handleCancel() {
    setForm({
      displayName: userProfile?.displayName || "",
      vendorName: userProfile?.vendorName || "",
      phone: (userProfile as any)?.phone || "",
      vendorDescription: userProfile?.vendorDescription || "",
      photoURL: userProfile?.photoURL || "",
    });
    setPhotoPreview(userProfile?.photoURL || "");
    setEditMode(false);
  }

  const avatarLetter = (form.displayName || userProfile?.email || "V").charAt(0).toUpperCase();

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-gray-800">Profil Vendor</h2>
          <p className="text-xs text-gray-400 mt-0.5">
            {editMode
              ? (lang === "id" ? "Mode edit aktif — simpan perubahan Anda" : "Edit mode active — save your changes")
              : (lang === "id" ? "Informasi akun dan identitas vendor" : "Account and vendor identity information")}
          </p>
        </div>
        {!editMode ? (
          <button
            onClick={() => setEditMode(true)}
            className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white text-sm rounded-xl transition"
          >
            <Edit2 className="w-3.5 h-3.5" />
            {lang === "id" ? "Edit Profil" : "Edit Profile"}
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              onClick={handleCancel}
              className="px-4 py-2 border border-gray-200 text-gray-600 text-sm rounded-xl hover:bg-gray-50 transition"
            >
              {lang === "id" ? "Batal" : "Cancel"}
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white text-sm rounded-xl transition disabled:opacity-50"
            >
              {saving ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Check className="w-4 h-4" />
              )}
              {saving ? "Menyimpan..." : (lang === "id" ? "Simpan" : "Save")}
            </button>
          </div>
        )}
      </div>

      {/* Profile Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {/* Photo + basic info header */}
        <div className="relative px-6 pt-6 pb-5 border-b border-gray-100 bg-gradient-to-br from-amber-50/60 to-white">
          <div className="flex items-start gap-5">
            {/* Avatar with edit overlay */}
            <div className="relative shrink-0">
              <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-amber-200 shadow-md">
                {photoPreview ? (
                  <img src={photoPreview} alt="avatar" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#b8860b] to-amber-400 flex items-center justify-center text-white text-3xl">
                    {avatarLetter}
                  </div>
                )}
              </div>
              {editMode && (
                <>
                  <button
                    onClick={() => photoInputRef.current?.click()}
                    className="absolute -bottom-2 -right-2 w-8 h-8 bg-amber-500 hover:bg-amber-600 text-white rounded-full flex items-center justify-center shadow-lg transition"
                    title="Ganti foto"
                  >
                    <Camera className="w-3.5 h-3.5" />
                  </button>
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handlePhotoFile}
                  />
                </>
              )}
            </div>

            {/* Name & email */}
            <div className="flex-1 min-w-0 pt-1">
              {editMode ? (
                <div className="space-y-2">
                  <div>
                    <label className="text-[10px] text-gray-400 uppercase tracking-wider">
                      {lang === "id" ? "Nama Tampilan" : "Display Name"}
                    </label>
                    <input
                      value={form.displayName}
                      onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                      placeholder="Nama lengkap"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-amber-400 transition mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-gray-400 uppercase tracking-wider">
                      {lang === "id" ? "Nama Vendor / Bisnis" : "Vendor / Business Name"}
                    </label>
                    <input
                      value={form.vendorName}
                      onChange={(e) => setForm({ ...form, vendorName: e.target.value })}
                      placeholder="Nama bisnis/agen travel"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-amber-400 transition mt-1"
                    />
                  </div>
                </div>
              ) : (
                <>
                  <p className="text-gray-900 truncate">{form.displayName || "—"}</p>
                  {form.vendorName && (
                    <p className="text-sm text-amber-700 truncate">{form.vendorName}</p>
                  )}
                  <p className="text-xs text-gray-400 mt-0.5 truncate">{userProfile?.email}</p>
                  <div className="flex items-center gap-1.5 mt-2 bg-amber-50 border border-amber-200 text-amber-700 text-[11px] px-2.5 py-0.5 rounded-full w-fit">
                    <CheckCircle className="w-3 h-3" /> Verified Vendor
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Photo URL input (edit mode extra option) */}
          {editMode && (
            <div className="mt-4">
              <label className="text-[10px] text-gray-400 uppercase tracking-wider block mb-1">
                {lang === "id" ? "URL Foto (opsional, atau upload di atas)" : "Photo URL (optional, or upload above)"}
              </label>
              <input
                value={form.photoURL.startsWith("data:") ? "" : form.photoURL}
                onChange={(e) => {
                  const val = e.target.value;
                  setForm({ ...form, photoURL: val });
                  setPhotoPreview(val);
                }}
                placeholder="https://example.com/photo.jpg"
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-amber-400 transition"
              />
              {photoPreview && (
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-[10px] text-gray-400">Preview:</span>
                  <img src={photoPreview} alt="" className="w-8 h-8 rounded-lg object-cover border border-gray-200" onError={() => setPhotoPreview("")} />
                  <button onClick={() => { setPhotoPreview(""); setForm({ ...form, photoURL: "" }); }} className="text-[10px] text-red-400 hover:text-red-600">
                    Hapus foto
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Detail fields */}
        <div className="p-6 grid sm:grid-cols-2 gap-6">
          {/* Phone */}
          <div>
            <label className="text-[10px] text-gray-400 uppercase tracking-wider flex items-center gap-1.5 mb-2">
              <Phone className="w-3 h-3" /> {lang === "id" ? "Nomor Telepon" : "Phone Number"}
            </label>
            {editMode ? (
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+62 812 3456 7890"
                type="tel"
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-amber-400 transition"
              />
            ) : (
              <p className="text-sm text-gray-700 bg-gray-50 rounded-xl px-3 py-2.5">
                {form.phone || <span className="text-gray-300 italic">—</span>}
              </p>
            )}
          </div>

          {/* Email (readonly always) */}
          <div>
            <label className="text-[10px] text-gray-400 uppercase tracking-wider flex items-center gap-1.5 mb-2">
              <User className="w-3 h-3" /> Email
            </label>
            <p className="text-sm text-gray-500 bg-gray-50 rounded-xl px-3 py-2.5 truncate">
              {userProfile?.email}
            </p>
          </div>

          {/* Description — full width */}
          <div className="sm:col-span-2">
            <label className="text-[10px] text-gray-400 uppercase tracking-wider flex items-center gap-1.5 mb-2">
              <Building2 className="w-3 h-3" /> {lang === "id" ? "Deskripsi Vendor" : "Vendor Description"}
            </label>
            {editMode ? (
              <textarea
                value={form.vendorDescription}
                onChange={(e) => setForm({ ...form, vendorDescription: e.target.value })}
                rows={4}
                placeholder={lang === "id" ? "Ceritakan tentang bisnis/layanan Anda..." : "Tell us about your business/services..."}
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-amber-400 transition resize-none"
              />
            ) : (
              <p className="text-sm text-gray-700 bg-gray-50 rounded-xl px-3 py-2.5 min-h-[80px] leading-relaxed whitespace-pre-wrap">
                {form.vendorDescription || <span className="text-gray-300 italic">{lang === "id" ? "Belum ada deskripsi" : "No description yet"}</span>}
              </p>
            )}
          </div>
        </div>

        {/* Info footer */}
        {!editMode && (
          <div className="px-6 pb-5">
            <p className="text-xs text-gray-400">
              {lang === "id"
                ? "Klik \"Edit Profil\" untuk mengubah informasi akun Anda."
                : "Click \"Edit Profile\" to update your account information."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}



// ═══════════ MAIN COMPONENT ═══════════
export function VendorDashboard() {
  const { userProfile, loading: authLoading } = useAuth();
  const { t, lang } = useLanguage();
  const navigate = useNavigate();

  const [activeTab, setActiveTab]         = useState<string>("overview");
  const [tours, setTours]                 = useState<TourPackage[]>([]);
  const [pricingTour, setPricingTour]     = useState<TourPackage|null>(null);
  const [orders, setOrders]               = useState<VendorOrder[]>([]);
  const [reviews, setReviews]             = useState<VendorReview[]>([]);
  const [loading, setLoading]             = useState(true);
  const [selectedTour, setSelectedTour]   = useState<TourPackage | null>(null);
  const [submitting, setSubmitting]       = useState(false);
  const [formData, setFormData]           = useState({ ...DEFAULT_FORM });
  const [generatingDemo, setGeneratingDemo] = useState(false);
  const [proofLightbox, setProofLightbox] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<VendorOrder | null>(null);
  const [selectedLogisticsOrder, setSelectedLogisticsOrder] = useState<VendorOrder | null>(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [confirmModal, setConfirmModal]         = useState<null | {
    title: string; message: string; confirmLabel: string;
    confirmColor?: string; withRemark?: boolean;
    remarkLabel?: string; remarkPlaceholder?: string;
    onConfirm: (remark?: string) => void;
  }>(null);

  const openConfirm  = (cfg: any) => setConfirmModal(cfg);
  const closeConfirm = () => setConfirmModal(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Listen for toggle-vendor-sidebar event from Navbar hamburger
  useEffect(() => {
    function handleToggleSidebar() {
      setMobileSidebarOpen((prev) => !prev);
    }
    function handleTabChange(e: Event) {
      const detail = (e as CustomEvent).detail;
      if (detail) setActiveTab(detail);
    }
    window.addEventListener("toggle-vendor-sidebar", handleToggleSidebar);
    window.addEventListener("vendor-tab-change", handleTabChange);
    return () => {
      window.removeEventListener("toggle-vendor-sidebar", handleToggleSidebar);
      window.removeEventListener("vendor-tab-change", handleTabChange);
    };
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!userProfile || userProfile.role !== "vendor") { navigate("/login"); return; }
    if (userProfile.vendorApproved === false) { setLoading(false); return; }
    fetchData();
  }, [userProfile, authLoading]);

  /* ── Monitoring Keberangkatan (H-4 & Running Today) ── */
  const monitoringData = useMemo(() => {
    const running: any[] = [];
    const soon: any[] = [];

    orders.forEach(order => {
      // paymentStatus confirmed is key for operations
      if (order.paymentStatus !== "confirmed") return;
      
      order.items.forEach((item: any) => {
        const days = getDaysRemaining(item.date);
        const tourInfo = {
          tourTitle: item.tourTitle,
          date: item.date,
          daysRemaining: days,
          participants: item.participants,
          userName: order.userName,
          orderId: order.id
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

  async function fetchData() {
    setLoading(true);
    try {
      const uid = userProfile!.uid;

      // Tours
      let toursData: TourPackage[] = [];
      try {
        const tSnap = await getDocs(query(collection(db, "tours"), where("vendorId", "==", uid)));
        toursData = tSnap.docs.map((d) => ({ id: d.id, ...d.data() } as TourPackage));
      } catch {
        const local: TourPackage[] = JSON.parse(localStorage.getItem("iluxe_tours") || "[]");
        toursData = local.filter((t) => t.vendorId === uid);
      }
      setTours(toursData);

      // Orders (from all orders that contain this vendor's tours)
      let ordersData: VendorOrder[] = [];
      try {
        const oSnap = await getDocs(query(collection(db, "orders"), orderBy("createdAt", "desc")));
        const fireOrders = oSnap.docs.map((d) => ({ id: d.id, ...d.data() } as VendorOrder));
        
        const local: VendorOrder[] = JSON.parse(localStorage.getItem("iluxe_orders") || "[]");
        const merged = [...fireOrders];
        local.forEach(lo => {
          if (!merged.find(fo => fo.id === lo.id)) merged.push(lo);
        });

        ordersData = merged.filter((o) => o.items?.some((item: any) => toursData.some((t) => t.id === item.tourId)));
      } catch (e) {
        console.warn("Firestore orders fetch failed:", e);
        const local: VendorOrder[] = JSON.parse(localStorage.getItem("iluxe_orders") || "[]");
        ordersData = local.filter((o) => o.items?.some((item: any) => toursData.some((t) => t.id === item.tourId)));
      }
      setOrders(ordersData);

      // Reviews
      let reviewsData: VendorReview[] = [];
      try {
        const rSnap = await getDocs(query(collection(db, "reviews"), where("vendorId", "==", uid)));
        reviewsData = rSnap.docs.map((d) => ({ id: d.id, ...d.data() } as VendorReview));
      } catch {
        const local: VendorReview[] = JSON.parse(localStorage.getItem("iluxe_reviews") || "[]");
        reviewsData = local.filter((r: any) => toursData.some((t) => t.id === r.tourId));
      }
      setReviews(reviewsData);
    } catch (e) {
      console.error("fetchData error:", e);
    }
    setLoading(false);
  }

  async function handleSubmitTour(e: React.FormEvent) {
    e.preventDefault();
    if (!formData.title || !formData.location || !formData.price) {
      toast.error("Harap isi field yang wajib diisi");
      return;
    }
    setSubmitting(true);
    try {
      const tourData = {
        ...formData,
        vendorId: userProfile?.uid,
        vendorName: userProfile?.vendorName || userProfile?.displayName,
        approved: false,
        approvalStatus: "pending",
        adminRemark: "",
        packageType: "external",
        rating: 0,
        reviewCount: 0,
        price: parseInt(formData.price.replace(/\D/g, "")) || 0,
        maxParticipants: parseInt(formData.maxParticipants) || 10,
        images: formData.images.filter(Boolean),
        highlights: formData.highlights.filter(Boolean),
        includes: formData.includes.filter(Boolean),
        itinerary: formData.itinerary.filter(Boolean),
        pickupPoints: formData.pickupPoints.filter(Boolean),
        createdAt: new Date().toISOString(),
      };

      try {
        await addDoc(collection(db, "tours"), tourData);
      } catch {
        const localTours = JSON.parse(localStorage.getItem("iluxe_tours") || "[]");
        localTours.push({ ...tourData, id: `tour_${Date.now()}` });
        localStorage.setItem("iluxe_tours", JSON.stringify(localTours));
      }

      toast.success("Paket berhasil disubmit! Menunggu persetujuan admin.");
      setFormData({ ...DEFAULT_FORM });
      setActiveTab("tours");
      fetchData();
    } catch (err) {
      toast.error("Gagal submit paket tour");
    }
    setSubmitting(false);
  }

  async function handleGenerateDemo() {
    if (!userProfile) return;
    setGeneratingDemo(true);
    try {
      await generateDummyData(userProfile.uid, userProfile.vendorName || userProfile.displayName);
      toast.success("Data demo berhasil dibuat!");
      fetchData();
    } catch {
      toast.error("Gagal membuat data demo");
    }
    setGeneratingDemo(false);
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (userProfile?.vendorApproved === false) return <VendorWaitingApproval />;

  const vendorName = userProfile?.vendorName || userProfile?.displayName || "Vendor";
  const approvedTours = tours.filter((t) => t.approved);
  const pendingTours  = tours.filter((t) => !t.approved);
  const totalRevenue  = orders.filter((o) => o.paymentStatus === "confirmed").reduce((s, o) => s + (o.totalPrice || 0), 0);
  const avgRating     = reviews.length > 0 ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;

  // Tabs
  const walletBalance = getWalletBalance(userProfile?.uid || "");

  const TABS = [
    { id: "overview", label: "Overview",     icon: LayoutDashboard },
    { id: "tours",    label: "Paket Tour",   icon: Package },
    { id: "orders",   label: "Pesanan",      icon: ShoppingBag },
    { id: "reviews",  label: "Ulasan",       icon: MessageSquare },
    { id: "laporan",  label: "Laporan",      icon: BarChart3 },
    { id: "promo",    label: "Promo",        icon: Percent },
    { id: "wallet",   label: "Wallet",       icon: Wallet, badge: walletBalance > 0 ? `Rp ${(walletBalance/1_000_000).toFixed(1)}jt` : undefined },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* ── Mobile sidebar overlay ── */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileSidebarOpen(false)} />
          <div className="relative w-64 bg-white h-full shadow-xl flex flex-col">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between">
              <div>
                <p className="text-[10px] text-gray-400 uppercase tracking-widest">Vendor Dashboard</p>
                <p className="text-sm text-gray-800 mt-0.5">{vendorName}</p>
              </div>
              <button onClick={() => setMobileSidebarOpen(false)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
              {TABS.map((tab) => (
                <button key={tab.id} onClick={() => { setActiveTab(tab.id); setMobileSidebarOpen(false); if (tab.id !== "tours") setSelectedTour(null); }}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm text-left transition ${activeTab === tab.id ? "bg-amber-50 text-amber-700 border border-amber-200" : "text-gray-600 hover:bg-gray-50"}`}>
                  <tab.icon className={`w-4 h-4 shrink-0 ${activeTab === tab.id ? "text-amber-600" : "text-gray-400"}`} />
                  <span className="flex-1">{tab.label}</span>
                  {(tab as any).badge && <span className="text-[10px] bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded-full shrink-0">{(tab as any).badge}</span>}
                  {activeTab === tab.id && !(tab as any).badge && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />}
                </button>
              ))}
            </nav>
            <div className="p-4 border-t border-gray-100">
              <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-700 text-xs px-3 py-2 rounded-xl">
                <CheckCircle className="w-3 h-3 shrink-0" /><span>Vendor Verified</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Desktop Sidebar (fixed) ── */}
      <aside className="hidden lg:flex fixed left-0 top-16 bottom-0 w-56 bg-white border-r border-gray-100 flex-col z-30">
        {/* Vendor info */}
        <div className="px-5 py-5 border-b border-gray-100">
          <p className="text-[10px] text-gray-400 uppercase tracking-widest mb-2">Vendor Dashboard</p>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#b8860b] to-amber-400 flex items-center justify-center text-white text-base shrink-0">
              {vendorName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-sm text-gray-800 truncate">{vendorName}</p>
              <p className="text-[10px] text-gray-400 truncate">{userProfile?.email}</p>
            </div>
          </div>
        </div>

        {/* Navigation items */}
        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => { setActiveTab(tab.id); if (tab.id !== "tours") setSelectedTour(null); }}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm text-left transition-all ${
                activeTab === tab.id
                  ? "bg-amber-50 text-amber-700 border border-amber-200"
                  : "text-gray-500 hover:bg-gray-50 hover:text-gray-800"
              }`}
            >
              <tab.icon className={`w-4 h-4 shrink-0 ${activeTab === tab.id ? "text-amber-600" : "text-gray-400"}`} />
              <span className="flex-1">{tab.label}</span>
              {(tab as any).badge && <span className="text-[10px] bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded-full shrink-0">{(tab as any).badge}</span>}
              {activeTab === tab.id && !(tab as any).badge && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />}
            </button>
          ))}
        </nav>

        {/* Verified badge */}
        <div className="p-4 border-t border-gray-100">
          <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-700 text-xs px-3 py-2 rounded-xl">
            <CheckCircle className="w-3 h-3 shrink-0" /><span>Vendor Verified</span>
          </div>
        </div>
      </aside>

      {/* ── Main content (offset by sidebar width on desktop) ── */}
      <div className="lg:ml-56">
        <div className="max-w-5xl mx-auto px-3 sm:px-4 lg:px-6 py-4 sm:py-6">
          {/* Mobile sub-header */}
          <div className="flex items-center justify-between mb-5 lg:hidden">
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wider">Vendor Dashboard</p>
              <h1 className="text-gray-900">{vendorName}</h1>
            </div>
            <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-200 text-amber-700 text-xs px-3 py-1.5 rounded-full">
              <CheckCircle className="w-3 h-3" /> Vendor Verified
            </div>
          </div>

          {/* Desktop page title */}
          <div className="hidden lg:flex items-center justify-between mb-6">
            <div>
              <h2 className="text-gray-800">{TABS.find((t) => t.id === activeTab)?.label ?? (activeTab === "new-tour" ? "Tambah Paket Tour" : "Overview")}</h2>
              <p className="text-xs text-gray-400 mt-0.5">
                {activeTab === "overview" && `${tours.length} paket · ${orders.length} pesanan`}
                {activeTab === "tours" && `${tours.length} paket total · ${approvedTours.length} aktif · ${pendingTours.length} pending`}
                {activeTab === "orders" && `${orders.length} pesanan masuk`}
                {activeTab === "reviews" && `${reviews.length} ulasan · Rating rata-rata ${avgRating.toFixed(1)}`}
                {activeTab === "laporan" && "Laporan keuangan & transaksi"}
                {activeTab === "promo" && "Kelola promo & diskon"}
                {activeTab === "wallet" && `Saldo Rp ${walletBalance.toLocaleString("id-ID")} · Earning & penarikan dana`}
                {activeTab === "profile" && "Informasi akun vendor"}
                {activeTab === "new-tour" && "Submit paket baru untuk review admin"}
              </p>
            </div>
          </div>

        {activeTab === "overview" && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            <TravelSlideshow />

            {/* Main Stats KPIs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: "Paket Aktif",   value: approvedTours.length, icon: Package,     color: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" },
                { label: "Paket Pending", value: pendingTours.length,  icon: AlertCircle, color: "bg-amber-500/10 text-amber-500 border-amber-500/20" },
                { label: "Total Pesanan", value: orders.length,        icon: ShoppingBag, color: "bg-blue-500/10 text-blue-500 border-blue-500/20" },
                { label: "Rating",        value: avgRating.toFixed(1), icon: Star,        color: "bg-purple-500/10 text-purple-500 border-purple-500/20" },
              ].map((s) => (
                <div key={s.label} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 group transition-all hover:shadow-md">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 border ${s.color}`}>
                    <s.icon className="w-5 h-5" />
                  </div>
                  <p className="text-[11px] font-medium text-gray-400 uppercase tracking-wider">{s.label}</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">{s.value}</p>
                </div>
              ))}
            </div>

            {/* Monitoring Section (Replacing Charts) */}
            <div className="grid lg:grid-cols-2 gap-6">
              
              {/* Akan Berangkat Section */}
              <section className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex flex-col h-[420px]">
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
                      </div>
                    ))
                  )}
                </div>
              </section>

{/* Sedang Berjalan Section */}
              <section className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex flex-col h-[420px]">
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
                            <span className="text-[9px] text-emerald-600 font-bold uppercase">On Progress</span>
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
                          <div className="flex flex-col items-end">
                             <span className="text-[10px] font-bold text-emerald-700">Departing Now</span>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>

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
                            <Clock className="w-5 h-5 text-gray-400 shrink-0" />
                            <div>
                              <p className="text-xs text-gray-400 mb-0.5">Status Layan</p>
                              <p className="text-sm font-bold text-emerald-600 uppercase">Siap Dilayani</p>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Participant List (The Core) */}
                      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                        <div className="px-6 py-4 border-b border-gray-50 bg-gray-50/50 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Users className="w-4 h-4 text-[#b8860b]" />
                            <h3 className="text-sm font-bold text-gray-800">Daftar Peserta ({selectedLogisticsOrder.items[0]?.participants} Orang)</h3>
                          </div>
                        </div>
                        <div className="p-6">
                          <div className="grid sm:grid-cols-2 gap-3">
                            {selectedLogisticsOrder.items[0]?.participantsList?.map((name: string, i: number) => (
                              <div key={i} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-100">
                                <div className="w-8 h-8 rounded-full bg-white border border-[#b8860b]/30 flex items-center justify-center text-[10px] font-bold text-[#b8860b]">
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
                              <p className="text-[10px] text-gray-500">{selectedLogisticsOrder.userEmail}</p>
                            </div>
                          </div>
                          <div className="pt-4 border-t border-gray-50">
                            <div className="flex items-center gap-2 text-xs text-gray-600 mb-2">
                              <Phone className="w-3.5 h-3.5" />
                              <span>{selectedLogisticsOrder.userPhone}</span>
                            </div>
                            <p className="text-xs text-gray-400 mb-1">Catatan Pesanan:</p>
                            <p className="text-sm text-gray-600 italic">"{selectedLogisticsOrder.notes || 'Tidak ada catatan'}"</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

            </div>

            {/* Bottom Row: Balance & Recent Orders */}
            <div className="grid lg:grid-cols-2 gap-6">
              {/* Wallet Card */}
              <div className="bg-gradient-to-br from-[#1a1c23] to-[#2d313d] rounded-2xl p-6 text-white shadow-lg relative overflow-hidden group cursor-pointer"
                onClick={() => setActiveTab("wallet")}>
                <div className="absolute top-0 right-0 w-32 h-32 bg-[#b8860b] opacity-10 blur-3xl -mr-10 -mt-10 group-hover:opacity-20 transition-opacity" />
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center border border-white/10">
                        <Wallet className="w-5 h-5 text-amber-400" />
                      </div>
                      <h3 className="text-sm font-medium text-white/80">Saldo Wallet</h3>
                    </div>
                    <ChevronRight className="w-5 h-5 text-white/30 group-hover:text-white transition-colors" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-3xl font-bold tracking-tight">Rp {walletBalance.toLocaleString("id-ID")}</p>
                    <p className="text-xs text-white/40">{lang === "id" ? "Siap tarik ke rekening bank" : "Ready for withdrawal"}</p>
                  </div>
                  <div className="mt-8 flex items-center gap-4">
                    <button className="flex-1 bg-[#b8860b] hover:bg-[#9a7009] text-white text-xs font-bold py-2.5 rounded-xl transition shadow-lg shadow-amber-900/20">
                      Tarik Dana
                    </button>
                    <button className="flex-1 bg-white/10 hover:bg-white/20 text-white text-xs font-bold py-2.5 rounded-xl transition">
                      Riwayat
                    </button>
                  </div>
                </div>
              </div>

              {/* Recent Orders */}
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex flex-col max-h-[280px]">
                <div className="flex items-center justify-between mb-4 shrink-0">
                  <h3 className="text-sm font-semibold text-gray-800">Pesanan Terbaru</h3>
                  <button onClick={() => setActiveTab("orders")} className="text-xs text-[#b8860b] hover:underline font-medium">Lihat Semua</button>
                </div>
                <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                  {orders.length === 0 ? (
                    <p className="text-xs text-gray-400 text-center py-8">Belum ada pesanan</p>
                  ) : (
                    orders.slice(0, 5).map((order) => (
                      <div key={order.id} className="flex items-center justify-between p-3 rounded-xl border border-gray-50 bg-gray-50/30 hover:bg-gray-50 transition-colors">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-gray-800 truncate">{order.userName}</p>
                          <p className="text-[10px] text-gray-400 flex items-center gap-1 mt-0.5"><Clock className="w-3 h-3" /> {new Date(order.createdAt).toLocaleDateString("id-ID")}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs font-bold text-gray-900">Rp {(order.totalPrice || 0).toLocaleString("id-ID")}</p>
                          <StatusBadge status={order.paymentStatus} />
                        </div>
                      </div>
                    )))}
                </div>
              </div>
            </div>

          </motion.div>
        )}

        {/* ══ TOURS ══ */}
        {activeTab === "tours" && (
          <div>
            {selectedTour ? (
              <TourDetailView 
                tour={selectedTour} 
                onBack={() => setSelectedTour(null)} 
                openConfirm={openConfirm}
                closeConfirm={closeConfirm}
              />
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-gray-800">Paket Tour Saya</h2>
                    <p className="text-xs text-gray-400 mt-0.5">{tours.length} paket total · {approvedTours.length} aktif · {pendingTours.length} pending</p>
                  </div>
                  <button onClick={() => setActiveTab("new-tour")} className="bg-amber-500 hover:bg-amber-600 text-white text-sm px-4 py-2 rounded-xl flex items-center gap-2 transition">
                    <PlusCircle className="w-4 h-4" /> Tambah Paket
                  </button>
                </div>

                {tours.length === 0 ? (
                  <div className="bg-white rounded-2xl p-10 text-center shadow-sm border border-gray-100 space-y-3">
                    <Package className="w-10 h-10 text-gray-200 mx-auto" />
                    <p className="text-gray-400 text-sm">Belum ada paket tour</p>
                    {orders.length === 0 && (
                      <button
                        onClick={handleGenerateDemo}
                        disabled={generatingDemo}
                        className="bg-amber-500 hover:bg-amber-600 text-white text-sm px-5 py-2 rounded-xl flex items-center gap-2 mx-auto transition disabled:opacity-50"
                      >
                        {generatingDemo ? (
                          <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Membuat...</>
                        ) : (
                          <>{lang === "id" ? "Generate Data Demo" : "Generate Demo Data"}</>
                        )}
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                    {/* Mobile cards */}
                    <div className="sm:hidden space-y-2">
                      {tours.map((tour) => (
                        <div key={tour.id} onClick={() => setSelectedTour(tour)} className="bg-white border border-gray-200 rounded-xl p-4 flex items-center gap-3 cursor-pointer hover:border-amber-200 hover:shadow-sm transition-all">
                          {tour.images?.[0] ? (
                            <img src={tour.images[0]} alt="" className="w-14 h-14 object-cover rounded-lg border border-gray-100 shrink-0" />
                          ) : (
                            <div className="w-14 h-14 bg-gray-100 rounded-lg flex items-center justify-center shrink-0"><Package className="w-5 h-5 text-gray-300" /></div>
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-gray-900 truncate">{tour.title}</p>
                            <p className="text-xs text-gray-400 mt-0.5 truncate">{tour.location} · {tour.duration}</p>
                            <div className="flex items-center gap-2 mt-1.5">
                              <StatusBadge status={tour.approved ? "approved" : (tour as any).approvalStatus === "rejected" ? "rejected" : "pending"} />
                              <span className="text-xs text-gray-700">{tour.price?.toLocaleString("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 })}</span>
                            </div>
                            {!tour.approved && tour.adminRemark && (
                              <p className="text-[10px] text-red-500 mt-0.5 truncate">💬 {tour.adminRemark}</p>
                            )}
                          </div>
                          {tour.approved && (
                            <button
                              onClick={(e) => { e.stopPropagation(); setPricingTour(tour); }}
                              className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center text-amber-600 hover:bg-amber-100 transition shrink-0"
                              title="Set Harga Spesial"
                            >
                              <Calendar className="w-4 h-4" />
                            </button>
                          )}
                          <ChevronRight className="w-4 h-4 text-gray-300 shrink-0" />
                        </div>
                      ))}
                    </div>

                    {/* Desktop table */}
                    <div className="hidden sm:block bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead><tr className="bg-gray-50 text-left text-xs text-gray-400 uppercase tracking-wider">
                            <th className="px-5 py-3">Paket Tour</th>
                            <th className="px-5 py-3 hidden md:table-cell">Lokasi</th>
                            <th className="px-5 py-3 hidden lg:table-cell">Kategori</th>
                            <th className="px-5 py-3">Harga</th>
                            <th className="px-5 py-3">Status</th>
                            <th className="px-5 py-3 text-center">Aksi</th>
                          </tr></thead>
                          <tbody className="divide-y divide-gray-50">
                            {tours.map((tour) => (
                              <tr key={tour.id} onClick={() => setSelectedTour(tour)} className="hover:bg-amber-50/40 transition-colors cursor-pointer">
                                <td className="px-5 py-3.5">
                                  <div className="flex items-center gap-3">
                                    {tour.images?.[0] ? (
                                      <img src={tour.images[0]} alt="" className="w-9 h-9 object-cover rounded-md border border-gray-100 shrink-0" />
                                    ) : (
                                      <div className="w-9 h-9 bg-gray-100 rounded-md flex items-center justify-center shrink-0"><Package className="w-4 h-4 text-gray-300" /></div>
                                    )}
                                    <div className="min-w-0">
                                      <p className="text-sm text-gray-900 truncate max-w-[200px]">{tour.title}</p>
                                      <p className="text-xs text-gray-400 mt-0.5">{tour.duration}</p>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-5 py-3.5 text-xs text-gray-500 hidden md:table-cell">{tour.location}</td>
                                <td className="px-5 py-3.5 hidden lg:table-cell">
                                  <span className="text-[11px] text-gray-500 bg-gray-100 px-2 py-0.5 rounded">{tour.category}</span>
                                </td>
                                <td className="px-5 py-3.5 text-sm text-gray-900 whitespace-nowrap">
                                  {tour.price?.toLocaleString("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 })}
                                </td>
                                <td className="px-5 py-3.5">
                                  <StatusBadge status={tour.approved ? "approved" : (tour as any).approvalStatus === "rejected" ? "rejected" : "pending"} />
                                  {!tour.approved && tour.adminRemark && (
                                    <p className="text-[10px] text-red-500 mt-0.5 max-w-[140px] truncate">💬 {tour.adminRemark}</p>
                                  )}
                                </td>
                                <td className="px-5 py-3.5 text-center">
                                  {tour.approved && (
                                    <button
                                      onClick={(e) => { e.stopPropagation(); setPricingTour(tour); }}
                                      className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 flex items-center justify-center mx-auto transition"
                                      title="Atur Harga Spesial"
                                    >
                                      <Calendar className="w-4 h-4" />
                                    </button>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* ══ NEW TOUR ══ */}
        {activeTab === "new-tour" && (
          <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-gray-100">
            <div className="mb-5">
              <h2 className="text-gray-800">Tambah Paket Tour Baru</h2>
              <p className="text-xs text-gray-400 mt-0.5">Paket akan direview admin sebelum dipublikasikan</p>
            </div>
            <form onSubmit={handleSubmitTour} className="space-y-5">
              {/* Basic info */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Judul Paket *</label>
                  <input value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} placeholder="Contoh: Open Trip Raja Ampat 4D3N" className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-amber-400 transition" required />
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Lokasi *</label>
                  <input value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} placeholder="Contoh: Raja Ampat, Papua Barat" className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-amber-400 transition" required />
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Kategori *</label>
                  <select value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-amber-400 transition bg-white">
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Harga per Orang (Rp) *</label>
                  <input value={formData.price} onChange={(e) => setFormData({ ...formData, price: e.target.value })} placeholder="Contoh: 3500000" className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-amber-400 transition" type="number" required />
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Durasi</label>
                  <input value={formData.duration} onChange={(e) => setFormData({ ...formData, duration: e.target.value })} placeholder="Contoh: 4 Hari 3 Malam" className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-amber-400 transition" />
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Maks. Peserta</label>
                  <input value={formData.maxParticipants} onChange={(e) => setFormData({ ...formData, maxParticipants: e.target.value })} placeholder="Contoh: 15" className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-amber-400 transition" type="number" />
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Tanggal Mulai</label>
                  <input value={formData.tourStartDate} min={new Date().toISOString().split("T")[0]} onChange={(e) => setFormData({ ...formData, tourStartDate: e.target.value })} type="date" className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-amber-400 transition" />
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Tanggal Selesai</label>
                  <input value={formData.tourEndDate} min={formData.tourStartDate || new Date().toISOString().split("T")[0]} onChange={(e) => setFormData({ ...formData, tourEndDate: e.target.value })} type="date" className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-amber-400 transition" />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Deskripsi</label>
                <textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} rows={4} placeholder="Ceritakan tentang paket tour ini..." className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-amber-400 transition resize-none" />
              </div>

              {/* Images */}
              <div>
                <label className="text-xs text-gray-500 mb-2 block">URL Foto (maks. 5)</label>
                <div className="space-y-2">
                  {formData.images.map((img, i) => (
                    <div key={i} className="flex gap-2">
                      <input value={img} onChange={(e) => { const imgs = [...formData.images]; imgs[i] = e.target.value; setFormData({ ...formData, images: imgs }); }} placeholder={`URL foto ${i + 1}`} className="flex-1 border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-amber-400 transition" />
                      {img && <img src={img} alt="" className="w-10 h-10 object-cover rounded-lg border border-gray-200 shrink-0" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />}
                    </div>
                  ))}
                  {formData.images.length < 5 && (
                    <button type="button" onClick={() => setFormData({ ...formData, images: [...formData.images, ""] })} className="text-xs text-amber-600 hover:text-amber-700">+ Tambah foto</button>
                  )}
                </div>
              </div>

              {/* Highlights */}
              <div>
                <label className="text-xs text-gray-500 mb-2 block">Highlights</label>
                <div className="space-y-2">
                  {formData.highlights.map((h, i) => (
                    <input key={i} value={h} onChange={(e) => { const arr = [...formData.highlights]; arr[i] = e.target.value; setFormData({ ...formData, highlights: arr }); }} placeholder={`Highlight ${i + 1}`} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-amber-400 transition" />
                  ))}
                  {formData.highlights.length < 8 && (
                    <button type="button" onClick={() => setFormData({ ...formData, highlights: [...formData.highlights, ""] })} className="text-xs text-amber-600">+ Tambah highlight</button>
                  )}
                </div>
              </div>

              {/* Includes */}
              <div>
                <label className="text-xs text-gray-500 mb-2 block">Sudah Termasuk</label>
                <div className="grid sm:grid-cols-2 gap-2">
                  {formData.includes.map((inc, i) => (
                    <input key={i} value={inc} onChange={(e) => { const arr = [...formData.includes]; arr[i] = e.target.value; setFormData({ ...formData, includes: arr }); }} placeholder={`Item ${i + 1}`} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-amber-400 transition" />
                  ))}
                </div>
                {formData.includes.length < 10 && (
                  <button type="button" onClick={() => setFormData({ ...formData, includes: [...formData.includes, ""] })} className="text-xs text-amber-600 mt-2">+ Tambah item</button>
                )}
              </div>

              {/* Itinerary */}
              <div>
                <label className="text-xs text-gray-500 mb-2 block">Itinerary (per hari)</label>
                <div className="space-y-2">
                  {formData.itinerary.map((step, i) => (
                    <div key={i} className="flex gap-2 items-start">
                      <div className="w-7 h-7 rounded-full bg-amber-100 flex items-center justify-center text-[11px] text-amber-700 shrink-0 mt-0.5">{i + 1}</div>
                      <input value={step} onChange={(e) => { const arr = [...formData.itinerary]; arr[i] = e.target.value; setFormData({ ...formData, itinerary: arr }); }} placeholder={`Hari ${i + 1}: kegiatan...`} className="flex-1 border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-amber-400 transition" />
                    </div>
                  ))}
                  {formData.itinerary.length < 10 && (
                    <button type="button" onClick={() => setFormData({ ...formData, itinerary: [...formData.itinerary, ""] })} className="text-xs text-amber-600">+ Tambah hari</button>
                  )}
                </div>
              </div>

              {/* Pickup Points */}
              <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4">
                <div className="flex items-center gap-2 mb-3">
                  <MapPin className="w-4 h-4 text-blue-500" />
                  <label className="text-sm text-blue-800">Titik Penjemputan *</label>
                </div>
                <p className="text-xs text-blue-600 mb-3 leading-relaxed">
                  Daftarkan semua titik jemput yang tersedia untuk paket ini. Traveler akan memilih satu titik saat memesan.
                  Contoh: <span className="font-mono bg-blue-100 px-1 rounded">Bandara Ngurah Rai - Pintu Kedatangan</span>
                </p>
                <div className="space-y-2">
                  {formData.pickupPoints.map((pt, i) => (
                    <div key={i} className="flex gap-2 items-center">
                      <div className="w-6 h-6 rounded-full bg-blue-200 flex items-center justify-center text-[10px] text-blue-700 shrink-0">{i + 1}</div>
                      <input
                        value={pt}
                        onChange={(e) => { const arr = [...formData.pickupPoints]; arr[i] = e.target.value; setFormData({ ...formData, pickupPoints: arr }); }}
                        placeholder={`Titik jemput ${i + 1} — nama lokasi spesifik`}
                        className="flex-1 border border-blue-200 bg-white rounded-xl px-4 py-2.5 text-sm outline-none focus:border-blue-400 transition"
                      />
                      {formData.pickupPoints.length > 1 && (
                        <button type="button" onClick={() => { const arr = formData.pickupPoints.filter((_, idx) => idx !== i); setFormData({ ...formData, pickupPoints: arr }); }} className="w-6 h-6 rounded-full bg-red-100 flex items-center justify-center hover:bg-red-200 transition shrink-0">
                          <X className="w-3 h-3 text-red-500" />
                        </button>
                      )}
                    </div>
                  ))}
                  {formData.pickupPoints.length < 10 && (
                    <button type="button" onClick={() => setFormData({ ...formData, pickupPoints: [...formData.pickupPoints, ""] })} className="text-xs text-blue-600 hover:text-blue-700 flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> + Tambah titik jemput
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 pt-4">
                <button type="button" onClick={() => { setFormData({ ...DEFAULT_FORM }); setActiveTab("tours"); }} className="w-full sm:w-auto sm:min-w-[100px] px-6 py-3 border border-gray-200 text-gray-600 rounded-xl text-sm hover:bg-gray-50 transition">Batal</button>
                <button type="submit" disabled={submitting} className="w-full sm:flex-1 bg-amber-500 hover:bg-amber-600 text-white py-3 px-5 rounded-xl text-sm flex items-center justify-center gap-2 transition disabled:opacity-50">
                  {submitting ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Menyimpan...</> : <><Save className="w-4 h-4" /> Submit untuk Review</>}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ══ ORDERS ══ */}
        {activeTab === "orders" && (
          <div className="space-y-4">
            {selectedOrder ? (
              /* ── Order Detail View ── */
              <div className="space-y-4">
                <button
                  onClick={() => setSelectedOrder(null)}
                  className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-amber-700 transition"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Kembali ke Pesanan
                </button>

                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                  {/* Header */}
                  <div className="px-5 py-4 border-b border-gray-100 bg-gray-50/50 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] text-gray-400 uppercase tracking-widest mb-0.5">Detail Pesanan</p>
                      <p className="text-sm text-gray-700 font-mono">#{selectedOrder.id.slice(0, 14)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[#b8860b]">Rp {(selectedOrder.totalPrice || 0).toLocaleString("id-ID")}</p>
                      <StatusBadge status={selectedOrder.paymentStatus} />
                    </div>
                  </div>

                  <div className="p-5 space-y-5">
                    {/* Customer info */}
                    <div>
                      <p className="text-[11px] text-gray-400 uppercase tracking-wider mb-2">Info Pelanggan</p>
                      <div className="bg-gray-50 rounded-xl px-4 py-3 space-y-1.5">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
                            <User className="w-3.5 h-3.5 text-amber-600" />
                          </div>
                          <p className="text-sm text-gray-800">{selectedOrder.userName}</p>
                        </div>
                        {selectedOrder.userEmail && (
                          <p className="text-xs text-gray-500 pl-9">{selectedOrder.userEmail}</p>
                        )}
                        {selectedOrder.userPhone && (
                          <div className="flex items-center gap-2 pl-9">
                            <p className="text-xs text-gray-500">{selectedOrder.userPhone}</p>
                            <a
                              href={`https://wa.me/${selectedOrder.userPhone.replace(/\D/g, "")}?text=Halo%20${encodeURIComponent(selectedOrder.userName)}%2C%20kami%20dari%20vendor%20mengenai%20pesanan%20Anda.`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] bg-green-50 text-green-600 border border-green-200 px-2 py-0.5 rounded-full hover:bg-green-100 transition"
                            >
                              <Phone className="w-2.5 h-2.5" /> WhatsApp
                            </a>
                          </div>
                        )}
                        <p className="text-[11px] text-gray-400 pl-9">
                          {new Date(selectedOrder.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}
                        </p>
                      </div>
                    </div>

                    {/* Items */}
                    <div>
                      <p className="text-[11px] text-gray-400 uppercase tracking-wider mb-2">Paket Dipesan</p>
                      <div className="space-y-2">
                        {selectedOrder.items?.map((item: any, i: number) => (
                          <div key={i} className="bg-amber-50 border border-amber-100 rounded-xl px-4 py-3">
                            <p className="text-sm text-gray-800">{item.tourTitle}</p>
                            <div className="flex items-center justify-between mt-1">
                              <p className="text-xs text-gray-400">{item.date} · {item.participants} peserta</p>
                              <p className="text-xs text-amber-700">Rp {(item.subtotal || (item.price || 0) * (item.participants || 1)).toLocaleString("id-ID")}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Payment Proof */}
                    <div>
                      <p className="text-[11px] text-gray-400 uppercase tracking-wider mb-2">Bukti Pembayaran</p>
                      {selectedOrder.paymentProof ? (
                        <div className="space-y-2">
                          <div
                            className="relative group cursor-zoom-in"
                            onClick={() => setProofLightbox(selectedOrder.paymentProof!)}
                          >
                            <img
                              src={selectedOrder.paymentProof}
                              alt="Bukti Transfer"
                              className="w-full max-h-72 object-cover rounded-xl border border-gray-100 group-hover:opacity-90 transition"
                            />
                            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition bg-black/20 rounded-xl">
                              <span className="bg-white/90 text-gray-800 text-xs px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow">
                                <Search className="w-3.5 h-3.5" /> Perbesar
                              </span>
                            </div>
                          </div>
                          <p className="text-[11px] text-gray-400">Klik gambar untuk memperbesar</p>
                        </div>
                      ) : (
                        <div className="border border-dashed border-gray-200 rounded-xl px-4 py-5 flex items-center gap-3 bg-gray-50/50">
                          <div className="w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center shrink-0">
                            <Building2 className="w-5 h-5 text-gray-300" />
                          </div>
                          <div>
                            <p className="text-sm text-gray-500">Belum ada bukti transfer</p>
                            <p className="text-xs text-gray-400 mt-0.5">Pelanggan belum mengunggah bukti pembayaran</p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Notes */}
                    {selectedOrder.notes && (
                      <div>
                        <p className="text-[11px] text-gray-400 uppercase tracking-wider mb-2">Catatan dari Pelanggan</p>
                        <p className="text-sm text-gray-600 bg-gray-50 rounded-xl px-4 py-3 italic">"{selectedOrder.notes}"</p>
                      </div>
                    )}

                    {/* Status */}
                    <div className="grid grid-cols-2 gap-3 bg-gray-50 rounded-xl px-4 py-3 text-xs">
                      <div>
                        <p className="text-gray-400 mb-1">Status Pembayaran</p>
                        <StatusBadge status={selectedOrder.paymentStatus} />
                      </div>
                      <div>
                        <p className="text-gray-400 mb-1">Status Order</p>
                        <StatusBadge status={selectedOrder.orderStatus} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* ── Order List ── */
              <>
                <h2 className="text-gray-800">Pesanan Masuk</h2>
                {orders.length === 0 ? (
                  <div className="bg-white rounded-2xl p-12 text-center shadow-sm border border-gray-100">
                    <ShoppingBag className="w-10 h-10 text-gray-200 mx-auto mb-3" />
                    <p className="text-gray-400 text-sm">Belum ada pesanan</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {orders.map((order) => (
                      <button
                        key={order.id}
                        onClick={() => setSelectedOrder(order)}
                        className="w-full text-left bg-white rounded-2xl shadow-sm border border-gray-100 hover:border-amber-200 hover:shadow-md transition-all overflow-hidden"
                      >
                        <div className="flex">
                          {/* Payment proof thumbnail strip */}
                          {order.paymentProof ? (
                            <div className="w-20 shrink-0 relative">
                              <img
                                src={order.paymentProof}
                                alt="Bukti TF"
                                className="w-full h-full object-cover min-h-[96px]"
                              />
                              <div className="absolute inset-0 bg-gradient-to-r from-transparent to-white/10" />
                            </div>
                          ) : (
                            <div className="w-20 shrink-0 bg-gray-50 flex items-center justify-center min-h-[96px] border-r border-gray-100">
                              <Building2 className="w-6 h-6 text-gray-200" />
                            </div>
                          )}

                          {/* Card content */}
                          <div className="flex-1 min-w-0 p-4">
                            <div className="flex justify-between items-start mb-1.5">
                              <div className="min-w-0">
                                <p className="text-sm text-gray-800 truncate">{order.userName}</p>
                                <p className="text-[11px] text-gray-400 truncate">{order.userEmail} · {order.userPhone}</p>
                                <p className="text-[11px] text-gray-400">
                                  {new Date(order.createdAt).toLocaleDateString("id-ID")}
                                </p>
                              </div>
                              <div className="text-right shrink-0 ml-2">
                                <p className="text-sm text-amber-600">Rp {(order.totalPrice || 0).toLocaleString("id-ID")}</p>
                                <StatusBadge status={order.paymentStatus} />
                              </div>
                            </div>
                            <div className="space-y-1">
                              {order.items?.slice(0, 1).map((item: any, i: number) => (
                                <div key={i} className="bg-gray-50 rounded-lg px-3 py-1.5 text-xs">
                                  <p className="text-gray-700 truncate">{item.tourTitle}</p>
                                  <p className="text-gray-400">{item.date} · {item.participants} peserta · Rp {item.subtotal?.toLocaleString("id-ID")}</p>
                                </div>
                              ))}
                              {(order.items?.length || 0) > 1 && (
                                <p className="text-[11px] text-gray-400 pl-1">+{order.items.length - 1} paket lainnya</p>
                              )}
                            </div>
                          </div>

                          {/* Chevron */}
                          <div className="flex items-center pr-3 shrink-0">
                            <ChevronRight className="w-4 h-4 text-gray-300" />
                          </div>
                        </div>

                        {/* Proof indicator */}
                        {order.paymentProof ? (
                          <div className="border-t border-gray-50 px-4 py-1.5 flex items-center gap-1.5 bg-emerald-50/60">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                            <p className="text-[11px] text-emerald-600">Bukti transfer tersedia — klik untuk lihat detail</p>
                          </div>
                        ) : (
                          <div className="border-t border-gray-50 px-4 py-1.5 flex items-center gap-1.5 bg-gray-50/60">
                            <span className="w-1.5 h-1.5 rounded-full bg-gray-300 shrink-0" />
                            <p className="text-[11px] text-gray-400">Belum ada bukti transfer</p>
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ══ REVIEWS ══ */}
        {activeTab === "reviews" && (
          <div className="space-y-4">
            <div>
              <h2 className="text-gray-800">Ulasan Pelanggan</h2>
              <p className="text-xs text-gray-400 mt-0.5">{reviews.length} ulasan · Rating rata-rata {avgRating.toFixed(1)}</p>
            </div>
            {reviews.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 text-center shadow-sm border border-gray-100">
                <Star className="w-10 h-10 text-gray-200 mx-auto mb-3" />
                <p className="text-gray-400 text-sm">Belum ada ulasan</p>
              </div>
            ) : (
              <div className="space-y-3">
                {reviews.map((review) => (
                  <div key={review.id} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
                    <div className="flex justify-between items-start mb-2">
                      <p className="text-sm text-gray-800">{review.userName}</p>
                      <div className="flex items-center gap-1">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} className={`w-3.5 h-3.5 ${i < review.rating ? "text-amber-400 fill-amber-400" : "text-gray-200"}`} />
                        ))}
                      </div>
                    </div>
                    <p className="text-sm text-gray-600 leading-relaxed">{review.comment}</p>
                    <p className="text-xs text-gray-400 mt-2">{new Date(review.createdAt).toLocaleDateString("id-ID")}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ══ LAPORAN ══ */}
        {activeTab === "laporan" && (() => {
          const confirmedOrders = orders.filter((o) => o.paymentStatus === "confirmed");
          const pendingOrders   = orders.filter((o) => o.paymentStatus === "pending");
          const proofOrders     = orders.filter((o) => o.paymentStatus === "proof_uploaded");
          const convRate        = orders.length > 0 ? Math.round((confirmedOrders.length / orders.length) * 100) : 0;

          async function handleExportPDF() {
            const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
            const pageW = doc.internal.pageSize.getWidth();

            doc.setFillColor(20, 20, 20);
            doc.rect(0, 0, pageW, 32, "F");

            try {
              const img = new Image();
              img.src = logoAsset;
              await new Promise<void>((res) => { img.onload = () => res(); img.onerror = () => res(); setTimeout(res, 1000); });
              doc.addImage(img, "PNG", 10, 6, 18, 18);
            } catch {}

            doc.setTextColor(184, 134, 11);
            doc.setFontSize(15);
            doc.setFont("helvetica", "bold");
            doc.text("INDONESIA LUXE", 31, 16);
            doc.setTextColor(180, 180, 180);
            doc.setFontSize(7);
            doc.setFont("helvetica", "normal");
            doc.text("Premium Travel Marketplace", 31, 22);

            doc.setTextColor(255, 255, 255);
            doc.setFontSize(8);
            doc.setFont("helvetica", "bold");
            doc.text("LAPORAN VENDOR", pageW - 12, 14, { align: "right" });
            doc.setFont("helvetica", "normal");
            doc.setFontSize(7);
            doc.setTextColor(180, 180, 180);
            doc.text(`Dicetak: ${new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}`, pageW - 12, 20, { align: "right" });

            doc.setTextColor(30, 30, 30);
            doc.setFontSize(13);
            doc.setFont("helvetica", "bold");
            doc.text(vendorName, 14, 44);
            doc.setFontSize(8);
            doc.setFont("helvetica", "normal");
            doc.setTextColor(120, 120, 120);
            doc.text("Laporan Keuangan & Transaksi · Indonesia Luxe Travel", 14, 50);

            doc.setDrawColor(184, 134, 11);
            doc.setLineWidth(0.4);
            doc.line(14, 54, pageW - 14, 54);

            const kpis = [
              { label: "Total Pendapatan", value: `Rp ${totalRevenue.toLocaleString("id-ID")}` },
              { label: "Total Transaksi",  value: String(orders.length) },
              { label: "Confirmed",        value: String(confirmedOrders.length) },
              { label: "Pending",          value: String(pendingOrders.length) },
              { label: "Conversion Rate",  value: `${convRate}%` },
            ];
            const boxW = (pageW - 28 - (kpis.length - 1) * 3) / kpis.length;
            kpis.forEach((k, i) => {
              const x = 14 + i * (boxW + 3);
              doc.setFillColor(249, 247, 242);
              doc.setDrawColor(220, 200, 160);
              doc.setLineWidth(0.3);
              doc.roundedRect(x, 58, boxW, 22, 2, 2, "FD");
              doc.setFontSize(6.5);
              doc.setFont("helvetica", "normal");
              doc.setTextColor(130, 110, 60);
              doc.text(k.label, x + boxW / 2, 65, { align: "center" });
              doc.setFontSize(i === 0 ? 7.5 : 10);
              doc.setFont("helvetica", "bold");
              doc.setTextColor(20, 20, 20);
              doc.text(k.value, x + boxW / 2, 74, { align: "center" });
            });

            doc.setFontSize(9);
            doc.setFont("helvetica", "bold");
            doc.setTextColor(20, 20, 20);
            doc.text("Detail Transaksi", 14, 90);

            autoTable(doc, {
              startY: 93,
              head: [["Tanggal", "Customer", "Tour", "Peserta", "Total", "Status"]],
              body: orders.map((o) => [
                new Date(o.createdAt).toLocaleDateString("id-ID"),
                o.userName || "-",
                o.items?.map((i: any) => i.tourTitle).join(", ") || "-",
                String(o.items?.reduce((s: number, i: any) => s + (i.participants || 0), 0) || 0),
                `Rp ${(o.totalPrice || 0).toLocaleString("id-ID")}`,
                o.paymentStatus || "-",
              ]),
              styles: { fontSize: 7.5, cellPadding: 3, textColor: [40, 40, 40] },
              headStyles: { fillColor: [20, 20, 20], textColor: [255, 255, 255], fontStyle: "bold", fontSize: 7 },
              alternateRowStyles: { fillColor: [252, 250, 245] },
              columnStyles: {
                0: { cellWidth: 22 },
                3: { cellWidth: 16, halign: "center" },
                4: { cellWidth: 32, halign: "right" },
                5: { cellWidth: 24, halign: "center" },
              },
              margin: { left: 14, right: 14 },
            });

            const finalY = (doc as any).lastAutoTable?.finalY ?? 200;
            doc.setDrawColor(220, 200, 160);
            doc.setLineWidth(0.3);
            doc.line(14, finalY + 8, pageW - 14, finalY + 8);
            doc.setFontSize(7);
            doc.setFont("helvetica", "normal");
            doc.setTextColor(150, 150, 150);
            doc.text("Indonesia Luxe Travel · partners@indonesialuxetravel.com", pageW / 2, finalY + 13, { align: "center" });
            doc.text("Dokumen ini digenerate secara otomatis dan sah tanpa tanda tangan basah.", pageW / 2, finalY + 18, { align: "center" });

            doc.save(`ILT_Laporan_${vendorName.replace(/\s+/g, "_")}_${new Date().toLocaleDateString("id-ID").replace(/\//g, "-")}.pdf`);
          }

          return (
            <div className="space-y-6">
              {/* Header row */}
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-gray-900">Laporan Keuangan</h2>
                  <p className="text-xs text-gray-400 mt-0.5">Ringkasan pendapatan & transaksi vendor Anda</p>
                </div>
                <button
                  onClick={handleExportPDF}
                  className="flex items-center gap-2 bg-gray-900 hover:bg-gray-800 text-white text-xs px-4 py-2.5 rounded-xl transition-colors"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  Export PDF
                </button>
              </div>

              {/* KPI stat cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="col-span-2 bg-white border border-gray-100 rounded-2xl p-5 shadow-sm flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center shrink-0">
                    <TrendingUp className="w-5 h-5 text-[#b8860b]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-gray-400 uppercase tracking-wider">Total Pendapatan</p>
                    <p className="text-gray-900 mt-0.5 truncate">Rp {totalRevenue.toLocaleString("id-ID")}</p>
                    <p className="text-[10px] text-gray-400 mt-0.5">Dari {confirmedOrders.length} transaksi confirmed</p>
                  </div>
                </div>
                <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
                  <div className="flex items-start justify-between">
                    <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center">
                      <ShoppingBag className="w-4 h-4 text-gray-500" />
                    </div>
                    <span className="text-[10px] text-gray-300 uppercase tracking-wider">Total</span>
                  </div>
                  <p className="text-2xl text-gray-900 mt-3">{orders.length}</p>
                  <p className="text-xs text-gray-400 mt-0.5">Transaksi</p>
                </div>
                <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
                  <div className="flex items-start justify-between">
                    <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center">
                      <CheckCircle className="w-4 h-4 text-emerald-500" />
                    </div>
                    <span className="text-[10px] text-gray-300 uppercase tracking-wider">Rate</span>
                  </div>
                  <p className="text-2xl text-gray-900 mt-3">{convRate}%</p>
                  <p className="text-xs text-gray-400 mt-0.5">Conversion</p>
                </div>
              </div>

              {/* Status breakdown */}
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: "Confirmed",     count: confirmedOrders.length, dot: "bg-emerald-400", text: "text-emerald-700", bg: "bg-emerald-50 border-emerald-100" },
                  { label: "Pending",       count: pendingOrders.length,   dot: "bg-amber-400",  text: "text-amber-700",  bg: "bg-amber-50 border-amber-100" },
                  { label: "Bukti Dikirim", count: proofOrders.length,     dot: "bg-blue-400",   text: "text-blue-700",   bg: "bg-blue-50 border-blue-100" },
                ].map((s) => (
                  <div key={s.label} className={`border rounded-xl px-4 py-3 ${s.bg} flex items-center gap-3`}>
                    <span className={`w-2 h-2 rounded-full shrink-0 ${s.dot}`} />
                    <div>
                      <p className={`text-xs ${s.text}`}>{s.label}</p>
                      <p className={`text-lg ${s.text}`}>{s.count}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Transaction table */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                  <p className="text-sm text-gray-700">Detail Transaksi</p>
                  <span className="text-xs text-gray-400">{orders.length} transaksi</span>
                </div>
                <ScrollableTable
                  title="Detail Transaksi"
                  scrollHint="Geser tabel untuk melihat semua kolom"
                  lang={lang}
                  isEmpty={orders.length === 0}
                  emptyIcon={<ShoppingBag className="w-10 h-10 text-gray-200" />}
                  emptyText="Belum ada transaksi"
                >
                  <table className="w-full text-sm min-w-[600px]">
                    <thead>
                      <tr className="bg-gray-50 text-left text-xs text-gray-400 uppercase tracking-wider">
                        <th className="px-5 py-3">Tanggal</th>
                        <th className="px-5 py-3">Customer</th>
                        <th className="px-5 py-3">Tour</th>
                        <th className="px-5 py-3">Peserta</th>
                        <th className="px-5 py-3">Total</th>
                        <th className="px-5 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {orders.map((o) => (
                        <tr key={o.id} className="hover:bg-gray-50/80 transition">
                          <td className="px-5 py-3.5 text-xs text-gray-500 whitespace-nowrap">{new Date(o.createdAt).toLocaleDateString("id-ID")}</td>
                          <td className="px-5 py-3.5 text-gray-800">{o.userName}</td>
                          <td className="px-5 py-3.5 text-xs text-gray-500 max-w-[180px] truncate">{o.items?.map((i: any) => i.tourTitle).join(", ") || "-"}</td>
                          <td className="px-5 py-3.5 text-xs text-gray-500">{o.items?.reduce((s: number, i: any) => s + (i.participants || 0), 0) || 0}</td>
                          <td className="px-5 py-3.5 text-[#b8860b] whitespace-nowrap">Rp {(o.totalPrice || 0).toLocaleString("id-ID")}</td>
                          <td className="px-5 py-3.5"><StatusBadge status={o.paymentStatus} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </ScrollableTable>
              </div>
            </div>
          );
        })()}


        {/* ══ PROMO ══ */}
        {activeTab === "promo" && (
          <div>
            <PromoManager />
          </div>
        )}

        {/* ══ WALLET ══ */}
        {activeTab === "wallet" && (
          <WalletManager />
        )}

        {/* ══ PROFILE ══ */}
        {activeTab === "profile" && (
          <VendorProfileEditor />
        )}
        </div>
      </div>

      {/* Payment proof lightbox */}
      {proofLightbox && <PaymentProofLightbox url={proofLightbox} onClose={() => setProofLightbox(null)} />}

      {/* Price Manager Modal overlay */}
      {pricingTour && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setPricingTour(null)} />
          <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
            <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between z-10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-gray-900 font-semibold leading-none">Kelola Harga Khusus</h2>
                  <p className="text-xs text-gray-400 mt-1.5">{pricingTour.title}</p>
                </div>
              </div>
              <button onClick={() => setPricingTour(null)} className="w-10 h-10 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-400 transition">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              <PriceManager 
                tours={[pricingTour]} 
                targetTour={pricingTour} 
                initialShowForm={true}
                hideHistory={true}
                openConfirm={openConfirm}
                closeConfirm={closeConfirm}
                onClose={() => setPricingTour(null)} 
                onSubmitSuccess={(tid) => {
                  setPricingTour(null);
                  const found = tours.find(t => t.id === tid);
                  if (found) setSelectedTour(found);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Confirm Modal */}
      <AnimatePresence>
        {confirmModal && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4"
              onClick={closeConfirm}>
              <motion.div initial={{ opacity: 0, scale: 0.95, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 10 }}
                className="bg-white rounded-2xl shadow-2xl p-6 max-w-md w-full" onClick={e => e.stopPropagation()}>
                <h3 className="text-gray-900 mb-2">{confirmModal.title}</h3>
                <p className="text-sm text-gray-500 mb-4 leading-relaxed">{confirmModal.message}</p>

                {confirmModal.withRemark && (
                  <div className="mb-4">
                    <label className="text-xs text-gray-400 block mb-1.5 uppercase tracking-wider font-semibold">{confirmModal.remarkLabel}</label>
                    <textarea
                      id="confirm-remark-vendor"
                      rows={3}
                      placeholder={confirmModal.remarkPlaceholder}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-200 transition resize-none"
                    />
                  </div>
                )}

                <div className="flex gap-3 justify-end pt-2">
                  <button onClick={closeConfirm}
                    className="px-4 py-2 text-sm text-gray-500 hover:text-gray-700 transition">
                    Batal
                  </button>
                  <button
                    onClick={() => {
                      const remark = confirmModal.withRemark
                        ? (document.getElementById("confirm-remark-vendor") as HTMLTextAreaElement)?.value
                        : undefined;
                      confirmModal.onConfirm(remark);
                    }}
                    className={`px-6 py-2 text-sm text-white rounded-xl transition shadow-md ${confirmModal.confirmColor || "bg-amber-500 hover:bg-amber-600 shadow-amber-200"}`}>
                    {confirmModal.confirmLabel}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
      {/* Order Detail Slide-over */}
      <AnimatePresence>
        {selectedOrder && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/40 z-[80] backdrop-blur-[2px]" onClick={() => setSelectedOrder(null)} />
            <motion.div initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="fixed right-0 top-0 h-full w-full sm:w-[420px] bg-white z-[90] flex flex-col shadow-2xl">
              <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 shrink-0">
                <h3 className="text-gray-800 text-sm font-bold flex items-center gap-2">
                   <ShoppingBag className="w-4 h-4 text-amber-500" />
                   {lang === "id" ? "Detail Pesanan" : "Order Detail"}
                </h3>
                <button onClick={() => setSelectedOrder(null)} className="p-1.5 hover:bg-gray-100 rounded-lg transition text-gray-400 hover:text-gray-600"><X className="w-4 h-4" /></button>
              </div>
              <div className="flex-1 overflow-y-auto p-5 space-y-5 custom-scrollbar">
                <div className="bg-amber-50/50 rounded-2xl p-4 border border-amber-100">
                  <p className="text-[10px] text-amber-600 uppercase tracking-widest mb-3 font-bold">{lang === "id" ? "Informasi Pelanggan" : "Customer Info"}</p>
                  <div className="space-y-2">
                    <p className="text-sm text-gray-900 font-bold">{selectedOrder.userName}</p>
                    <div className="flex flex-col gap-2">
                       <span className="text-xs text-gray-600 flex items-center gap-2.5 bg-white/60 p-2 rounded-lg border border-amber-100/50"><Phone className="w-3.5 h-3.5 text-amber-500" /> {selectedOrder.userPhone}</span>
                       <span className="text-xs text-gray-600 flex items-center gap-2.5 bg-white/60 p-2 rounded-lg border border-amber-100/50 break-all"><User className="w-3.5 h-3.5 text-amber-500" /> {selectedOrder.userEmail}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <p className="text-[10px] text-gray-400 uppercase tracking-widest font-bold px-1 mb-2">{lang === "id" ? "Paket Wisata" : "Tour Package"}</p>
                  <div className="space-y-3">
                    {selectedOrder.items?.map((item: any, i: number) => (
                      <div key={i} className="bg-white rounded-2xl overflow-hidden border border-gray-100 shadow-sm">
                        <div className="px-4 py-3 bg-gray-50/50 border-b border-gray-100 flex justify-between items-start">
                          <p className="text-xs font-bold text-gray-900 flex-1 leading-snug">{item.tourTitle}</p>
                          <div className="text-right ml-4">
                            <p className="text-xs font-black text-amber-600">{item.qty}x</p>
                            <p className="text-[9px] text-gray-400 mt-0.5">{item.date}</p>
                          </div>
                        </div>
                        
                        <div className="p-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest flex items-center gap-2">
                              <Users className="w-3.5 h-3.5 text-amber-500" /> {lang === "id" ? "Daftar Peserta" : "Participants"}
                            </p>
                            <div className="bg-amber-100 px-2 py-0.5 rounded-lg">
                              <span className="text-[10px] font-black text-amber-700">{item.participants || item.qty} Pax</span>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            {item.participantsList?.length > 0 ? (
                              item.participantsList.map((name: string, pIdx: number) => (
                                <span key={pIdx} className="text-[11px] bg-gray-50 text-gray-700 px-2.5 py-1.5 rounded-xl border border-gray-100 flex items-center gap-2 hover:bg-amber-50/50 hover:border-amber-200 transition-all cursor-default">
                                  <div className="w-1.5 h-1.5 bg-amber-400 rounded-full" /> {name}
                                </span>
                              ))
                            ) : (
                              <div className="py-4 px-3 border-2 border-dashed border-gray-100 rounded-2xl w-full text-center">
                                <p className="text-[10px] text-gray-400 italic font-medium">
                                  {lang === "id" ? "Detail nama peserta belum tersedia" : "No participant names available"}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-slate-900 rounded-2xl p-5 text-white shadow-xl flex items-center justify-between relative overflow-hidden group">
                   <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/10 blur-2xl rounded-full -mr-10 -mt-10 group-hover:scale-110 transition-transform" />
                   <div>
                     <p className="text-[10px] text-white/40 uppercase tracking-[0.2em] font-bold mb-1">{lang === "id" ? "Total Pendapatan" : "Total Revenue"}</p>
                     <p className="text-xl font-black text-amber-400">Rp {(selectedOrder.totalPrice || 0).toLocaleString("id-ID")}</p>
                   </div>
                   <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center border border-white/10">
                     <TrendingUp className="w-5 h-5 text-white/40" />
                   </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                   <div className="bg-gray-50 border border-gray-100 rounded-2xl p-4 flex flex-col gap-2">
                      <p className="text-[9px] text-gray-400 uppercase font-bold tracking-widest">Payment</p>
                      <StatusBadge status={selectedOrder.paymentStatus} />
                   </div>
                   <div className="bg-gray-50 border border-gray-100 rounded-2xl p-4 flex flex-col gap-2">
                      <p className="text-[9px] text-gray-400 uppercase font-bold tracking-widest">Order</p>
                      <StatusBadge status={selectedOrder.orderStatus} />
                   </div>
                </div>

                {selectedOrder.notes && (
                  <div className="bg-blue-50/50 border border-blue-100 rounded-2xl p-4 flex gap-3">
                    <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[10px] text-blue-500 uppercase tracking-widest font-bold mb-1">Notes</p>
                      <p className="text-xs text-blue-800 italic leading-relaxed">"{selectedOrder.notes}"</p>
                    </div>
                  </div>
                )}

                <div>
                   <p className="text-[10px] text-gray-400 uppercase tracking-widest font-bold px-1 mb-3">{lang === "id" ? "Bukti Bayar" : "Payment Proof"}</p>
                   {selectedOrder.paymentProof ? (
                     <div className="relative group rounded-2xl overflow-hidden border-2 border-gray-100 cursor-zoom-in shadow-sm hover:shadow-md transition-shadow">
                        <img src={selectedOrder.paymentProof} alt="Proof" className="w-full h-40 object-cover" />
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-[1px]">
                           <div className="bg-white/90 p-2 rounded-full scale-90 group-hover:scale-100 transition-transform">
                             <Search className="w-5 h-5 text-gray-900" />
                           </div>
                        </div>
                     </div>
                   ) : (
                     <div className="py-10 border-2 border-dashed border-gray-100 rounded-2xl flex flex-col items-center gap-3 bg-gray-50/50">
                        <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center">
                          <ShoppingBag className="w-5 h-5 text-gray-300" />
                        </div>
                        <p className="text-[10px] text-gray-400 italic">Belum ada bukti pembayaran</p>
                     </div>
                   )}
                </div>

              </div>
              <div className="p-5 border-t border-gray-100 bg-white">
                 <button onClick={() => setSelectedOrder(null)} className="w-full py-4 bg-gray-900 hover:bg-black text-white rounded-2xl text-[10px] font-bold uppercase tracking-[0.2em] transition-all shadow-lg active:scale-[0.98]">
                    {lang === "id" ? "Tutup" : "Close"}
                 </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
