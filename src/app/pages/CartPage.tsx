import React, { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { ImageWithFallback } from "../components/figma/ImageWithFallback";
import { toast } from "sonner";
import {
  Trash2,
  ShoppingCart,
  Calendar,
  Users,
  ArrowRight,
  ShoppingBag,
  IdCard,
  Mail,
  Phone,
  CheckSquare,
  Square,
  ArrowLeft,
  MapPin,
} from "lucide-react";

export function CartPage() {
  const { items: rawItems, removeItem, updateItem, totalPrice, clearCart } = useCart();
  const items = rawItems || [];
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const { t } = useLanguage();

  // Checkbox selection state — semua dipilih by default
  const [selected, setSelected] = useState<Set<number>>(() => new Set(items.map((_, i) => i)));

  const toggleOne = (idx: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const toggleAll = () => {
    if (selected.size === items.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(items.map((_, i) => i)));
    }
  };

  const selectedItems = items.filter((_, i) => selected.has(i));
  const selectedTotal = selectedItems.reduce((sum, it) => sum + it.price * it.participants, 0);
  const allSelected = selected.size === items.length && items.length > 0;

  const handleCheckout = () => {
    if (!currentUser) {
      toast.error(t("cart.loginFirst"));
      navigate("/login");
      return;
    }
    if (selected.size === 0) {
      toast.error(t("cart.selectAtLeastOne"));
      return;
    }
    navigate("/checkout");
  };

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 py-8">
          {/* Tombol Kembali */}
          <button
            onClick={() => window.history.state?.idx > 0 ? navigate(-1) : navigate("/")}
            className="flex items-center gap-1.5 text-gray-500 hover:text-amber-600 transition mb-4 text-sm"
          >
            <ArrowLeft className="w-4 h-4" /> {t("cart.backHome")}
          </button>
          <div className="flex items-center justify-center py-24">
            <div className="text-center">
              <ShoppingBag className="w-20 h-20 text-gray-300 mx-auto mb-4" />
              <h2 className="text-xl text-gray-700 mb-2">{t("cart.empty")}</h2>
              <p className="text-gray-500 mb-6">{t("cart.emptyHint")}</p>
              <Link
                to="/search"
                className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-white px-6 py-3 rounded-full transition"
              >
                {t("cart.findTour")} <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Tombol Kembali */}
        <button
          onClick={() => window.history.state?.idx > 0 ? navigate(-1) : navigate("/")}
          className="flex items-center gap-1.5 text-gray-500 hover:text-amber-600 transition mb-4 text-sm"
        >
          <ArrowLeft className="w-4 h-4" /> {t("cart.backHome")}
        </button>

        <h1 className="text-2xl text-gray-900 mb-6">
          <ShoppingCart className="w-6 h-6 inline mr-2 text-amber-500" />
          {t("cart.title")} ({items.length} {t("cart.item")})
        </h1>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2 space-y-4">
            {/* Select All */}
            <button
              onClick={toggleAll}
              className="flex items-center gap-2 text-sm text-gray-600 hover:text-amber-600 transition"
            >
              {allSelected ? (
                <CheckSquare className="w-4 h-4 text-amber-500" />
              ) : (
                <Square className="w-4 h-4 text-gray-400" />
              )}
              <span>{allSelected ? t("cart.deselectAll") : t("cart.selectAll")}</span>
            </button>

            {items.map((item, index) => {
              const isSelected = selected.has(index);
              return (
                <div
                  key={index}
                  className={`bg-white rounded-2xl shadow overflow-hidden transition ring-2 ${
                    isSelected ? "ring-amber-400" : "ring-transparent"
                  }`}
                >
                  <div className="p-4 flex gap-3">
                    {/* Checkbox */}
                    <button
                      onClick={() => toggleOne(index)}
                      className="shrink-0 mt-1 self-start"
                      aria-label="Pilih item"
                    >
                      {isSelected ? (
                        <CheckSquare className="w-5 h-5 text-amber-500" />
                      ) : (
                        <Square className="w-5 h-5 text-gray-300 hover:text-gray-400" />
                      )}
                    </button>

                    <ImageWithFallback
                      src={item.tourImage}
                      alt={item.tourTitle}
                      className="w-28 h-20 object-cover rounded-xl shrink-0"
                    />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between">
                        <div className="min-w-0 flex-1">
                          <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
                            {item.category}
                          </span>
                          <h3 className="text-gray-900 mt-1 line-clamp-1">{item.tourTitle}</h3>
                          <p className="text-xs text-gray-500">by {item.vendorName}</p>
                        </div>
                        <button
                          onClick={() => {
                            // hapus dari selected jika item ini terselect
                            setSelected((prev) => {
                              const next = new Set<number>();
                              prev.forEach((i) => {
                                if (i < index) next.add(i);
                                else if (i > index) next.add(i - 1);
                              });
                              return next;
                            });
                            removeItem(index);
                            toast.info(t("cart.itemRemoved"));
                          }}
                          className="text-red-400 hover:text-red-600 p-1 transition shrink-0"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-gray-600">
                        {/* Tanggal paket (read-only dari data tour) */}
                        {item.date && (
                          <div className="flex items-center gap-1 bg-amber-50 text-amber-700 px-2.5 py-1 rounded-full text-xs">
                            <Calendar className="w-3 h-3 shrink-0" />
                            <span>
                              {item.date.includes("s/d")
                                ? item.date.split("s/d").map((d) => {
                                    const dt = new Date(d.trim() + "T00:00:00");
                                    return isNaN(dt.getTime()) ? d.trim() : dt.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
                                  }).join(" – ")
                                : (() => { const dt = new Date(item.date + "T00:00:00"); return isNaN(dt.getTime()) ? item.date : dt.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }); })()}
                            </span>
                          </div>
                        )}
                        {/* Titik Jemput */}
                        {item.pickupPoint && (
                          <div className="flex items-center gap-1 bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full text-xs w-full mt-1">
                            <MapPin className="w-3 h-3 shrink-0" />
                            <span className="line-clamp-1">📍 {item.pickupPoint}</span>
                          </div>
                        )}
                        <div className="flex items-center gap-1">
                          <Users className="w-3 h-3 text-gray-400" />
                          <div className="flex items-center border rounded">
                            <button
                              onClick={() =>
                                updateItem(index, { ...item, participants: Math.max(1, item.participants - 1) })
                              }
                              className="px-2 py-1 hover:bg-gray-50 text-xs"
                            >
                              -
                            </button>
                            <span className="px-2 text-sm">{item.participants}</span>
                            <button
                              onClick={() =>
                                updateItem(index, { ...item, participants: item.participants + 1 })
                              }
                              className="px-2 py-1 hover:bg-gray-50 text-xs"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="mt-2 text-right">
                        <span className="text-amber-600">
                          Rp {(item.price * item.participants).toLocaleString("id-ID")}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Booker Info (jika ada, dari alur Pesan Sekarang) */}
                  {(item.bookerName || item.bookerEmail || item.bookerWhatsApp) && (
                    <div className="bg-amber-50 border-t border-amber-100 px-4 py-3">
                      <p className="text-xs text-amber-700 mb-1.5">{t("cart.bookerInfo")}</p>
                      <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-gray-600">
                        {item.bookerName && (
                          <span className="flex items-center gap-1">
                            <IdCard className="w-3 h-3 text-amber-500" /> {item.bookerName}
                          </span>
                        )}
                        {item.bookerEmail && (
                          <span className="flex items-center gap-1">
                            <Mail className="w-3 h-3 text-amber-500" /> {item.bookerEmail}
                          </span>
                        )}
                        {item.bookerWhatsApp && (
                          <span className="flex items-center gap-1">
                            <Phone className="w-3 h-3 text-amber-500" /> {item.bookerWhatsApp}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            <button
              onClick={() => {
                clearCart();
                setSelected(new Set());
                toast.info(t("cart.cartCleared"));
              }}
              className="text-red-500 hover:text-red-700 text-sm"
            >
              {t("cart.clearCart")}
            </button>
          </div>

          {/* Order Summary */}
          <div>
            <div className="bg-white rounded-2xl p-6 shadow sticky top-20">
              <h2 className="text-lg text-gray-900 mb-4">{t("cart.orderSummary")}</h2>

              {selectedItems.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-4">
                  {t("cart.noSelection")}
                </p>
              ) : (
                <div className="space-y-3 text-sm">
                  {selectedItems.map((item, i) => (
                    <div key={i} className="flex justify-between text-gray-600">
                      <span className="line-clamp-1 flex-1 mr-2">{item.tourTitle}</span>
                      <span className="shrink-0">
                        Rp {(item.price * item.participants).toLocaleString("id-ID")}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="border-t mt-4 pt-4">
                <div className="flex justify-between text-lg text-gray-900">
                  <span>
                    {t("cart.total")}
                    {selected.size > 0 && (
                      <span className="text-xs text-gray-400 ml-1">({selected.size} item)</span>
                    )}
                  </span>
                  <span className="text-amber-600">
                    Rp {selectedTotal.toLocaleString("id-ID")}
                  </span>
                </div>
              </div>

              <button
                onClick={handleCheckout}
                disabled={selected.size === 0}
                className="w-full mt-4 bg-amber-500 hover:bg-amber-600 disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed text-white py-3 rounded-xl flex items-center justify-center gap-2 transition"
              >
                {t("cart.checkout")} <ArrowRight className="w-4 h-4" />
              </button>

              <Link
                to="/search"
                className="block text-center text-amber-600 hover:text-amber-700 text-sm mt-3"
              >
                {t("cart.continueShopping")}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}