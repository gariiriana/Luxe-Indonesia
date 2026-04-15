import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import {
  collection, query, where, onSnapshot,
  deleteDoc, doc, orderBy, Timestamp
} from "firebase/firestore";
import { db } from "../lib/firebase";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { ImageWithFallback } from "../components/figma/ImageWithFallback";
import {
  ChevronLeft, Star, MessageSquare, Trash2, AlertCircle
} from "lucide-react";

interface Review {
  id: string;
  tourId: string;
  tourTitle: string;
  tourImage: string;
  rating: number;
  comment: string;
  createdAt: Timestamp | null;
}

function StarDisplay({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {[1,2,3,4,5].map(i => (
        <Star
          key={i}
          className={`w-3.5 h-3.5 ${i <= rating ? "text-amber-400 fill-amber-400" : "text-gray-200 fill-gray-200"}`}
        />
      ))}
    </div>
  );
}

export function MyReviewsPage() {
  const { currentUser } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  useEffect(() => {
    if (!currentUser) { navigate("/login"); return; }
    const q = query(
      collection(db, "reviews"),
      where("userId", "==", currentUser.uid),
      orderBy("createdAt", "desc")
    );
    const unsub = onSnapshot(q, (snap) => {
      setReviews(snap.docs.map(d => ({ id: d.id, ...d.data() } as Review)));
      setLoading(false);
    }, () => setLoading(false));
    return () => unsub();
  }, [currentUser]);

  const handleDelete = async (id: string) => {
    setDeleting(id);
    try { await deleteDoc(doc(db, "reviews", id)); }
    catch (e) { console.error(e); }
    finally { setDeleting(null); setConfirmDelete(null); }
  };

  const formatDate = (ts: Timestamp | null) => {
    if (!ts) return "";
    try {
      return ts.toDate().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
    } catch { return ""; }
  };

  const avgRating = reviews.length > 0
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : "0";

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="sticky top-16 z-30 bg-white border-b border-gray-100">
        <div className="max-w-2xl mx-auto px-4">
          <div className="flex items-center h-14 gap-3">
            <button onClick={() => window.history.state?.idx > 0 ? navigate(-1) : navigate("/profile")} className="p-2 -ml-2 hover:bg-gray-50 rounded-full transition">
              <ChevronLeft className="w-5 h-5 text-gray-700" />
            </button>
            <h1 className="flex-1 text-gray-900 text-base">{t("myReviews.title")}</h1>
            <span className="text-sm text-gray-400">{reviews.length} {t("myReviews.count")}</span>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-5">
        {/* Stats */}
        {!loading && reviews.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 mb-4 flex items-center gap-4">
            <div className="text-center px-4 border-r border-gray-100">
              <p className="text-2xl text-amber-500">{avgRating}</p>
              <StarDisplay rating={Math.round(Number(avgRating))} />
              <p className="text-xs text-gray-400 mt-0.5">{t("myReviews.average")}</p>
            </div>
            <div className="flex-1 space-y-1">
              {[5,4,3,2,1].map(star => {
                const count = reviews.filter(r => r.rating === star).length;
                const pct = reviews.length > 0 ? (count / reviews.length) * 100 : 0;
                return (
                  <div key={star} className="flex items-center gap-2">
                    <span className="text-xs text-gray-500 w-4">{star}</span>
                    <Star className="w-3 h-3 text-amber-400 fill-amber-400 shrink-0" />
                    <div className="flex-1 bg-gray-100 rounded-full h-1.5">
                      <div className="bg-amber-400 h-1.5 rounded-full transition-all" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-xs text-gray-400 w-4 text-right">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col gap-3">
            {[1,2,3].map(i => (
              <div key={i} className="bg-white rounded-2xl h-36 animate-pulse" />
            ))}
          </div>
        ) : reviews.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-5">
            <div className="w-24 h-24 bg-amber-50 rounded-full flex items-center justify-center">
              <MessageSquare className="w-12 h-12 text-amber-300" />
            </div>
            <div className="text-center">
              <p className="text-gray-900 mb-1">{t("myReviews.empty")}</p>
              <p className="text-sm text-gray-500">{t("myReviews.emptyHint")}</p>
            </div>
            <Link
              to="/bookings"
              className="bg-amber-500 hover:bg-amber-600 text-white px-6 py-2.5 rounded-full text-sm transition"
            >
              {t("myReviews.viewBookings")}
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {reviews.map((review) => (
              <div key={review.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                {/* Confirm delete dialog */}
                {confirmDelete === review.id && (
                  <div className="bg-red-50 border-b border-red-100 px-4 py-3 flex items-center gap-3">
                    <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                    <p className="text-sm text-red-700 flex-1">{t("myReviews.confirmDelete")}</p>
                    <button
                      onClick={() => handleDelete(review.id)}
                      disabled={deleting === review.id}
                      className="text-xs bg-red-500 text-white px-3 py-1.5 rounded-full hover:bg-red-600 transition"
                    >
                      {deleting === review.id ? "..." : t("myReviews.deleteBtn")}
                    </button>
                    <button
                      onClick={() => setConfirmDelete(null)}
                      className="text-xs border border-gray-200 text-gray-600 px-3 py-1.5 rounded-full hover:bg-white transition"
                    >
                      {t("myReviews.cancelBtn")}
                    </button>
                  </div>
                )}
                <div className="flex gap-3 p-4">
                  <Link to={`/tour/${review.tourId}`} className="w-16 h-16 rounded-xl overflow-hidden shrink-0">
                    <ImageWithFallback
                      src={review.tourImage}
                      alt={review.tourTitle}
                      className="w-full h-full object-cover"
                    />
                  </Link>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link to={`/tour/${review.tourId}`}>
                          <p className="text-sm text-gray-900 line-clamp-1 hover:text-amber-600 transition">
                            {review.tourTitle}
                          </p>
                        </Link>
                        <div className="flex items-center gap-2 mt-0.5">
                          <StarDisplay rating={review.rating} />
                          <span className="text-xs text-gray-400">{formatDate(review.createdAt)}</span>
                        </div>
                      </div>
                      <button
                        onClick={() => setConfirmDelete(review.id)}
                        className="shrink-0 p-1.5 hover:bg-red-50 rounded-full text-gray-400 hover:text-red-400 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-sm text-gray-600 mt-2 leading-relaxed">{review.comment}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}