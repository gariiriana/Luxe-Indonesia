import React from "react";
import { Link, useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import { useWishlist } from "../context/WishlistContext";
import { useLanguage } from "../context/LanguageContext";
import { ImageWithFallback } from "../components/figma/ImageWithFallback";
import { Heart, ChevronLeft, Star, MapPin, Trash2, Search, HeartOff } from "lucide-react";

export function WishlistPage() {
  const { currentUser } = useAuth();
  const { items, removeItem, loading } = useWishlist();
  const navigate = useNavigate();
  const { t } = useLanguage();

  // Guard login
  if (!currentUser) {
    navigate("/login");
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="sticky top-16 z-30 bg-white border-b border-gray-100">
        <div className="max-w-2xl mx-auto px-4">
          <div className="flex items-center h-14 gap-3">
            <button
              onClick={() => window.history.state?.idx > 0 ? navigate(-1) : navigate("/profile")}
              className="p-2 -ml-2 hover:bg-gray-50 rounded-full transition"
            >
              <ChevronLeft className="w-5 h-5 text-gray-700" />
            </button>
            <h1 className="flex-1 text-gray-900 text-base">{t("wishlistPage.title")}</h1>
            <span className="text-sm text-gray-400">{items.length} {t("wishlistPage.packages")}</span>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-5">
        {loading ? (
          <div className="flex flex-col gap-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-2xl h-28 animate-pulse" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-5">
            <div className="w-24 h-24 bg-red-50 rounded-full flex items-center justify-center">
              <HeartOff className="w-12 h-12 text-red-300" />
            </div>
            <div className="text-center">
              <p className="text-gray-900 mb-1">{t("wishlistPage.empty")}</p>
              <p className="text-sm text-gray-500">{t("wishlistPage.emptyHint")}</p>
            </div>
            <Link
              to="/search"
              className="flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-white px-6 py-2.5 rounded-full text-sm transition"
            >
              <Search className="w-4 h-4" /> {t("wishlistPage.explore")}
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {items.map((item) => (
              <div
                key={item.tourId}
                className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex"
              >
                {/* Thumbnail */}
                <Link to={`/tour/${item.tourId}`} className="w-28 h-28 shrink-0 block">
                  <ImageWithFallback
                    src={item.tourImage}
                    alt={item.tourTitle}
                    className="w-full h-full object-cover"
                  />
                </Link>

                {/* Info */}
                <div className="flex-1 p-3 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <Link to={`/tour/${item.tourId}`} className="flex-1 min-w-0">
                      <span className="text-[10px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
                        {item.category}
                      </span>
                      <p className="text-sm text-gray-900 mt-1 line-clamp-2 leading-snug">
                        {item.tourTitle}
                      </p>
                    </Link>

                    {/* Tombol hapus */}
                    <button
                      onClick={() => removeItem(item.tourId)}
                      className="shrink-0 p-1.5 hover:bg-red-50 rounded-full transition text-red-400 hover:text-red-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Rating */}
                  <div className="flex items-center gap-1 mt-1 text-amber-400">
                    <Star className="w-3 h-3 fill-amber-400" />
                    <span className="text-xs text-gray-600">
                      {item.rating} ({item.reviewCount})
                    </span>
                  </div>

                  {/* Lokasi */}
                  {item.location && (
                    <div className="flex items-center gap-1 mt-0.5 text-gray-400">
                      <MapPin className="w-3 h-3" />
                      <span className="text-xs truncate">{item.location}</span>
                    </div>
                  )}

                  {/* Harga */}
                  <p className="text-amber-600 text-sm mt-1">
                    Rp {item.tourPrice?.toLocaleString("id-ID")}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}