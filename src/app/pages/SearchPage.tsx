import React, { useEffect, useState, useRef } from "react";
import { Link, useSearchParams, useNavigate } from "react-router";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "../lib/firebase";
import { SAMPLE_TOURS, TourPackage } from "./HomePage";
import { ImageWithFallback } from "../components/figma/ImageWithFallback";
import { useLanguage } from "../context/LanguageContext";
import { useWishlist } from "../context/WishlistContext";
import {
  Search, Star, MapPin, Heart, X, SlidersHorizontal,
  Compass, ArrowLeft, Home, ChevronDown, RotateCcw,
} from "lucide-react";
import { getActiveOverride } from "../lib/priceOverrides";

const CATEGORIES = [
  "Open Trip",
  "Private Tour",
  "Hiking / Camping",
  "Rafting",
  "Snorkeling / Diving",
  "Jeep Adventure",
  "Local Experience",
];

const SORT_OPTIONS = [
  { labelKey: "search.sortNewest", value: "newest" },
  { labelKey: "search.sortPriceAsc", value: "price_asc" },
  { labelKey: "search.sortPriceDesc", value: "price_desc" },
  { labelKey: "search.sortRating", value: "rating" },
  { labelKey: "search.sortPopular", value: "popular" },
];

const SEARCH_SUGGESTIONS = [
  "Labuan Bajo & Komodo Island",
  "Bromo Sunrise Adventure",
  "Raja Ampat Snorkeling",
  "Bali Cultural Experience",
  "Rafting Sungai Ayung",
  "Nusa Penida Day Trip",
  "Merapi Lava Tour Jogja",
  "Tana Toraja Expedition",
  "Kawah Ijen Blue Fire",
  "Borobudur Sunrise Tour",
];

