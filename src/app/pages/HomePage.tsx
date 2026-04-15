import React, { useEffect, useState, useRef, useCallback } from "react";
import { Link, useNavigate } from "react-router";
import { collection, getDocs, query, orderBy, limit, where } from "firebase/firestore";
import { db } from "../lib/firebase";
import { ImageWithFallback } from "../components/figma/ImageWithFallback";
import { useLanguage } from "../context/LanguageContext";
import { motion } from "motion/react";
import { HomeExtraSections } from "../components/home/HomeExtraSections";
import { useWishlist } from "../context/WishlistContext";
import {
  Search,
  Star,
  MapPin,
  Users,
  ArrowRight,
  Mountain,
  Waves,
  Tent,
  Ship,
  Car,
  Heart,
  Compass,
  ChevronRight,
} from "lucide-react";
import { getAllPriceOverrides, getActiveOverride } from "../lib/priceOverrides";

const HERO_IMAGES = [
  "https://images.unsplash.com/photo-1594805938422-b330ad42a7bb?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxCYWxpJTIwdHJvcGljYWwlMjBiZWFjaCUyMGx1eHVyeSUyMHJlc29ydHxlbnwxfHx8fDE3NzIwMzU1NTJ8MA&ixlib=rb-4.1.0&q=80&w=1080",
  "https://images.unsplash.com/photo-1559628233-e9287b161a30?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxNb3VudCUyMEJyb21vJTIwc3VucmlzZSUyMHZvbGNhbm8lMjBKYXZhfGVufDF8fHx8MTc3MjAzNTU1M3ww&ixlib=rb-4.1.0&q=80&w=1080",
  "https://images.unsplash.com/photo-1696855179868-9c40f02b4706?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxSYWphJTIwQW1wYXQlMjBkaXZpbmclMjB1bmRlcndhdGVyJTIwY29yYWx8ZW58MXx8fHwxNzcyMDM1NTUyfDA&ixlib=rb-4.1.0&q=80&w=1080",
  "https://images.unsplash.com/photo-1613278103929-b945a707411a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxCYWxpJTIwcmljZSUyMHRlcnJhY2UlMjBncmVlbiUyMGxhbmRzY2FwZXxlbnwxfHx8fDE3NzIwMTY1NTZ8MA&ixlib=rb-4.1.0&q=80&w=1080",
  "https://images.unsplash.com/photo-1735094365748-07b16a185749?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxMb21ib2slMjB0cm9waWNhbCUyMGJlYWNoJTIwdHVycXVvaXNlfGVufDF8fHx8MTc3MjAzNzI1NHww&ixlib=rb-4.1.0&q=80&w=1080",
  "https://images.unsplash.com/photo-1552301726-fba9cdb27083?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxJbmRvbmVzaWElMjB3YXRlcmZhbGwlMjB0cm9waWNhbCUyMGp1bmdsZXxlbnwxfHx8fDE3NzIwMzcyNTR8MA&ixlib=rb-4.1.0&q=80&w=1080",
  "https://images.unsplash.com/photo-1697463350218-2c3d4338b2d3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxJbmRvbmVzaWElMjB0cmFkaXRpb25hbCUyMGJvYXQlMjBzdW5zZXQlMjBvY2VhbnxlbnwxfHx8fDE3NzIwMzcyNTV8MA&ixlib=rb-4.1.0&q=80&w=1080",
  "https://images.unsplash.com/photo-1602989988967-6d763203bcbf?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxGbG9yZXMlMjBpc2xhbmQlMjBJbmRvbmVzaWElMjBzY2VuaWN8ZW58MXx8fHwxNzcyMDM3MjU1fDA&ixlib=rb-4.1.0&q=80&w=1080",
  "https://images.unsplash.com/photo-1620549146396-9024d914cd99?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxCb3JvYnVkdXIlMjB0ZW1wbGUlMjBzdW5yaXNlJTIwSmF2YXxlbnwxfHx8fDE3NzIwMzcyNTZ8MA&ixlib=rb-4.1.0&q=80&w=1080",
  "https://images.unsplash.com/photo-1604430288392-af6424311637?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxOdXNhJTIwUGVuaWRhJTIwY2xpZmYlMjBvY2VhbiUyMEJhbGl8ZW58MXx8fHwxNzcyMDM3MjU2fDA&ixlib=rb-4.1.0&q=80&w=1080",
];

const SEARCH_SUGGESTIONS = [
  "Labuan Bajo & Komodo Island",
  "Bromo Sunrise Adventure",
  "Raja Ampat Snorkeling",
  "Bali Cultural Experience",
  "Rafting Sungai Ayung",
  "Dufan & Ancol Jakarta",
  "Dieng Plateau Wonosobo",
  "Nusa Penida Day Trip",
  "Merapi Lava Tour Jogja",
  "Tana Toraja Expedition",
  "Derawan Island Kalimantan",
  "Kawah Ijen Blue Fire",
  "Glamping Pangalengan Bandung",
  "Wakatobi Diving Trip",
  "Borobudur Sunrise Tour",
  "Tanjung Puting Orangutan",
  "Belitung Island Hopping",
  "Bunaken Marine Park",
  "Prambanan Temple Jogja",
  "Belajar Batik di Solo",
];

