import React, { useState, useEffect, useRef } from "react";
import { useParams, Link, useNavigate } from "react-router";
import { useLanguage } from "../context/LanguageContext";
import { ImageWithFallback } from "../components/figma/ImageWithFallback";
import { SAMPLE_TOURS, TourPackage } from "./HomePage";
import { motion } from "motion/react";
import {
  ArrowLeft, Star, MapPin, Clock, Users, Copy, Check,
  ChevronRight, ChevronLeft, Tag, Gift, Percent, Ticket,
  Sparkles, Calendar, Shield, Wifi, Car, Hotel, FileText,
  Play, Volume2, Heart, BadgeCheck,
} from "lucide-react";
import { copyText } from "../lib/clipboard";

// ─── Promo Data ──────────────────────────────────────────────────────────────
export const PROMOS = [
  {
    id: "new-user",
    slug: "new-user",
    titleId: "Pengguna Baru",
    titleEn: "New User",
    subtitleId: "Selamat datang! Nikmati diskon eksklusif untuk booking pertamamu",
    subtitleEn: "Welcome! Enjoy exclusive discount for your first booking",
    period: "01 Jan – 31 Des 2026",
    discount: "20%",
    code: "LUXENEW20",
    gradient: "from-amber-500 via-orange-500 to-rose-500",
    heroBg: "#b45309",
    accentColor: "#f59e0b",
    image: "https://images.unsplash.com/photo-1567491634123-460945ea86dd?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxCYWxpJTIwYmVhY2glMjByZXNvcnQlMjB0cm9waWNhbCUyMGx1eHVyeSUyMHBvb2x8ZW58MXx8fHwxNzcyMDcxNDMyfDA&ixlib=rb-4.1.0&q=80&w=1080",
    iconEmoji: "🎉",
    tagline: "Diskon hingga 20% untuk booking pertamamu",
    deals: [
      { date: "01–28 Feb", title: "Diskon 20% Semua Kategori", code: "LUXENEW20", highlight: false },
      { date: "01–31 Mar", title: "Buy 1 Get 1 Open Trip", code: "LUXEB1G1", highlight: true },
      { date: "01–30 Apr", title: "Diskon 15% Private Tour", code: "LUXEPRIVATE", highlight: false },
      { date: "01–31 Mei", title: "Free Upgrade Hotel Bintang 5", code: "LUXEHOTEL", highlight: true },
    ],
    vouchers: [
      { code: "LUXENEW20", disc: "20%", min: "Rp 500.000", label: "Semua Tour", color: "from-amber-400 to-orange-500" },
      { code: "LUXENEW10", disc: "10%", min: "Rp 250.000", label: "Open Trip", color: "from-rose-400 to-pink-500" },
      { code: "LUXEFIRST", disc: "Rp 150.000", min: "Rp 600.000", label: "Private Tour", color: "from-purple-400 to-violet-500" },
    ],
    categories: ["Bali", "Lombok", "Raja Ampat", "Yogyakarta"],
    termsList: [
      "Promo hanya berlaku untuk pemesanan pertama oleh pengguna baru",
      "Kode promo hanya dapat digunakan satu kali per akun",
      "Tidak dapat digabungkan dengan promo lainnya",
      "Periode berlaku sesuai ketentuan masing-masing kode promo",
      "Indonesia Luxe berhak membatalkan promo sewaktu-waktu",
    ],
  },
  {
    id: "weekend",
    slug: "weekend",
    titleId: "Weekend Getaway",
    titleEn: "Weekend Getaway",
    subtitleId: "Paket liburan akhir pekan spesial dengan harga terbaik",
    subtitleEn: "Special weekend holiday packages at the best price",
    period: "Setiap Sabtu–Minggu 2026",
    discount: "15%",
    code: "LUXEWEEKEND15",
    gradient: "from-emerald-500 via-teal-500 to-cyan-500",
    heroBg: "#065f46",
    accentColor: "#10b981",
    image: "https://images.unsplash.com/photo-1601807258526-2637650ea2ec?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxJbmRvbmVzaWElMjBtb3VudGFpbiUyMGhpa2luZyUyMGFkdmVudHVyZSUyMGdyb3VwJTIwZnJpZW5kc3xlbnwxfHx8fDE3NzIwNzE0MzN8MA&ixlib=rb-4.1.0&q=80&w=1080",
    iconEmoji: "🏕️",
    tagline: "Nikmati diskon 15% untuk aktivitas akhir pekan",
    deals: [
      { date: "Setiap Sabtu", title: "Diskon 15% Hiking & Camping", code: "LUXEWEEKEND15", highlight: false },
      { date: "Setiap Minggu", title: "Diskon 10% Rafting & Adventure", code: "LUXERAFT10", highlight: true },
      { date: "Sabtu-Minggu", title: "Gratis Asuransi Perjalanan", code: "LUXEINS", highlight: false },
      { date: "Sabtu-Minggu", title: "Early Bird: Pesan H-7 Hemat 20%", code: "LUXEBIRD20", highlight: true },
    ],
    vouchers: [
      { code: "LUXEWEEKEND15", disc: "15%", min: "Rp 400.000", label: "Semua Aktivitas", color: "from-emerald-400 to-teal-500" },
      { code: "LUXEHIKE10", disc: "10%", min: "Rp 300.000", label: "Hiking & Camping", color: "from-cyan-400 to-sky-500" },
      { code: "LUXEWEEKFREE", disc: "Free Ins", min: "Rp 500.000", label: "Weekend Trip", color: "from-green-400 to-emerald-600" },
    ],
    categories: ["Bromo", "Dieng", "Rinjani", "Semeru"],
    termsList: [
      "Promo berlaku untuk aktivitas yang dilakukan pada hari Sabtu dan Minggu",
      "Pemesanan dapat dilakukan kapan saja selama periode promo",
      "Kode promo hanya berlaku untuk aktivitas outdoor",
      "Tidak berlaku untuk tanggal merah yang jatuh di hari kerja",
      "Indonesia Luxe berhak membatalkan promo sewaktu-waktu",
    ],
  },
  {
    id: "group",
    slug: "group",
    titleId: "Group Deals",
    titleEn: "Group Deals",
    subtitleId: "Hemat lebih banyak bersama rombongan 5+ orang",
    subtitleEn: "Save more with groups of 5+ people",
    period: "Sepanjang Tahun 2026",
    discount: "25%",
    code: "LUXEGROUP25",
    gradient: "from-violet-500 via-purple-500 to-fuchsia-500",
    heroBg: "#4c1d95",
    accentColor: "#8b5cf6",
    image: "https://images.unsplash.com/photo-1736481637700-4b1789d52a3d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxLb21vZG8lMjBpc2xhbmQlMjBzbm9ya2VsaW5nJTIwZGl2aW5nJTIwdW5kZXJ3YXRlcnxlbnwxfHx8fDE3NzIwNzE0MzN8MA&ixlib=rb-4.1.0&q=80&w=1080",
    iconEmoji: "👥",
    tagline: "Diskon spesial untuk rombongan besar – makin rame makin hemat!",
    deals: [
      { date: "5–9 orang", title: "Diskon 20% Semua Paket", code: "LUXEGROUP20", highlight: false },
      { date: "10–19 orang", title: "Diskon 25% + Free 1 Pax", code: "LUXEGROUP25", highlight: true },
      { date: "20+ orang", title: "Diskon 30% + Free Guide Privat", code: "LUXEGROUP30", highlight: true },
      { date: "Semua grup", title: "Gratis Airport Transfer", code: "LUXETRANSFER", highlight: false },
    ],
    vouchers: [
      { code: "LUXEGROUP20", disc: "20%", min: "5 peserta", label: "Grup 5–9 Orang", color: "from-violet-400 to-purple-500" },
      { code: "LUXEGROUP25", disc: "25%", min: "10 peserta", label: "Grup 10–19 Orang", color: "from-fuchsia-400 to-pink-500" },
      { code: "LUXEGROUP30", disc: "30%", min: "20 peserta", label: "Grup 20+ Orang", color: "from-indigo-400 to-violet-600" },
    ],
    categories: ["Labuan Bajo", "Bali", "Raja Ampat", "Lombok"],
    termsList: [
      "Diskon berlaku untuk pemesanan rombongan minimal 5 orang",
      "Semua peserta harus melakukan pemesanan dalam satu transaksi",
      "Tidak dapat digabungkan dengan kode promo lainnya",
      "Promo berlaku untuk semua kategori tur sepanjang tahun 2026",
      "Indonesia Luxe berhak membatalkan promo sewaktu-waktu",
    ],
  },
];