const MAX_PRICE = 15000000; // 15 juta — cukup untuk cover semua sample tours

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [tours, setTours] = useState<TourPackage[]>([]);
  const [filtered, setFiltered] = useState<TourPackage[]>([]);
  const [searchQuery, setSearchQuery] = useState(searchParams.get("q") || "");
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get("category") || "");
  const [sortBy, setSortBy] = useState("newest");
  const [priceMax, setPriceMax] = useState(MAX_PRICE);
  const [minRating, setMinRating] = useState(0);
  const [showFilters, setShowFilters] = useState(false);
  const { isWishlisted, toggleWishlist } = useWishlist();

  // Sync state when URL params change
  useEffect(() => {
    setSearchQuery(searchParams.get("q") || "");
    setSelectedCategory(searchParams.get("category") || "");
  }, [searchParams]);

  // Typewriter state
  const [suggestionIndex, setSuggestionIndex] = useState(0);
  const [displayedText, setDisplayedText] = useState("");
  const [isTyping, setIsTyping] = useState(true);
  const typingRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (searchQuery) return;
    const currentSuggestion = SEARCH_SUGGESTIONS[suggestionIndex];
    if (isTyping) {
      if (displayedText.length < currentSuggestion.length) {
        typingRef.current = setTimeout(() => setDisplayedText(currentSuggestion.slice(0, displayedText.length + 1)), 60);
      } else {
        typingRef.current = setTimeout(() => setIsTyping(false), 2000);
      }
    } else {
      if (displayedText.length > 0) {
        typingRef.current = setTimeout(() => setDisplayedText(displayedText.slice(0, -1)), 30);
      } else {
        setSuggestionIndex((prev) => (prev + 1) % SEARCH_SUGGESTIONS.length);
        setIsTyping(true);
      }
    }
    return () => { if (typingRef.current) clearTimeout(typingRef.current); };
  }, [displayedText, isTyping, suggestionIndex, searchQuery]);

  useEffect(() => {
    async function fetchTours() {
      let data: TourPackage[] = [];
      try {
        const q = query(collection(db, "tours"), where("approved", "==", true));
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

      setTours(data.length > 0 ? data : SAMPLE_TOURS);
    }
    fetchTours();
  }, []);

  // Apply all filters + sort
  useEffect(() => {
    let result = [...tours];

    if (selectedCategory) result = result.filter((t) => t.category === selectedCategory);

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.location.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
      );
    }

    result = result.filter((t) => t.price <= priceMax);

    if (minRating > 0) result = result.filter((t) => t.rating >= minRating);

    switch (sortBy) {
      case "price_asc": result.sort((a, b) => a.price - b.price); break;
      case "price_desc": result.sort((a, b) => b.price - a.price); break;
      case "rating": result.sort((a, b) => b.rating - a.rating); break;
      case "popular": result.sort((a, b) => b.reviewCount - a.reviewCount); break;
      default: result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    setFiltered(result);
  }, [tours, selectedCategory, searchQuery, sortBy, priceMax, minRating]);

  // Count active filters (excluding sort)
  const activeFilterCount = [
    selectedCategory !== "",
    priceMax < MAX_PRICE,
    minRating > 0,
  ].filter(Boolean).length;

  const resetFilters = () => {
    setSelectedCategory("");
    setPriceMax(MAX_PRICE);
    setMinRating(0);
    setSortBy("newest");
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Search Header */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1735094365748-07b16a185749?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxJbmRvbmVzaWElMjB0cm9waWNhbCUyMGJlYWNoJTIwYWVyaWFsJTIwdHVycXVvaXNlfGVufDF8fHx8MTc3MjA0NTk2OHww&ixlib=rb-4.1.0&q=80&w=1080"
            alt=""
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-amber-900/80 via-amber-800/70 to-amber-600/80" />
          <div className="absolute inset-0 bg-gradient-to-r from-orange-600/30 to-yellow-500/20" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 pt-6 pb-12 md:pt-8 md:pb-16">
          <Link to="/" className="inline-flex items-center gap-2 text-white/80 hover:text-white text-sm mb-5 transition group">
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
            <Home className="w-3.5 h-3.5" />
            <span>{t("search.backToHome")}</span>
          </Link>

          <div className="mb-5 md:mb-6">
            <h1 className="text-white text-2xl md:text-4xl mb-1.5 md:mb-2 drop-shadow-lg">{t("search.title")}</h1>
            <p className="text-white/80 text-xs md:text-base">{t("search.subtitle")}</p>
          </div>

          <div className="flex bg-white/15 backdrop-blur-xl border border-white/25 rounded-2xl md:rounded-full overflow-hidden shadow-2xl shadow-black/20 max-w-3xl">
            <div className="flex items-center flex-1 gap-2.5 md:gap-3 px-4 md:px-5 py-3 md:py-4 min-w-0">
              <Search className="w-5 h-5 text-white/70 shrink-0" />
              <div className="relative flex-1 min-w-0">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full outline-none text-white placeholder:text-transparent bg-transparent text-sm md:text-base relative z-10"
                />
                {!searchQuery && (
                  <div className="absolute inset-0 flex items-center pointer-events-none overflow-hidden">
                    <span className="text-white/50 text-sm md:text-base truncate">
                      {displayedText}<span className="animate-pulse">|</span>
                    </span>
                  </div>
                )}
              </div>
              {searchQuery && (
                <button onClick={() => setSearchQuery("")} className="text-white/60 hover:text-white shrink-0">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white px-5 md:px-8 flex items-center gap-2 transition-all shrink-0 rounded-r-2xl md:rounded-r-full">
              <Search className="w-5 h-5" />
              <span className="hidden md:inline">{t("search.searchBtn")}</span>
            </button>
          </div>

          <div className="flex items-center gap-4 md:gap-6 mt-4 md:mt-5 text-white/70 text-xs md:text-sm">
            <span className="flex items-center gap-1.5">
              <Compass className="w-4 h-4" />
              {filtered.length} {t("search.toursFound")}
            </span>
            <span className="hidden md:flex items-center gap-1.5">
              <MapPin className="w-4 h-4" />
              {t("search.multipleDestinations")}
            </span>
          </div>
        </div>

        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 40" fill="none" className="w-full">
            <path d="M0 40V20C240 0 480 0 720 20C960 40 1200 40 1440 20V40H0Z" fill="#f9fafb" />
          </svg>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6 md:py-8">

        {/* ── Top Filter Bar ─────────────────────────────────────── */}
        <div className="flex flex-wrap items-center gap-2 mb-5">

          {/* Filter button — visible on ALL screen sizes */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`relative flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border transition shadow-sm ${
              showFilters || activeFilterCount > 0
                ? "bg-amber-500 text-white border-amber-500"
                : "bg-white text-gray-700 border-gray-200 hover:border-amber-300"
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>{t("search.filter")}</span>
            {activeFilterCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>

          {/* Category quick-pills — desktop */}
          <div className="hidden md:flex flex-wrap gap-1.5">
            <button
              onClick={() => setSelectedCategory("")}
              className={`px-4 py-1.5 rounded-full text-sm transition border ${
                selectedCategory === ""
                  ? "bg-amber-500 text-white border-amber-500"
                  : "bg-white text-gray-600 border-gray-200 hover:border-amber-300 hover:text-amber-600"
              }`}
            >
              {t("search.all")}
            </button>
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(selectedCategory === cat ? "" : cat)}
                className={`px-4 py-1.5 rounded-full text-sm transition border ${
                  selectedCategory === cat
                    ? "bg-amber-500 text-white border-amber-500"
                    : "bg-white text-gray-600 border-gray-200 hover:border-amber-300 hover:text-amber-600"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Result count + Sort */}
          <div className="ml-auto flex items-center gap-2">
            <span className="text-xs md:text-sm text-gray-500 hidden sm:block">
              {filtered.length} {t("search.toursFound")}
            </span>
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="appearance-none bg-white border border-gray-200 rounded-xl px-3 py-2 pr-8 text-xs md:text-sm outline-none hover:border-amber-300 focus:border-amber-400 transition cursor-pointer"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{t(opt.labelKey)}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* ── Filter Panel ───────────────────────────────────────── */}
        {showFilters && (
          <>
            {/* Overlay (mobile) */}
            <div
              className="fixed inset-0 bg-black/30 z-30 md:hidden"
              onClick={() => setShowFilters(false)}
            />

            {/* Panel */}
            <div className={`
              bg-white rounded-2xl shadow-xl border border-gray-100 mb-5 z-40
              md:relative md:block
              fixed bottom-0 left-0 right-0 rounded-t-2xl rounded-b-none md:rounded-2xl
            `}>
              {/* Panel header */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-amber-600" />
                  <span className="text-gray-900 text-sm font-medium">{t("search.filter")}</span>
                  {activeFilterCount > 0 && (
                    <span className="bg-amber-100 text-amber-700 text-xs px-2 py-0.5 rounded-full">
                      {activeFilterCount} aktif
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {activeFilterCount > 0 && (
                    <button
                      onClick={resetFilters}
                      className="flex items-center gap-1 text-xs text-red-400 hover:text-red-600 transition px-2 py-1"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Reset
                    </button>
                  )}
                  <button onClick={() => setShowFilters(false)} className="p-1 hover:bg-gray-100 rounded-lg transition">
                    <X className="w-4 h-4 text-gray-500" />
                  </button>
                </div>
              </div>

              <div className="p-5 space-y-5 max-h-[70vh] md:max-h-none overflow-y-auto">

                {/* Kategori */}
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wide mb-2.5">Kategori</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => setSelectedCategory("")}
                      className={`px-3.5 py-1.5 rounded-full text-xs transition border ${
                        selectedCategory === ""
                          ? "bg-amber-500 text-white border-amber-500"
                          : "bg-gray-50 text-gray-600 border-gray-200 hover:border-amber-300"
                      }`}
                    >
                      Semua
                    </button>
                    {CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setSelectedCategory(selectedCategory === cat ? "" : cat)}
                        className={`px-3.5 py-1.5 rounded-full text-xs transition border ${
                          selectedCategory === cat
                            ? "bg-amber-500 text-white border-amber-500"
                            : "bg-gray-50 text-gray-600 border-gray-200 hover:border-amber-300"
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Harga Maks */}
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <p className="text-xs text-gray-500 uppercase tracking-wide">Harga Maks</p>
                    <span className="text-sm text-amber-600">
                      Rp {priceMax.toLocaleString("id-ID")}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={MAX_PRICE}
                    step={500000}
                    value={priceMax}
                    onChange={(e) => setPriceMax(parseInt(e.target.value))}
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-gray-400 mt-1">
                    <span>Rp 0</span>
                    <span>Rp {MAX_PRICE.toLocaleString("id-ID")}</span>
                  </div>
                </div>

                {/* Rating Minimum */}
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wide mb-2.5">Rating Minimum</p>
                  <div className="flex gap-2">
                    {[0, 3, 3.5, 4, 4.5].map((r) => (
                      <button
                        key={r}
                        onClick={() => setMinRating(r)}
                        className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs border transition ${
                          minRating === r
                            ? "bg-amber-500 text-white border-amber-500"
                            : "bg-gray-50 text-gray-600 border-gray-200 hover:border-amber-300"
                        }`}
                      >
                        {r === 0 ? (
                          "Semua"
                        ) : (
                          <>
                            <Star className="w-3 h-3 fill-current" />
                            {r}+
                          </>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Urutkan */}
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wide mb-2.5">Urutkan</p>
                  <div className="grid grid-cols-2 gap-2">
                    {SORT_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => setSortBy(opt.value)}
                        className={`px-3 py-2 rounded-xl text-xs border transition text-left ${
                          sortBy === opt.value
                            ? "bg-amber-500 text-white border-amber-500"
                            : "bg-gray-50 text-gray-600 border-gray-200 hover:border-amber-300"
                        }`}
                      >
                        {t(opt.labelKey)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Panel footer — tombol tutup + hasil */}
              <div className="flex items-center justify-between px-5 py-4 border-t border-gray-100 bg-gray-50 rounded-b-2xl">
                <span className="text-sm text-gray-500">
                  <span className="text-amber-600 font-medium">{filtered.length}</span> tour ditemukan
                </span>
                <button
                  onClick={() => setShowFilters(false)}
                  className="bg-amber-500 hover:bg-amber-600 text-white px-5 py-2 rounded-xl text-sm transition"
                >
                  Lihat Hasil
                </button>
              </div>
            </div>
          </>
        )}

        {/* ── Results Grid ───────────────────────────────────────── */}
        <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-6">
          {filtered.map((tour) => {
            const today = new Date().toISOString().split("T")[0];
            const activeOverride = getActiveOverride(tour.id, today);
            const activePrice = activeOverride ? activeOverride.newPrice : tour.price;

            return (
            <Link key={tour.id} to={`/tour/${tour.id}`} className="group block">
              <div className="bg-white rounded-xl md:rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition-shadow relative">
                {activeOverride && (
                  <div className="absolute top-2 md:top-3 left-2 md:left-3 z-20">
                    <span className="bg-red-500 text-white text-[9px] md:text-[10px] font-bold px-2 py-0.5 rounded-full shadow-lg">
                      PROMO
                    </span>
                  </div>
                )}
                <div className="relative overflow-hidden aspect-[4/3]">
                  <ImageWithFallback
                    src={tour.images?.[0] || tour.imageUrl || ""}
                    alt={tour.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute bottom-2 md:bottom-3 left-2 md:left-3">
                    <span className="bg-amber-500 text-white text-[10px] md:text-xs px-2 md:px-3 py-0.5 md:py-1 rounded-full shadow-md">{tour.category}</span>
                  </div>
                  <button
                    onClick={(e) => toggleWishlist(tour, e)}
                    className={`absolute top-2 md:top-3 right-2 md:right-3 p-1.5 md:p-2 rounded-full transition ${
                      isWishlisted(tour.id) ? "bg-red-500 hover:bg-red-600 shadow-md" : "bg-white/80 hover:bg-white shadow-sm"
                    }`}
                  >
                    <Heart className={`w-3.5 h-3.5 md:w-4 md:h-4 transition ${isWishlisted(tour.id) ? "fill-white text-white" : "text-gray-600"}`} />
                  </button>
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
                  <div className="flex items-center gap-1 text-gray-500 text-[10px] md:text-sm mb-1 md:mb-2">
                    <MapPin className="w-3 h-3 shrink-0" /> <span className="truncate">{tour.location}</span>
                  </div>
                  <p className="text-gray-500 text-xs line-clamp-2 mb-2 md:mb-3 hidden md:block">{tour.description}</p>
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between md:border-t md:pt-3">
                    <div className="min-w-0 flex flex-col">
                      {activeOverride && (
                        <span className="text-gray-400 text-[10px] md:text-xs line-through">
                          Rp {tour.price.toLocaleString("id-ID")}
                        </span>
                      )}
                      <div>
                        <span className="text-amber-600 text-sm md:text-lg font-bold">Rp {activePrice.toLocaleString("id-ID")}</span>
                        <span className="text-gray-400 text-[9px] md:text-xs"> {t("home.perPerson")}</span>
                      </div>
                    </div>
                    <span className="text-[9px] md:text-xs text-gray-500 bg-gray-50 px-1.5 md:px-2 py-0.5 md:py-1 rounded hidden sm:block">{tour.duration}</span>
                  </div>
                </div>
              </div>
            </Link>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <div className="text-center py-16">
            <Search className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-gray-500 text-xl mb-2">{t("search.noResults")}</h3>
            <p className="text-gray-400 mb-6">{t("search.noResultsHint")}</p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              {activeFilterCount > 0 && (
                <button
                  onClick={resetFilters}
                  className="inline-flex items-center gap-2 bg-white border border-amber-400 text-amber-600 hover:bg-amber-50 px-6 py-3 rounded-full transition"
                >
                  <RotateCcw className="w-4 h-4" /> Reset Filter
                </button>
              )}
              <Link
                to="/"
                className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-white px-6 py-3 rounded-full transition"
              >
                {t("search.backToHome")}
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}