const CATEGORIES = [
  { name: "Open Trip", icon: Users, descKey: "categories.openTripDesc", image: "https://images.unsplash.com/photo-1594805938422-b330ad42a7bb?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxCYWxpJTIwdHJvcGljYWwlMjBiZWFjaCUyMGx1eHVyeSUyMHJlc29ydHxlbnwxfHx8fDE3NzIwMzU1NTJ8MA&ixlib=rb-4.1.0&q=80&w=1080" },
  { name: "Private Tour", icon: Compass, descKey: "categories.privateTourDesc", image: "https://images.unsplash.com/photo-1728049006343-9ee0187643d5?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxsdXh1cnklMjB0cm9waWNhbCUyMHJlc29ydCUyMHBvb2wlMjB2aWxsYXxlbnwxfHx8fDE3NzIwMzU1NTN8MA&ixlib=rb-4.1.0&q=80&w=1080" },
  { name: "Hiking / Camping", icon: Tent, descKey: "categories.hikingCampingDesc", image: "https://images.unsplash.com/photo-1607672390383-aa666b4761ea?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjYW1waW5nJTIwbW91bnRhaW4lMjB0ZW50JTIwbmF0dXJlfGVufDF8fHx8MTc3MjAzNTU1M3ww&ixlib=rb-4.1.0&q=80&w=1080" },
  { name: "Rafting", icon: Waves, descKey: "categories.raftingDesc", image: "https://images.unsplash.com/photo-1711024069413-d3b1bb99cfaf?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx3aGl0ZSUyMHdhdGVyJTIwcmFmdGluZyUyMGFkdmVudHVyZSUyMEluZG9uZXNpYXxlbnwxfHx8fDE3NzIwMzU1NTN8MA&ixlib=rb-4.1.0&q=80&w=1080" },
  { name: "Snorkeling / Diving", icon: Ship, descKey: "categories.snorkelingDivingDesc", image: "https://images.unsplash.com/photo-1746211516723-c4cd447ec665?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzbm9ya2VsaW5nJTIwdHJvcGljYWwlMjBvY2VhbiUyMGJsdWUlMjB3YXRlcnxlbnwxfHx8fDE3NzIwMzU1NTN8MA&ixlib=rb-4.1.0&q=80&w=1080" },
  { name: "Jeep Adventure", icon: Car, descKey: "categories.jeepAdventureDesc", image: "https://images.unsplash.com/photo-1759741753063-a3d126020677?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxqZWVwJTIwYWR2ZW50dXJlJTIwb2Zmcm9hZCUyMHZvbGNhbm98ZW58MXx8fHwxNzcyMDM1NTUzfDA&ixlib=rb-4.1.0&q=80&w=1080" },
  { name: "Local Experience", icon: Heart, descKey: "categories.localExperienceDesc", image: "https://images.unsplash.com/photo-1769485016794-03c4834c02d9?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxJbmRvbmVzaWFuJTIwbG9jYWwlMjBjdWx0dXJlJTIwdHJhZGl0aW9uYWwlMjBtYXJrZXR8ZW58MXx8fHwxNzcyMDM1NTUzfDA&ixlib=rb-4.1.0&q=80&w=1080" },
];

export interface TourPackage {
  id: string;
  title: string;
  description: string;
  category: string;
  location: string;
  price: number;
  duration: string;
  maxParticipants: number;
  images: string[];
  vendorId: string;
  vendorName: string;
  approved: boolean;
  rating: number;
  reviewCount: number;
  highlights: string[];
  includes: string[];
  itinerary: string[];
  createdAt: string;
  tourStartDate?: string;
  tourEndDate?: string;
  adminRemark?: string;
  approvalStatus?: "approved" | "rejected" | "pending";
  packageType?: "internal" | "external"; // internal = admin/Indoluxe, external = vendor
  imageUrl?: string; // backward compat alias
  pickupPoints?: string[]; // titik-titik penjemputan yang tersedia
}