const DESTINATION_TOURS: Record<string, { title: string; loc: string; price: number; rating: number; reviews: number; img: string; category: string }[]> = {
  Bali: [
    { title: "Private Tour Bali Cultural Experience", loc: "Ubud, Bali", price: 2800000, rating: 4.9, reviews: 89, category: "Private Tour", img: "https://images.unsplash.com/photo-1594805938422-b330ad42a7bb?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
    { title: "Rafting Sungai Ayung Full Day", loc: "Ubud, Bali", price: 850000, rating: 4.6, reviews: 156, category: "Rafting", img: "https://images.unsplash.com/photo-1711024069413-d3b1bb99cfaf?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
    { title: "Bali Sunrise Kintamani Volcano", loc: "Kintamani, Bali", price: 650000, rating: 4.7, reviews: 201, category: "Hiking / Camping", img: "https://images.unsplash.com/photo-1567491634123-460945ea86dd?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
    { title: "Nusa Penida Island Hopping", loc: "Nusa Penida, Bali", price: 1100000, rating: 4.8, reviews: 344, category: "Open Trip", img: "https://images.unsplash.com/photo-1604430288392-af6424311637?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
  ],
  Lombok: [
    { title: "Rinjani Summit Trekking 3D2N", loc: "Rinjani, Lombok", price: 3200000, rating: 4.8, reviews: 72, category: "Hiking / Camping", img: "https://images.unsplash.com/photo-1733054864814-58b86abd6a09?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
    { title: "Lombok Island Hopping Gili", loc: "Gili Trawangan", price: 950000, rating: 4.7, reviews: 188, category: "Open Trip", img: "https://images.unsplash.com/photo-1685975875980-f19fbd4d36a6?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
    { title: "Snorkeling Gili Meno Premium", loc: "Gili Meno, Lombok", price: 780000, rating: 4.6, reviews: 130, category: "Snorkeling / Diving", img: "https://images.unsplash.com/photo-1736481637700-4b1789d52a3d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
    { title: "Pink Beach Lombok Day Trip", loc: "Lombok Timur", price: 550000, rating: 4.5, reviews: 98, category: "Open Trip", img: "https://images.unsplash.com/photo-1733054864814-58b86abd6a09?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
  ],
  "Raja Ampat": [
    { title: "Raja Ampat Snorkeling Premium 4D3N", price: 8500000, loc: "Raja Ampat, Papua Barat", rating: 4.9, reviews: 54, category: "Snorkeling / Diving", img: "https://images.unsplash.com/photo-1675533953192-2f756cda4166?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
    { title: "Misool Island Explorer 5D4N", price: 11000000, loc: "Misool, Raja Ampat", rating: 5.0, reviews: 28, category: "Private Tour", img: "https://images.unsplash.com/photo-1696855179868-9c40f02b4706?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
    { title: "Wayag Lagoon Kayak Adventure", price: 4500000, loc: "Wayag, Raja Ampat", rating: 4.8, reviews: 41, category: "Open Trip", img: "https://images.unsplash.com/photo-1675533953192-2f756cda4166?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
    { title: "Raja Ampat Diving Certification", price: 6800000, loc: "Raja Ampat", rating: 4.9, reviews: 33, category: "Snorkeling / Diving", img: "https://images.unsplash.com/photo-1736481637700-4b1789d52a3d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
  ],
  Yogyakarta: [
    { title: "Borobudur Sunrise Tour Premium", price: 850000, loc: "Magelang, Yogyakarta", rating: 4.9, reviews: 320, category: "Open Trip", img: "https://images.unsplash.com/photo-1591674585153-ca78d0339b09?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
    { title: "Merapi Lava Tour Jeep Adventure", price: 450000, loc: "Merapi, Yogyakarta", rating: 4.7, reviews: 445, category: "Jeep Adventure", img: "https://images.unsplash.com/photo-1559628233-e9287b161a30?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
    { title: "Prambanan & Keraton Private Tour", price: 1200000, loc: "Yogyakarta", rating: 4.8, reviews: 178, category: "Private Tour", img: "https://images.unsplash.com/photo-1591674585153-ca78d0339b09?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
    { title: "Jomblang Cave & Pindul Adventure", price: 680000, loc: "Gunung Kidul", rating: 4.6, reviews: 211, category: "Local Experience", img: "https://images.unsplash.com/photo-1559628233-e9287b161a30?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
  ],
  Bromo: [
    { title: "Hiking Mount Bromo Sunrise", price: 1200000, loc: "Bromo, Jawa Timur", rating: 4.7, reviews: 210, category: "Hiking / Camping", img: "https://images.unsplash.com/photo-1559628233-e9287b161a30?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
    { title: "Bromo & Kawah Ijen 3D2N", price: 3800000, loc: "Jawa Timur", rating: 4.8, reviews: 89, category: "Open Trip", img: "https://images.unsplash.com/photo-1559628233-e9287b161a30?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
    { title: "Bromo Jeep Photography Tour", price: 950000, loc: "Bromo, Jawa Timur", rating: 4.6, reviews: 143, category: "Jeep Adventure", img: "https://images.unsplash.com/photo-1601807258526-2637650ea2ec?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
    { title: "Semeru Base Camp Trekking", price: 2800000, loc: "Lumajang, Jawa Timur", rating: 4.9, reviews: 61, category: "Hiking / Camping", img: "https://images.unsplash.com/photo-1601807258526-2637650ea2ec?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
  ],
  Dieng: [
    { title: "Dieng Plateau Sunrise Adventure", price: 650000, loc: "Wonosobo, Jawa Tengah", rating: 4.8, reviews: 98, category: "Open Trip", img: "https://images.unsplash.com/photo-1601807258526-2637650ea2ec?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
    { title: "Camping Dieng Telaga Warna", price: 1100000, loc: "Dieng, Wonosobo", rating: 4.7, reviews: 74, category: "Hiking / Camping", img: "https://images.unsplash.com/photo-1601807258526-2637650ea2ec?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
    { title: "Sikunir Golden Sunrise Trekking", price: 420000, loc: "Dieng, Wonosobo", rating: 4.6, reviews: 155, category: "Hiking / Camping", img: "https://images.unsplash.com/photo-1601807258526-2637650ea2ec?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
    { title: "Dieng Culture & Nature Private", price: 2100000, loc: "Dieng, Wonosobo", rating: 4.7, reviews: 42, category: "Private Tour", img: "https://images.unsplash.com/photo-1591674585153-ca78d0339b09?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
  ],
  Rinjani: [
    { title: "Rinjani Summit 3D2N Full Package", price: 3200000, loc: "Rinjani, NTB", rating: 4.8, reviews: 72, category: "Hiking / Camping", img: "https://images.unsplash.com/photo-1601807258526-2637650ea2ec?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
    { title: "Crater Rim Rinjani 2D1N", price: 2000000, loc: "Rinjani, NTB", rating: 4.7, reviews: 55, category: "Hiking / Camping", img: "https://images.unsplash.com/photo-1601807258526-2637650ea2ec?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
    { title: "Sembalun Village Trek Rinjani", price: 1500000, loc: "Sembalun, Lombok", rating: 4.6, reviews: 90, category: "Hiking / Camping", img: "https://images.unsplash.com/photo-1733054864814-58b86abd6a09?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
    { title: "Rinjani Photo Expedition", price: 2500000, loc: "Rinjani, NTB", rating: 4.9, reviews: 38, category: "Private Tour", img: "https://images.unsplash.com/photo-1601807258526-2637650ea2ec?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
  ],
  Semeru: [
    { title: "Semeru Summit Challenge 4D3N", price: 4500000, loc: "Lumajang, Jawa Timur", rating: 4.9, reviews: 45, category: "Hiking / Camping", img: "https://images.unsplash.com/photo-1601807258526-2637650ea2ec?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
    { title: "Ranukumbolo Lake Camping", price: 2800000, loc: "Lumajang", rating: 4.8, reviews: 61, category: "Hiking / Camping", img: "https://images.unsplash.com/photo-1601807258526-2637650ea2ec?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
    { title: "Semeru Photography Trek", price: 3500000, loc: "Lumajang", rating: 4.9, reviews: 29, category: "Private Tour", img: "https://images.unsplash.com/photo-1601807258526-2637650ea2ec?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
    { title: "Bromo-Semeru Combo 5D4N", price: 5800000, loc: "Jawa Timur", rating: 4.8, reviews: 37, category: "Open Trip", img: "https://images.unsplash.com/photo-1559628233-e9287b161a30?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
  ],
  "Labuan Bajo": [
    { title: "Open Trip Labuan Bajo & Komodo 3D2N", price: 3500000, loc: "Labuan Bajo, NTT", rating: 4.8, reviews: 124, category: "Open Trip", img: "https://images.unsplash.com/photo-1694271486260-1a1859d4c745?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
    { title: "Komodo Snorkeling & Pink Beach", price: 2200000, loc: "Komodo, NTT", rating: 4.9, reviews: 88, category: "Snorkeling / Diving", img: "https://images.unsplash.com/photo-1736481637700-4b1789d52a3d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
    { title: "Phinisi Sunset Cruise", price: 1800000, loc: "Labuan Bajo", rating: 4.7, reviews: 67, category: "Local Experience", img: "https://images.unsplash.com/photo-1619880938844-30735d3ea768?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
    { title: "Dragon Trek Komodo Island", price: 1500000, loc: "Komodo, NTT", rating: 4.8, reviews: 99, category: "Open Trip", img: "https://images.unsplash.com/photo-1694271486260-1a1859d4c745?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=400" },
  ],
};

// ─── Component ────────────────────────────────────────────────────────────────
export function PromoDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { lang } = useLanguage();

  const promo = PROMOS.find((p) => p.slug === id) || PROMOS[0];
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [activeDestTab, setActiveDestTab] = useState(promo.categories[0]);
  const [activeFeatTab, setActiveFeatTab] = useState("Semua");
  const tickerRef = useRef<HTMLDivElement>(null);

  // Scroll to top on mount / promo change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [id]);

  // scroll ticker
  useEffect(() => {
    const el = tickerRef.current;
    if (!el) return;
    let frame: number;
    let pos = 0;
    const animate = () => {
      pos -= 0.5;
      if (pos < -el.scrollWidth / 2) pos = 0;
      el.style.transform = `translateX(${pos}px)`;
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, []);

  const handleCopy = (code: string) => {
    copyText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const destTours = DESTINATION_TOURS[activeDestTab] || Object.values(DESTINATION_TOURS)[0];
  const featTours = activeFeatTab === "Semua"
    ? SAMPLE_TOURS
    : SAMPLE_TOURS.filter((t) => t.category === activeFeatTab);

  const FEAT_TABS = ["Semua", "Open Trip", "Private Tour", "Hiking / Camping", "Snorkeling / Diving"];
  const SERVICES = [
    { icon: Hotel, label: "Hotel", color: "bg-amber-50 text-amber-600" },
    { icon: FileText, label: "Visa", color: "bg-blue-50 text-blue-600" },
    { icon: Wifi, label: "Wifi & eSIM", color: "bg-emerald-50 text-emerald-600" },
    { icon: Car, label: "Airport Transfer", color: "bg-rose-50 text-rose-600" },
  ];
  const TICKER_ITEMS = [
    `🎉 ${promo.discount} Off ${lang === "en" ? promo.titleEn : promo.titleId}`,
    "⚡ Flash Sale Setiap Hari",
    "🏖️ Ribuan Destinasi Menanti",
    "💳 Cicilan 0% Tersedia",
    "🎁 Free Gift untuk Booking Pertama",
    "📞 CS Online 24 Jam",
    `🎉 ${promo.discount} Off ${lang === "en" ? promo.titleEn : promo.titleId}`,
    "⚡ Flash Sale Setiap Hari",
    "🏖️ Ribuan Destinasi Menanti",
  ];

  return (
    <div className="min-h-screen bg-[#fdf8f0]">
      {/* ── Hero Banner ─────────────────────────────────────────────────────── */}
      <div
        className="relative overflow-hidden"
        style={{ background: `linear-gradient(135deg, ${promo.heroBg} 0%, #1a1a2e 100%)` }}
      >
        {/* Decorative blobs */}
        <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full opacity-20"
          style={{ background: promo.accentColor, filter: "blur(60px)" }} />
        <div className="absolute -bottom-10 -left-10 w-48 h-48 rounded-full opacity-15"
          style={{ background: promo.accentColor, filter: "blur(40px)" }} />

        <div className="max-w-5xl mx-auto px-4 pt-5 pb-16 md:pt-8 md:pb-24 text-center relative z-10">
          {/* Back Button — inside flow, not absolute */}
          <div className="text-left mb-6">
            <button
              onClick={() => window.history.length > 1 ? navigate(-1) : navigate('/')}
              className="inline-flex items-center gap-1.5 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 backdrop-blur-sm px-3 py-1.5 rounded-full transition text-sm"
            >
              <ArrowLeft className="w-4 h-4" /> Kembali
            </button>
          </div>

          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <span className="inline-block text-4xl mb-3">{promo.iconEmoji}</span>
            <p className="text-white/60 text-sm tracking-widest uppercase mb-2">
              {promo.period}
            </p>
            <h1
              className="text-4xl md:text-6xl text-white mb-4"
              style={{ fontFamily: "'Playfair Display', serif" }}
            >
              {lang === "en" ? promo.titleEn : promo.titleId}
            </h1>
            <p className="text-white/75 text-base md:text-lg max-w-xl mx-auto mb-8">
              {lang === "en" ? promo.subtitleEn : promo.subtitleId}
            </p>

            {/* Key badges */}
            <div className="flex flex-wrap justify-center gap-3 mb-8">
              <div className="flex items-center gap-2 bg-white/15 backdrop-blur-md text-white px-5 py-2.5 rounded-full border border-white/20">
                <Percent className="w-4 h-4" />
                <span>Diskon hingga <strong>{promo.discount}</strong></span>
              </div>
              <div className="flex items-center gap-2 bg-white/15 backdrop-blur-md text-white px-5 py-2.5 rounded-full border border-white/20">
                <Tag className="w-4 h-4" />
                <span>Kode: <strong>{promo.code}</strong></span>
              </div>
              <div className="flex items-center gap-2 bg-white/15 backdrop-blur-md text-white px-5 py-2.5 rounded-full border border-white/20">
                <Sparkles className="w-4 h-4" />
                <span>Berlaku {promo.period}</span>
              </div>
            </div>

            {/* Hero CTA */}
            <button
              onClick={() => handleCopy(promo.code)}
              className="inline-flex items-center gap-2 text-white px-8 py-3 rounded-full transition shadow-lg"
              style={{ background: promo.accentColor }}
            >
              {copiedCode === promo.code ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copiedCode === promo.code ? "Tersalin!" : `Salin Kode: ${promo.code}`}
            </button>
          </motion.div>
        </div>

        {/* Bottom wave */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 48" xmlns="http://www.w3.org/2000/svg" className="w-full">
            <path d="M0,32 C360,0 1080,64 1440,32 L1440,48 L0,48 Z" fill="#fdf8f0" />
          </svg>
        </div>
      </div>

      {/* ── Promo Calendar ───────────────────────────────────────────────── */}
      <section className="max-w-5xl mx-auto px-4 pt-6 pb-10">
        <div className="flex items-center justify-center gap-3 mb-6">
          <div className="h-px flex-1 bg-gradient-to-r from-transparent to-amber-300" />
          <div
            className="flex items-center gap-2 px-6 py-2 rounded-full text-white text-sm shadow-md"
            style={{ background: `linear-gradient(to right, ${promo.heroBg}, ${promo.accentColor})` }}
          >
            <Calendar className="w-4 h-4" />
            <span>Promo Calendar</span>
          </div>
          <div className="h-px flex-1 bg-gradient-to-l from-transparent to-amber-300" />
        </div>

        <div className="space-y-3">
          {promo.deals.map((deal, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className={`flex items-center gap-4 rounded-2xl p-4 border transition hover:shadow-md ${
                deal.highlight
                  ? "border-amber-300 bg-amber-50 shadow-sm"
                  : "border-gray-200 bg-white"
              }`}
            >
              {/* Date pill */}
              <div
                className="shrink-0 text-center px-3 py-2 rounded-xl text-xs min-w-[80px]"
                style={{
                  background: deal.highlight ? promo.accentColor : "#f3f4f6",
                  color: deal.highlight ? "white" : "#374151",
                }}
              >
                {deal.date}
              </div>

              {/* Title */}
              <div className="flex-1 min-w-0">
                <p className="text-gray-800 text-sm line-clamp-1">{deal.title}</p>
              </div>

              {/* Code + copy */}
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-lg border border-dashed border-gray-300 font-mono">
                  {deal.code}
                </span>
                <button
                  onClick={() => handleCopy(deal.code)}
                  className="p-1.5 rounded-lg hover:bg-amber-100 transition text-amber-600"
                  title="Salin kode"
                >
                  {copiedCode === deal.code ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Voucher Cards ─────────────────────────────────────────────────── */}
      <section className="bg-white py-10">
        <div className="max-w-5xl mx-auto px-4">
          <h2 className="text-xl text-gray-900 mb-2">Bikin Liburanmu Lebih Hemat!</h2>
          <p className="text-gray-500 text-sm mb-6">Pilih voucher yang sesuai dan hemat lebih banyak</p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {promo.vouchers.map((v, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className={`relative rounded-2xl overflow-hidden bg-gradient-to-br ${v.color} p-5 text-white shadow-lg`}
              >
                {/* Decorative circles */}
                <div className="absolute -top-4 -right-4 w-20 h-20 bg-white/10 rounded-full" />
                <div className="absolute -bottom-2 -left-2 w-12 h-12 bg-white/10 rounded-full" />

                <div className="relative z-10">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <p className="text-white/70 text-xs mb-0.5">{v.label}</p>
                      <p className="text-3xl font-bold">{v.disc}</p>
                      <p className="text-white/70 text-xs">Min. {v.min}</p>
                    </div>
                    <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                      <Ticket className="w-5 h-5" />
                    </div>
                  </div>

                  <div className="bg-white/20 backdrop-blur-sm rounded-xl px-3 py-2 flex items-center justify-between">
                    <span className="text-sm font-mono tracking-wider">{v.code}</span>
                    <button
                      onClick={() => handleCopy(v.code)}
                      className="ml-2 p-1 hover:bg-white/20 rounded-lg transition"
                    >
                      {copiedCode === v.code
                        ? <Check className="w-3.5 h-3.5" />
                        : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Coming Soon Ticker ────────────────────────────────────────────── */}
      <div
        className="overflow-hidden py-4"
        style={{ background: `linear-gradient(to right, ${promo.heroBg}, #1a1a2e)` }}
      >
        <div className="flex items-center gap-4 whitespace-nowrap" ref={tickerRef}>
          {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, i) => (
            <span key={i} className="text-white text-sm px-6 py-1 flex items-center gap-3">
              {item}
              <span className="text-white/30">•</span>
            </span>
          ))}
        </div>
      </div>

      {/* ── Featured Activities ───────────────────────────────────────────── */}
      <section className="py-10 bg-[#fdf8f0]">
        <div className="max-w-5xl mx-auto px-4">
          <h2 className="text-xl text-gray-900 mb-1">Lihat aktivitasnya di sini!</h2>
          <p className="text-gray-500 text-sm mb-5">Tour & aktivitas terpilih dengan promo ini</p>

          {/* Filter tabs */}
          <div className="flex gap-2 overflow-x-auto pb-2 mb-5" style={{ scrollbarWidth: "none" }}>
            {FEAT_TABS.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveFeatTab(tab)}
                className={`px-4 py-1.5 rounded-full text-sm whitespace-nowrap transition border ${
                  activeFeatTab === tab
                    ? "text-white border-transparent shadow-sm"
                    : "border-gray-300 text-gray-600 bg-white hover:border-amber-400"
                }`}
                style={activeFeatTab === tab ? { background: promo.accentColor } : {}}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {featTours.slice(0, 8).map((tour, i) => (
              <motion.div
                key={tour.id}
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
              >
                <Link to={`/tour/${tour.id}`} className="group block bg-white rounded-xl overflow-hidden shadow hover:shadow-lg transition">
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <ImageWithFallback
                      src={tour.images?.[0]}
                      alt={tour.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-2 left-2">
                      <span
                        className="text-white text-[9px] px-2 py-0.5 rounded-full"
                        style={{ background: promo.accentColor }}
                      >
                        -{promo.discount}
                      </span>
                    </div>
                    <button className="absolute top-2 right-2 bg-white/80 p-1.5 rounded-full">
                      <Heart className="w-3 h-3 text-gray-500" />
                    </button>
                  </div>
                  <div className="p-2.5">
                    <p className="text-[9px] text-gray-400 mb-0.5">{tour.category} · {tour.location}</p>
                    <h3 className="text-gray-800 text-xs line-clamp-2 mb-1.5 group-hover:text-amber-600 transition">
                      {tour.title}
                    </h3>
                    <div className="flex items-center gap-1 mb-1">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      <span className="text-[10px] text-gray-600">{tour.rating}</span>
                      <span className="text-[10px] text-gray-400">({tour.reviewCount})</span>
                    </div>
                    <p className="text-amber-600 text-xs">
                      Mulai Rp {tour.price.toLocaleString("id-ID")}
                    </p>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>

          <div className="text-center mt-6">
            <Link
              to="/search"
              className="inline-flex items-center gap-2 text-white px-8 py-3 rounded-full transition hover:opacity-90"
              style={{ background: promo.accentColor }}
            >
              Pesan sekarang di sini! <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Destination Explorer ──────────────────────────────────────────── */}
      <section className="py-10 bg-white">
        <div className="max-w-5xl mx-auto px-4">
          {/* Section header with wave */}
          <div className="relative rounded-3xl overflow-hidden mb-8 py-8 px-6 text-center"
            style={{ background: `linear-gradient(135deg, ${promo.heroBg} 0%, #1a1a2e 100%)` }}>
            <div className="absolute inset-0 opacity-20">
              <svg className="w-full h-full" viewBox="0 0 400 100" preserveAspectRatio="none">
                <path d="M0,50 C100,20 300,80 400,50 L400,100 L0,100 Z" fill="white" />
              </svg>
            </div>
            <p className="text-white/70 text-xs uppercase tracking-widest mb-1 relative z-10">Jelajahi</p>
            <h2
              className="text-2xl md:text-3xl text-white relative z-10"
              style={{ fontFamily: "'Playfair Display', serif" }}
            >
              Pesona Indonesia
            </h2>
          </div>

          {/* Destination Tabs */}
          <div className="flex gap-2 overflow-x-auto pb-3 mb-6" style={{ scrollbarWidth: "none" }}>
            {promo.categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveDestTab(cat)}
                className={`px-5 py-2 rounded-full text-sm whitespace-nowrap transition border ${
                  activeDestTab === cat
                    ? "text-white border-transparent shadow"
                    : "border-gray-300 bg-white text-gray-600 hover:border-amber-400"
                }`}
                style={activeDestTab === cat ? { background: promo.accentColor } : {}}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Sub-tabs */}
          <div className="flex gap-2 mb-5">
            {["Nature Wonders", "Outdoor Activities", "Family Vacation"].map((sub) => (
              <button
                key={sub}
                className="text-xs px-3 py-1 rounded-full border border-gray-200 text-gray-500 hover:bg-amber-50 hover:border-amber-300 transition"
              >
                {sub}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {destTours.map((tour, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.07 }}
              >
                <Link
                  to={`/search?q=${encodeURIComponent(activeDestTab)}`}
                  className="group block bg-white rounded-xl overflow-hidden shadow hover:shadow-lg transition"
                >
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <ImageWithFallback
                      src={tour.img}
                      alt={tour.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <button className="absolute top-2 right-2 bg-white/80 p-1.5 rounded-full">
                      <Heart className="w-3 h-3 text-gray-500" />
                    </button>
                  </div>
                  <div className="p-2.5">
                    <p className="text-[9px] text-gray-400 mb-0.5">{tour.category} · {tour.loc}</p>
                    <h3 className="text-gray-800 text-xs line-clamp-2 mb-1.5 group-hover:text-amber-600 transition">{tour.title}</h3>
                    <div className="flex items-center gap-1 mb-1">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      <span className="text-[10px] text-gray-600">{tour.rating}</span>
                      <span className="text-[10px] text-gray-400">({tour.reviews})</span>
                    </div>
                    <p className="text-amber-600 text-xs">Mulai Rp {tour.price.toLocaleString("id-ID")}</p>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Services ─────────────────────────────────────────────────────── */}
      <section className="py-10 bg-[#fdf8f0]">
        <div className="max-w-5xl mx-auto px-4">
          <div className="relative rounded-3xl overflow-hidden mb-8 py-6 px-6 text-center"
            style={{ background: `linear-gradient(135deg, ${promo.heroBg} 0%, #1a1a2e 100%)` }}>
            <p className="text-white/70 text-xs mb-1">Lengkapi Rencana</p>
            <h2
              className="text-2xl text-white"
              style={{ fontFamily: "'Playfair Display', serif" }}
            >
              Perjalananmu
            </h2>
          </div>

          <div className="grid grid-cols-4 gap-3">
            {SERVICES.map((srv) => (
              <motion.button
                key={srv.label}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.97 }}
                className="flex flex-col items-center gap-2 bg-white rounded-2xl p-4 shadow hover:shadow-lg transition"
              >
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${srv.color}`}>
                  <srv.icon className="w-6 h-6" />
                </div>
                <span className="text-xs text-gray-700">{srv.label}</span>
              </motion.button>
            ))}
          </div>
        </div>
      </section>

      {/* ── Terms & Conditions ────────────────────────────────────────────── */}
      <section className="py-10 bg-white">
        <div className="max-w-5xl mx-auto px-4">
          <div className="flex items-center gap-2 mb-4">
            <Shield className="w-5 h-5 text-amber-500" />
            <h2 className="text-xl text-gray-900">Syarat & Ketentuan</h2>
          </div>
          <div className="bg-amber-50 rounded-2xl p-5 border border-amber-100">
            <ul className="space-y-2">
              {promo.termsList.map((term, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-gray-600">
                  <span className="text-amber-500 mt-0.5">•</span>
                  {term}
                </li>
              ))}
              <li className="flex items-start gap-2 text-sm text-amber-700">
                <BadgeCheck className="w-4 h-4 mt-0.5 shrink-0" />
                Promo ini diverifikasi dan resmi dari Indonesia Luxe Travel.
              </li>
            </ul>
            <button className="mt-4 text-amber-600 hover:text-amber-700 text-sm flex items-center gap-1">
              Lihat S&K selengkapnya <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* ── Footer CTA ────────────────────────────────────────────────────── */}
      <section
        className="py-12 text-center"
        style={{ background: `linear-gradient(135deg, ${promo.heroBg} 0%, #1a1a2e 100%)` }}
      >
        <div className="max-w-xl mx-auto px-4">
          <span className="text-3xl">{promo.iconEmoji}</span>
          <h2 className="text-2xl text-white mt-3 mb-2" style={{ fontFamily: "'Playfair Display', serif" }}>
            Jangan Lewatkan Promo Ini!
          </h2>
          <p className="text-white/70 text-sm mb-6">{promo.tagline}</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              to="/search"
              className="inline-flex items-center justify-center gap-2 text-white px-8 py-3 rounded-full transition hover:opacity-90 shadow-lg"
              style={{ background: promo.accentColor }}
            >
              Cari Tour Sekarang <ChevronRight className="w-4 h-4" />
            </Link>
            <button
              onClick={() => handleCopy(promo.code)}
              className="inline-flex items-center justify-center gap-2 text-white px-8 py-3 rounded-full bg-white/15 backdrop-blur-sm border border-white/20 hover:bg-white/25 transition"
            >
              {copiedCode === promo.code ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copiedCode === promo.code ? "Kode Tersalin!" : `Salin ${promo.code}`}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}