export function HomePage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [tours, setTours] = useState<TourPackage[]>([]);
  const [heroIndex, setHeroIndex] = useState(0);
  const [suggestionIndex, setSuggestionIndex] = useState(0);
  const [displayedText, setDisplayedText] = useState("");
  const [isTyping, setIsTyping] = useState(true);
  const typingRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { t } = useLanguage();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [allOverrides, setAllOverrides] = useState<any[]>([]);

  useEffect(() => {
    setAllOverrides(getAllPriceOverrides());
  }, []);

  // Hero image rotation
  useEffect(() => {
    const interval = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % HERO_IMAGES.length);
    }, 1200);
    return () => clearInterval(interval);
  }, []);

  // Typewriter effect for search suggestions
  useEffect(() => {
    const currentSuggestion = SEARCH_SUGGESTIONS[suggestionIndex];

    if (isTyping) {
      if (displayedText.length < currentSuggestion.length) {
        typingRef.current = setTimeout(() => {
          setDisplayedText(currentSuggestion.slice(0, displayedText.length + 1));
        }, 60);
      } else {
        // Pause at full text, then start erasing
        typingRef.current = setTimeout(() => setIsTyping(false), 2000);
      }
    } else {
      if (displayedText.length > 0) {
        typingRef.current = setTimeout(() => {
          setDisplayedText(displayedText.slice(0, -1));
        }, 30);
      } else {
        // Move to next suggestion and start typing
        setSuggestionIndex((prev) => (prev + 1) % SEARCH_SUGGESTIONS.length);
        setIsTyping(true);
      }
    }

    return () => {
      if (typingRef.current) clearTimeout(typingRef.current);
    };
  }, [displayedText, isTyping, suggestionIndex]);

  useEffect(() => {
    async function fetchTours() {
      let data: TourPackage[] = [];
      try {
        const q = query(collection(db, "tours"), where("approved", "==", true), orderBy("createdAt", "desc"), limit(8));
        const snap = await getDocs(q);
        data = snap.docs.map((d) => ({ id: d.id, ...d.data() } as TourPackage));
      } catch { /* Firestore failed */ }

      // Merge with localStorage fallback
      if (data.length === 0) {
        try {
          const local: TourPackage[] = JSON.parse(localStorage.getItem("iluxe_tours") || "[]");
          const approvedLocal = local.filter((t) => t.approved);
          if (approvedLocal.length > 0) {
            const seen = new Set(data.map((t) => t.id));
            for (const t of approvedLocal) { if (!seen.has(t.id)) { data.push(t); seen.add(t.id); } }
          }
        } catch {}
      }

      setTours(data.length > 0 ? data.slice(0, 8) : []);
    }
    fetchTours();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
  };

  const displayTours = tours.length > 0 ? tours : SAMPLE_TOURS;

  return (
    <div>
      {/* Hero Section */}
      <section className="relative h-[calc(100vh-64px)] overflow-hidden">
        {HERO_IMAGES.map((img, i) => (
          <div
            key={i}
            className="absolute inset-0 transition-opacity duration-1000"
            style={{ opacity: heroIndex === i ? 1 : 0 }}
          >
            <ImageWithFallback
              src={img}
              alt="Hero"
              className="w-full h-full object-cover"
            />
          </div>
        ))}
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/40 to-black/70" />
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4 -translate-y-[8%] md:translate-y-0">
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-4xl md:text-6xl text-white mb-4 drop-shadow-lg"
          >
            {t("home.heroTitle1")} <span className="text-amber-400">{t("home.heroTitle2")}</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="text-lg md:text-xl text-gray-200 mb-8 max-w-2xl"
          >
            {t("home.heroSubtitle")}
          </motion.p>

          {/* Search Bar */}
          <motion.form
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            onSubmit={handleSearch}
            className="w-full max-w-2xl"
          >
            <div className="flex bg-white/20 backdrop-blur-xl border border-white/30 rounded-full overflow-hidden shadow-2xl">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full px-4 sm:px-6 py-3 sm:py-4 bg-transparent text-white outline-none relative z-10"
                />
                {!searchQuery && (
                  <div className="absolute inset-0 flex items-center px-4 sm:px-6 pointer-events-none">
                    <span className="text-white/60">
                      {t("home.searchPrefix")} &quot;{displayedText}<span className="animate-pulse">|</span>&quot;
                    </span>
                  </div>
                )}
              </div>
              <button
                type="submit"
                className="bg-amber-500 hover:bg-amber-600 text-white px-4 sm:px-8 py-3 sm:py-4 flex items-center gap-2 transition shrink-0"
              >
                <Search className="w-5 h-5" /> <span className="hidden sm:inline">{t("home.searchBtn")}</span>
              </button>
            </div>
          </motion.form>
        </div>
      </section>

      {/* Categories Section */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl text-gray-900 mb-3">{t("home.categoriesTitle")}</h2>
            <p className="text-gray-600">{t("home.categoriesSubtitle")}</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
            {CATEGORIES.map((cat, i) => (
              <motion.div
                key={cat.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                viewport={{ once: true }}
              >
                <Link
                  to={`/search?category=${encodeURIComponent(cat.name)}`}
                  className="group block text-center"
                >
                  <div className="relative overflow-hidden rounded-2xl aspect-square mb-3">
                    <ImageWithFallback
                      src={cat.image}
                      alt={cat.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-black/30 group-hover:bg-black/20 transition" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <cat.icon className="w-8 h-8 text-white drop-shadow-lg" />
                    </div>
                  </div>
                  <h3 className="text-sm text-gray-800 group-hover:text-amber-600 transition">{cat.name}</h3>
                  <p className="text-xs text-gray-500">{t(cat.descKey)}</p>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Tours */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-between mb-10">
            <div>
              <h2 className="text-3xl text-gray-900 mb-2">{t("home.popularTitle")}</h2>
              <p className="text-gray-600">{t("home.popularSubtitle")}</p>
            </div>
            <Link
              to="/search"
              className="hidden md:flex items-center gap-2 text-amber-600 hover:text-amber-700 transition"
            >
              {t("home.viewAll")} <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6">
            {displayTours.slice(0, 8).map((tour, i) => {
              const today = new Date().toISOString().split("T")[0];
              const activeOverride = getActiveOverride(tour.id, today);
              const activePrice = activeOverride ? activeOverride.newPrice : tour.price;

              return (
              <motion.div
                key={tour.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                viewport={{ once: true }}
              >
                <Link to={`/tour/${tour.id}`} className="group block">
                  <div className="bg-white rounded-xl md:rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition-shadow relative">
                    {activeOverride && (
                      <div className="absolute top-2 md:top-3 left-2 md:left-3 z-20 flex flex-col gap-1">
                        <span className="bg-red-500 text-white text-[9px] md:text-[10px] font-bold px-2 py-0.5 rounded-full shadow-lg">
                          PROMO
                        </span>
                      </div>
                    )}
                    <div className="relative overflow-hidden aspect-[4/3]">
                      <ImageWithFallback
                        src={tour.images?.[0] || tour.imageUrl || CATEGORIES[0].image}
                        alt={tour.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute bottom-2 md:bottom-3 left-2 md:left-3">
                        <span className="bg-amber-500 text-white text-[10px] md:text-xs px-2 md:px-3 py-0.5 md:py-1 rounded-full shadow-md">{tour.category}</span>
                      </div>
                      <div className="absolute top-2 md:top-3 right-2 md:right-3">
                        <button
                          onClick={(e) => toggleWishlist(tour, e)}
                          className={`p-1.5 md:p-2 rounded-full transition ${
                            isWishlisted(tour.id)
                              ? "bg-red-500 hover:bg-red-600 shadow-md"
                              : "bg-white/80 hover:bg-white shadow-sm"
                          }`}
                        >
                          <Heart
                            className={`w-3.5 h-3.5 md:w-4 md:h-4 transition ${
                              isWishlisted(tour.id)
                                ? "fill-white text-white"
                                : "text-gray-600"
                            }`}
                          />
                        </button>
                      </div>
                    </div>
                    <div className="p-2.5 md:p-4">
                      {activeOverride && (
                        <div className="mb-2 flex flex-col gap-1">
                          <span className="inline-block bg-amber-50 text-amber-700 text-[9px] md:text-[10px] font-medium px-2 py-0.5 rounded border border-amber-100 italic">
                            {activeOverride.vendorNote}
                          </span>
                          <span className="text-[8px] md:text-[9px] text-gray-400 font-medium ml-1">
                            Berlaku: {activeOverride.startDate} s/d {activeOverride.endDate}
                          </span>
                        </div>
                      )}
                      
                      <div className="flex items-center gap-1 text-amber-500 mb-0.5 md:mb-1">
                        <Star className="w-3.5 h-3.5 md:w-4 md:h-4 fill-amber-500" />
                        <span className="text-xs md:text-sm font-bold">{tour.rating || 4.8}</span>
                        <span className="text-gray-400 text-[10px] md:text-xs">({tour.reviewCount || 42})</span>
                      </div>
                      <h3 className="text-gray-900 text-xs md:text-base font-semibold mb-0.5 md:mb-1 line-clamp-2 group-hover:text-amber-600 transition min-h-[2.5rem] md:min-h-[3rem]">
                        {tour.title}
                      </h3>
                      <div className="flex items-center gap-1 text-gray-500 text-[10px] md:text-sm mb-1.5 md:mb-3">
                        <MapPin className="w-3 h-3 shrink-0" /> <span className="truncate">{tour.location}</span>
                      </div>
                      <div className="flex flex-col md:flex-row md:items-center md:justify-between pt-2 border-t border-gray-50">
                        <div className="flex flex-col">
                          {activeOverride && (
                            <span className="text-gray-400 text-[10px] md:text-xs line-through">
                              Rp {tour.price.toLocaleString("id-ID")}
                            </span>
                          )}
                          <div>
                            <span className="text-amber-600 text-sm md:text-lg font-bold">
                              Rp {activePrice.toLocaleString("id-ID")}
                            </span>
                            <span className="text-gray-400 text-[9px] md:text-xs"> /{t("home.perPerson")}</span>
                          </div>
                        </div>
                        <span className="text-[9px] md:text-xs text-gray-500 hidden md:inline bg-gray-50 px-2 py-1 rounded">{tour.duration}</span>
                      </div>
                    </div>
                  </div>
                </Link>
              </motion.div>
              );
            })}
          </div>
          <div className="text-center mt-8 md:hidden">
            <Link
              to="/search"
              className="inline-flex items-center gap-2 bg-amber-500 text-white px-6 py-3 rounded-full hover:bg-amber-600 transition"
            >
              {t("home.viewAllTours")} <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Extra Sections: Promo, Destinations, Traveler, Info, Benefits, Explore */}
      <HomeExtraSections />
    </div>
  );
}

const SAMPLE_TOURS: TourPackage[] = [
  {
    id: "sample-1",
    title: "Open Trip Labuan Bajo & Komodo Island 3D2N",
    description: "Jelajahi keindahan Labuan Bajo dan Pulau Komodo dalam perjalanan 3 hari 2 malam yang tak terlupakan.",
    category: "Open Trip",
    location: "Labuan Bajo, NTT",
    price: 3500000,
    duration: "3 Hari 2 Malam",
    maxParticipants: 15,
    images: [
      "https://images.unsplash.com/photo-1694271486260-1a1859d4c745?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxLb21vZG8lMjBpc2xhbmQlMjBhZHZlbnR1cmUlMjBoa2ltaW5n8ZW58MXx8fHwxNzcyMDM1NTUzfDA&ixlib=rb-4.1.0&q=80&w=1080",
      "https://images.unsplash.com/photo-1724227106989-b862915c9514?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxLb21vZG8lMjBpc2xhbmQlMjBwaW5rJTIwYmVhY2glMjBJbmRvbmVzaWElMjBhZXJpYWx8ZW58MXx8fHwxNzcyMDg2NzEzfDA&ixlib=rb-4.1.0&q=80&w=1080",
      "https://images.unsplash.com/photo-1580844946486-f08607088f08?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxLb21vZG8lMjBkcmFnb24lMjBsaXphcmQlMjBJbmRvbmVzaWF8ZW58MXx8fHwxNzcyMDg2NzE0fDA&ixlib=rb-4.1.0&q=80&w=1080",
      "https://images.unsplash.com/photo-1597822759119-98ac55426359?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxMYWJ1YW4lMjBCYWpvJTIwc3Vuc2V0JTIwc2FpbGluZyUyMGJvYXQlMjBzZWF8ZW58MXx8fHwxNzcyMDg2NzI3fDA&ixlib=rb-4.1.0&q=80&w=1080",
      "https://images.unsplash.com/photo-1770535849160-bcf1a18d1edf?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx0cm9waWNhbCUyMGlzbGFuZCUyMHJlZWYlMjBzbm9ya2VsaW5nJTIwZmlzaCUyMHVuZGVyd2F0ZXJ8ZW58MXx8fHwxNzcyMDg2OTEwfDA&ixlib=rb-4.1.0&q=80&w=1080",
    ],
    vendorId: "v1", vendorName: "Komodo Explorer", approved: true, rating: 4.8, reviewCount: 124,
    highlights: ["Pulau Komodo", "Snorkeling", "Pink Beach", "Sunset Sailing"],
    includes: ["Kapal phinisi", "Meals 3x sehari", "Snorkeling gear", "Guide lokal"],
    itinerary: ["Day 1: Labuan Bajo - Rinca Island", "Day 2: Komodo Island - Pink Beach", "Day 3: Manta Point - Labuan Bajo"],
    createdAt: "2026-01-15",
    tourStartDate: "2026-03-05", tourEndDate: "2026-03-07",
    pickupPoints: ["Bandara Komodo (LBJ) - Terminal Kedatangan", "Pelabuhan Labuan Bajo - Dermaga Utama", "Hotel Jayakarta Labuan Bajo - Lobby", "Hotel Bintang Flores - Depan Resepsionis"],
  },
  {
    id: "sample-2",
    title: "Private Tour Bali Cultural Experience 2D1N",
    description: "Nikmati pengalaman budaya Bali yang autentik dengan private tour eksklusif.",
    category: "Private Tour",
    location: "Bali",
    price: 2800000,
    duration: "2 Hari 1 Malam",
    maxParticipants: 6,
    images: [
      "https://images.unsplash.com/photo-1594805938422-b330ad42a7bb?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxCYWxpJTIwdHJvcGljYWwlMjBiZWFjaCUyMGx1eHVyeSUyMHJlc29ydHxlbnwxfHx8fDE3NzIwMzU1NTJ8MA&ixlib=rb-4.1.0&q=80&w=1080",
      "https://images.unsplash.com/photo-1554689021-c9e70753d301?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxCYWxpJTIwVWJ1ZCUyMHJpY2UlMjB0ZXJyYWNlcyUyMFRlZ2FsbGFuYW5nfGVufDF8fHx8MTc3MjA4NjcxNHww&ixlib=rb-4.1.0&q=80&w=1080",
      "https://images.unsplash.com/photo-1720728659932-0233fb9b6616?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxCYWxpJTIwdGVtcGxlJTIwVWx1d2F0dSUyMHN1bnNldHxlbnwxfHx8fDE3NzIwODY3MTV8MA&ixlib=rb-4.1.0&q=80&w=1080",
      "https://images.unsplash.com/photo-1559628233-100c798642d4?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxCYWxpJTIwcmljZSUyMHRlcnJhY2UlMjBUZWdhbGxhbGFuZyUyMHN1bnJpc2V8ZW58MXx8fHwxNzcyMDg2OTAzfDA&ixlib=rb-4.1.0&q=80&w=1080",
      "https://images.unsplash.com/photo-1664918706173-6349ca225dd0?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxCYWxpJTIwVWx1d2F0dSUyMHRlbXBsZSUyMGNsaWZmJTIwb2NlYW4lMjBzdW5zZXR8ZW58MXx8fHwxNzcyMDg2OTEwfDA&ixlib=rb-4.1.0&q=80&w=1080",
    ],
    vendorId: "v2", vendorName: "Bali Luxe Tours", approved: true, rating: 4.9, reviewCount: 89,
    highlights: ["Tegallalang", "Tirta Empul", "Ubud Market", "Kecak Dance"],
    includes: ["Private car + driver", "Hotel 4-star", "Breakfast", "Entrance ticket"],
    itinerary: ["Day 1: Ubud - Tegallalang - Tirta Empul", "Day 2: Uluwatu Temple - Kecak Dance"],
    createdAt: "2026-01-20",
    tourStartDate: "2026-03-12", tourEndDate: "2026-03-13",
    pickupPoints: ["Bandara Ngurah Rai Bali - Pintu Kedatangan", "Hotel Kuta area - Lobby", "Hotel Seminyak area - Lobby", "Hotel Ubud area - Lobby", "Pelabuhan Padang Bai"],
  },
  {
    id: "sample-3",
    title: "Hiking Mount Bromo Sunrise Adventure",
    description: "Saksikan sunrise spektakuler dari puncak Gunung Bromo.",
    category: "Hiking / Camping",
    location: "Bromo, Jawa Timur",
    price: 1200000,
    duration: "1 Hari",
    maxParticipants: 20,
    images: [
      "https://images.unsplash.com/photo-1559628233-e9287b161a30?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxNb3VudCUyMEJyb21vJTIwc3VucmlzZSUyMHZvbGNhbm8lMjBKYXZhfGVufDF8fHx8MTc3MjAzNTU1M3ww&ixlib=rb-4.1.0&q=80&w=1080",
      "https://images.unsplash.com/photo-1620339478629-7f0a3fac877d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxNb3VudCUyMEJyb21vJTIwY3JhdGVyJTIwdm9sY2FubyUyMHNtb2tlJTIwSmF2YXxlbnwxfHx8fDE3NzIwODY3MTV8MA&ixlib=rb-4.1.0&q=80&w=1080",
      "https://images.unsplash.com/photo-1718886723864-9ef3be5cfc60?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxCcm9tbyUyMHNlYSUyMG9mJTIwc2FuZCUyMHNhdmFubmElMjBwYW5vcmFtYXxlbnwxfHx8fDE3NzIwODY3MTZ8MA&ixlib=rb-4.1.0&q=80&w=1080",
      "https://images.unsplash.com/photo-1642499429179-8fde64e1bc11?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx2b2xjYW5vJTIwZXJ1cHRpb24lMjBzbW9rZSUyMG1vdW50YWluJTIwSmF2YXxlbnwxfHx8fDE3NzIwODY3MjN8MA&ixlib=rb-4.1.0&q=80&w=1080",
      "https://images.unsplash.com/photo-1722080768101-67d7e9a4d6b5?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxCcm9tbyUyMHZvbGNhbm8lMjBlcnVwdGlvbiUyMGNyYXRlciUyMHNtb2tlJTIwc3VucmlzZXxlbnwxfHx8fDE3NzIwODY5MTB8MA&ixlib=rb-4.1.0&q=80&w=1080",
    ],
    vendorId: "v1", vendorName: "Java Adventure", approved: true, rating: 4.7, reviewCount: 210,
    highlights: ["Sunrise view", "Sea of sand", "Bromo crater", "Savanna"],
    includes: ["Jeep 4x4", "Guide", "Masker", "Breakfast"],
    itinerary: ["02:00 Pick up - 04:00 Penanjakan viewpoint - 06:00 Bromo crater - 09:00 Finish"],
    createdAt: "2026-02-01",
    tourStartDate: "2026-03-08", tourEndDate: "2026-03-08",
    pickupPoints: ["Hotel area Malang Kota", "Hotel area Batu - Malang", "Stasiun Malang Kotabaru", "Stasiun Probolinggo", "Hotel area Probolinggo"],
  },
  {
    id: "sample-4",
    title: "Rafting Sungai Ayung Bali - Full Day",
    description: "Arung jeram seru di Sungai Ayung Bali sepanjang 12km.",
    category: "Rafting",
    location: "Ubud, Bali",
    price: 850000,
    duration: "1 Hari",
    maxParticipants: 10,
    images: [
      "https://images.unsplash.com/photo-1711024069413-d3b1bb99cfaf?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx3aGl0ZSUyMHdhdGVyJTIwcmFmdGluZyUyMGFkdmVudHVyZSUyMEluZG9uZXNpYXxlbnwxfHx8fDE3NzIwMzU1NTN8MA&ixlib=rb-4.1.0&q=80&w=1080",
      "https://images.unsplash.com/photo-1643215721864-cd4c354ac298?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx3aGl0ZSUyMHdhdGVyJTIwcmFmdGluZyUyMHJpdmVyJTIwdHJvcGljYWwlMjBJbmRvbmVzaWF8ZW58MXx8fHwxNzcyMDg2NzE3fDA&ixlib=rb-4.1.0&q=80&w=1080",
      "https://images.unsplash.com/photo-1561271484-3a69b8e31344?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxCYWxpJTIwcmFmdGluZyUyMHdhdGVyZmFsbCUyMHRyb3BpY2FsJTIwanVuZ2xlfGVufDF8fHx8MTc3MjA4NjcyMXww&ixlib=rb-4.1.0&q=80&w=1080",
      "https://images.unsplash.com/photo-1757209152148-e1fc8140fab7?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxyaXZlciUyMHJhZnRpbmclMjB3aGl0ZSUyMHdhdGVyJTIwcmFwaWRzJTIwdHJvcGljYWx8ZW58MXx8fHwxNzcyMDg2OTA0fDA&ixlib=rb-4.1.0&q=80&w=1080",
      "https://images.unsplash.com/photo-1559628233-100c798642d4?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxCYWxpJTIwcmljZSUyMHRlcnJhY2UlMjBUZWdhbGxhbGFuZyUyMHN1bnJpc2V8ZW58MXx8fHwxNzcyMDg2OTAzfDA&ixlib=rb-4.1.0&q=80&w=1080",
    ],
    vendorId: "v3", vendorName: "Bali Raft", approved: true, rating: 4.6, reviewCount: 156,
    highlights: ["12km track", "Waterfall view", "Lunch included", "Photo & video"],
    includes: ["Equipment lengkap", "Guide profesional", "Lunch buffet", "Insurance"],
    itinerary: ["08:00 Pick up - 09:00 Briefing - 09:30 Start rafting - 12:00 Lunch - 13:00 Finish"],
    createdAt: "2026-02-05",
    tourStartDate: "2026-03-15", tourEndDate: "2026-03-15",
    pickupPoints: ["Hotel area Kuta / Legian", "Hotel area Seminyak / Oberoi", "Hotel area Ubud", "Hotel area Sanur", "Hotel area Nusa Dua"],
  },
  {
    id: "sample-5",
    title: "Snorkeling Raja Ampat Premium 4D3N",
    description: "Eksplorasi surga bawah laut Raja Ampat dengan snorkeling dan diving.",
    category: "Snorkeling / Diving",
    location: "Raja Ampat, Papua",
    price: 8500000,
    duration: "4 Hari 3 Malam",
    maxParticipants: 8,
    images: [
      "https://images.unsplash.com/photo-1696855179868-9c40f02b4706?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxSYWphJTIwQW1wYXQlMjBkaXZpbmclMjB1bmRlcndhdGVyJTIwY29yYWx8ZW58MXx8fHwxNzcyMDM1NTUyfDA&ixlib=rb-4.1.0&q=80&w=1080",
      "https://images.unsplash.com/photo-1637060547629-9ce13edceb9f?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxSYWphJTIwQW1wYXQlMjBrYXJzdCUyMGlzbGFuZHMlMjBhZXJpYWwlMjB2aWV3JTIwUGFwdWF8ZW58MXx8fHwxNzcyMDg2NzIxfDA&ixlib=rb-4.1.0&q=80&w=1080",
      "https://images.unsplash.com/photo-1745917784534-e5d66fe5d351?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxSYWphJTIwQW1wYXQlMjBjb2xvcmZ1bCUyMHRyb3BpY2FsJTIwZmlzaCUyMHJlZWYlMjBzbm9ya2VsaW5nfGVufDF8fHx8MTc3MjA4NjcyMnww&ixlib=rb-4.1.0&q=80&w=1080",
      "https://images.unsplash.com/photo-1724258190817-387e7f4b6d92?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxSYWphJTIwQW1wYXQlMjBrYXJzdCUyMGlzbGFuZCUyMHN1bnNldCUyMFBhcHVhfGVufDF8fHx8MTc3MjA4NjkwNXww&ixlib=rb-4.1.0&q=80&w=1080",
      "https://images.unsplash.com/photo-1770535849160-bcf1a18d1edf?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx0cm9waWNhbCUyMGlzbGFuZCUyMHJlZWYlMjBzbm9ya2VsaW5nJTIwZmlzaCUyMHVuZGVyd2F0ZXJ8ZW58MXx8fHwxNzcyMDg2OTEwfDA&ixlib=rb-4.1.0&q=80&w=1080",
    ],
    vendorId: "v4", vendorName: "Raja Ampat Dive", approved: true, rating: 5.0, reviewCount: 45,
    highlights: ["Manta Sandy", "Cape Kri", "Wayag viewpoint", "Pristine reef"],
    includes: ["Speedboat", "Homestay", "3 meals/day", "Snorkeling gear", "Guide"],
    itinerary: ["Day 1: Sorong - Waisai", "Day 2: Pianemo - Wayag", "Day 3: Cape Kri - Manta Sandy", "Day 4: Return"],
    createdAt: "2026-02-10",
    tourStartDate: "2026-04-03", tourEndDate: "2026-04-06",
    pickupPoints: [
      "Bandara DEO Sorong - Terminal Kedatangan",
      "Pelabuhan Sorong - Gate Penumpang",
      "Hotel area Sorong Kota - Lobby",
      "Hotel Swissbelhotel Sorong - Depan Resepsionis",
    ],
  },
  {
    id: "sample-6",
    title: "Jeep Adventure Merapi Lava Tour",
    description: "Jelajahi jalur lava Gunung Merapi dengan jeep 4x4.",
    category: "Jeep Adventure",
    location: "Yogyakarta",
    price: 450000,
    duration: "3 Jam",
    maxParticipants: 4,
    images: [
      "https://images.unsplash.com/photo-1759741753063-a3d126020677?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxqZWVwJTIwYWR2ZW50dXJlJTIwb2Zmcm9hZCUyMHZvbGNhbm98ZW58MXx8fHwxNzcyMDM1NTUzfDA&ixlib=rb-4.1.0&q=80&w=1080",
      "https://images.unsplash.com/photo-1704287824391-b3bc1e04ea33?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxNZXJhcGklMjB2b2xjYW5vJTIwamVlcCUyMG9mZnJvYWQlMjBsYXZhJTIwdG91ciUyMFlvZ3lha2FydGF8ZW58MXx8fHwxNzcyMDg2NzIzfDA&ixlib=rb-4.1.0&q=80&w=1080",
      "https://images.unsplash.com/photo-1642499429179-8fde64e1bc11?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx2b2xjYW5vJTIwZXJ1cHRpb24lMjBzbW9rZSUyMG1vdW50YWluJTIwSmF2YXxlbnwxfHx8fDE3NzIwODY3MjN8MA&ixlib=rb-4.1.0&q=80&w=1080",
      "https://images.unsplash.com/photo-1718886723864-9ef3be5cfc60?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxCcm9tbyUyMHNlYSUyMG9mJTIwc2FuZCUyMHNhdmFubmElMjBwYW5vcmFtYXxlbnwxfHx8fDE3NzIwODY3MTZ8MA&ixlib=rb-4.1.0&q=80&w=1080",
      "https://images.unsplash.com/photo-1722080768101-67d7e9a4d6b5?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxCcm9tbyUyMHZvbGNhbm8lMjBlcnVwdGlvbiUyMGNyYXRlciUyMHNtb2tlJTIwc3VucmlzZXxlbnwxfHx8fDE3NzIwODY5MTB8MA&ixlib=rb-4.1.0&q=80&w=1080",
    ],
    vendorId: "v5", vendorName: "Merapi Jeep", approved: true, rating: 4.5, reviewCount: 320,
    highlights: ["Lava trail", "Bunker Kaliadem", "Mini museum", "Sungai Gendol"],
    includes: ["Jeep 4x4", "Driver", "Masker", "Air mineral"],
    itinerary: ["Pick up - Bunker Kaliadem - Mini Museum - Sungai Gendol - Finish"],
    createdAt: "2026-02-12",
    tourStartDate: "2026-03-09", tourEndDate: "2026-03-09",
    pickupPoints: [
      "Hotel area Malioboro / Yogyakarta Kota",
      "Stasiun Tugu Yogyakarta - Pintu Utara",
      "Stasiun Lempuyangan Yogyakarta",
      "Hotel area Kaliurang / Sleman",
      "Hotel area Sleman / Ringroad Utara",
    ],
  },
  {
    id: "sample-7",
    title: "Local Experience: Belajar Batik di Solo",
    description: "Pelajari seni membatik tradisional langsung dari pengrajin batik di Solo.",
    category: "Local Experience",
    location: "Solo, Jawa Tengah",
    price: 350000,
    duration: "4 Jam",
    maxParticipants: 10,
    images: [
      "https://images.unsplash.com/photo-1769485016794-03c4834c02d9?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxJbmRvbmVzaWFuJTIwbG9jYWwlMjBjdWx0dXJlJTIwdHJhZGl0aW9uYWwlMjBtYXJrZXR8ZW58MXx8fHwxNzcyMDM1NTUzfDA&ixlib=rb-4.1.0&q=80&w=1080",
      "https://images.unsplash.com/photo-1592651705696-32857d2153ac?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxTb2xvJTIwWW9neWFrYXJ0YSUyMGJhdGlrJTIwbWFya2V0JTIwdHJhZGl0aW9uYWwlMjBKYXZhfGVufDF8fHx8MTc3MjA4NjcyNHww&ixlib=rb-4.1.0&q=80&w=1080",
      "https://images.unsplash.com/photo-1762111067807-92e7a0f8d931?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxJbmRvbmVzaWFuJTIwdHJhZGl0aW9uYWwlMjBiYXRpayUyMGR5ZWluZyUyMGZhYnJpY3xlbnwxfHx8fDE3NzIwODY3Mjd8MA&ixlib=rb-4.1.0&q=80&w=1080",
      "https://images.unsplash.com/photo-1759655058313-3f29dbf686ff?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxJbmRvbmVzaWFuJTIwYmF0aWslMjBmYWJyaWMlMjB0cmFkaXRpb25hbCUyMGNyYWZ0JTIwd29ya3Nob3B8ZW58MXx8fHwxNzcyMDg2OTA1fDA&ixlib=rb-4.1.0&q=80&w=1080",
      "https://images.unsplash.com/photo-1664918706173-6349ca225dd0?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxCYWxpJTIwVWx1d2F0dSUyMHRlbXBsZSUyMGNsaWZmJTIwb2NlYW4lMjBzdW5zZXR8ZW58MXx8fHwxNzcyMDg2OTEwfDA&ixlib=rb-4.1.0&q=80&w=1080",
    ],
    vendorId: "v6", vendorName: "Solo Cultural", approved: true, rating: 4.9, reviewCount: 67,
    highlights: ["Hands-on batik", "Take home result", "Tea break", "Local lunch"],
    includes: ["Material batik", "Instruktur", "Snack & tea", "Lunch tradisional"],
    itinerary: ["09:00 Intro batik - 10:00 Praktik - 12:00 Lunch - 13:00 Finishing"],
    createdAt: "2026-02-15",
    tourStartDate: "2026-03-20", tourEndDate: "2026-03-20",
    pickupPoints: [
      "Hotel area Solo Kota / Gladag",
      "Stasiun Solo Balapan - Pintu Utama",
      "Stasiun Purwosari Solo",
      "Hotel Lor In Solo - Lobby",
      "Terminal Tirtonadi Solo",
    ],
  },
  {
    id: "sample-8",
    title: "Camping Glamping Pangalengan 2D1N",
    description: "Glamping mewah di Pangalengan dengan pemandangan perkebunan teh.",
    category: "Hiking / Camping",
    location: "Pangalengan, Bandung",
    price: 1500000,
    duration: "2 Hari 1 Malam",
    maxParticipants: 12,
    images: [
      "https://images.unsplash.com/photo-1607672390383-aa666b4761ea?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjYW1waW5nJTIwbW91bnRhaW4lMjB0ZW50JTIwbmF0dXJlfGVufDF8fHx8MTc3MjAzNTU1M3ww&ixlib=rb-4.1.0&q=80&w=1080",
      "https://images.unsplash.com/photo-1771959257701-db78756ed896?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxnbGFtcGluZyUyMGx1eHVyeSUyMHRlbnQlMjBmaXJlJTIwbmlnaHQlMjBvdXRkb29yfGVufDF8fHx8MTc3MjA4NjkwOHww&ixlib=rb-4.1.0&q=80&w=1080",
      "https://images.unsplash.com/photo-1559628233-100c798642d4?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxCYWxpJTIwcmljZSUyMHRlcnJhY2UlMjBUZWdhbGxhbGFuZyUyMHN1bnJpc2V8ZW58MXx8fHwxNzcyMDg2OTAzfDA&ixlib=rb-4.1.0&q=80&w=1080",
      "https://images.unsplash.com/photo-1718886723864-9ef3be5cfc60?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxCcm9tbyUyMHNlYSUyMG9mJTIwc2FuZCUyMHNhdmFubmElMjBwYW5vcmFtYXxlbnwxfHx8fDE3NzIwODY3MTZ8MA&ixlib=rb-4.1.0&q=80&w=1080",
      "https://images.unsplash.com/photo-1664918706173-6349ca225dd0?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxCYWxpJTIwVWx1d2F0dSUyMHRlbXBsZSUyMGNsaWZmJTIwb2NlYW4lMjBzdW5zZXR8ZW58MXx8fHwxNzcyMDg2OTEwfDA&ixlib=rb-4.1.0&q=80&w=1080",
    ],
    vendorId: "v7", vendorName: "Glamping Indonesia", approved: true, rating: 4.8, reviewCount: 98,
    highlights: ["Glamping tent", "BBQ dinner", "Lake view", "Bonfire"],
    includes: ["Tent fully furnished", "BBQ dinner", "Breakfast", "Bonfire kit"],
    itinerary: ["Day 1: Check-in 14:00 - Free explore - BBQ 19:00", "Day 2: Breakfast - Situ Cileunca - Checkout 12:00"],
    createdAt: "2026-02-18",
    tourStartDate: "2026-03-22", tourEndDate: "2026-03-23",
    pickupPoints: [
      "Hotel area Bandung Kota / Asia Afrika",
      "Stasiun Bandung - Pintu Utama",
      "Terminal Leuwipanjang Bandung",
      "Hotel area Dago / ITB Bandung",
      "Rest Area Tol Soroja KM 11",
    ],
  },
];

export { SAMPLE_TOURS };