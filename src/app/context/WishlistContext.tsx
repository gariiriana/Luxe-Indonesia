import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  collection, query, where, getDocs,
  addDoc, deleteDoc, doc, serverTimestamp,
} from "firebase/firestore";
import { db } from "../lib/firebase";
import { useAuth } from "./AuthContext";
import { toast } from "sonner";
import type { TourPackage } from "../pages/HomePage";

// ── Types ─────────────────────────────────────────────────────────────────────
export interface WishlistItem {
  tourId: string;
  tourTitle: string;
  tourImage: string;
  tourPrice: number;
  category: string;
  location: string;
  rating: number;
  reviewCount: number;
  addedAt: number;         // unix ms — untuk sort
  firestoreId?: string;    // doc id Firestore jika sudah tersinkron
}

interface WishlistContextType {
  items: WishlistItem[];
  wishlistIds: Set<string>;
  isWishlisted: (tourId: string) => boolean;
  toggleWishlist: (tour: TourPackage, e?: React.MouseEvent) => void;
  removeItem: (tourId: string) => void;
  loading: boolean;
}

const WishlistContext = createContext<WishlistContextType>({
  items: [],
  wishlistIds: new Set(),
  isWishlisted: () => false,
  toggleWishlist: () => {},
  removeItem: () => {},
  loading: false,
});

// ── Helpers localStorage ──────────────────────────────────────────────────────
const storageKey = (uid: string) => `wishlist_${uid}`;

function readStorage(uid: string): WishlistItem[] {
  try {
    const raw = localStorage.getItem(storageKey(uid));
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeStorage(uid: string, items: WishlistItem[]) {
  try {
    localStorage.setItem(storageKey(uid), JSON.stringify(items));
  } catch { /* silent */ }
}

// ── Provider ──────────────────────────────────────────────────────────────────
export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const { currentUser } = useAuth();
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(false);

  // ── Load dari localStorage saat user berubah ──────────────────────────────
  useEffect(() => {
    if (!currentUser) { setItems([]); return; }

    const local = readStorage(currentUser.uid);
    setItems(local);

    // Coba sync Firestore → localStorage (read-only, tidak wajib berhasil)
    setLoading(true);
    const q = query(collection(db, "wishlists"), where("userId", "==", currentUser.uid));
    getDocs(q)
      .then((snap) => {
        if (snap.empty) return;
        const firestoreItems: WishlistItem[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            tourId: data.tourId,
            tourTitle: data.tourTitle,
            tourImage: data.tourImage || "",
            tourPrice: data.tourPrice || 0,
            category: data.category || "",
            location: data.location || "",
            rating: data.rating || 0,
            reviewCount: data.reviewCount || 0,
            addedAt: data.createdAt?.toMillis?.() || Date.now(),
            firestoreId: d.id,
          };
        });

        // Merge: Firestore data sebagai base, tambah yg hanya ada di local
        const merged = [...firestoreItems];
        for (const localItem of local) {
          if (!merged.find((m) => m.tourId === localItem.tourId)) {
            merged.push(localItem);
          }
        }
        merged.sort((a, b) => b.addedAt - a.addedAt);
        setItems(merged);
        writeStorage(currentUser.uid, merged);
      })
      .catch(() => { /* Firestore read gagal → tetap pakai localStorage */ })
      .finally(() => setLoading(false));
  }, [currentUser]);

  // ── Toggle wishlist ───────────────────────────────────────────────────────
  const toggleWishlist = useCallback((tour: TourPackage, e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();

    if (!currentUser) {
      toast.error("Login dulu untuk menyimpan ke wishlist ❤️");
      return;
    }

    const uid = currentUser.uid;
    const existing = items.find((i) => i.tourId === tour.id);

    if (existing) {
      // ── Hapus ──────────────────────────────────────────────────────────────
      const next = items.filter((i) => i.tourId !== tour.id);
      setItems(next);
      writeStorage(uid, next);
      toast.success("Dihapus dari wishlist");

      // Coba hapus di Firestore (opsional)
      if (existing.firestoreId) {
        deleteDoc(doc(db, "wishlists", existing.firestoreId)).catch(() => {});
      }
    } else {
      // ── Tambah ─────────────────────────────────────────────────────────────
      const newItem: WishlistItem = {
        tourId: tour.id,
        tourTitle: tour.title,
        tourImage: tour.images?.[0] || "",
        tourPrice: tour.price,
        category: tour.category,
        location: tour.location,
        rating: tour.rating,
        reviewCount: tour.reviewCount,
        addedAt: Date.now(),
      };

      const next = [newItem, ...items];
      setItems(next);
      writeStorage(uid, next);
      toast.success("Ditambahkan ke wishlist ❤️");

      // Coba simpan ke Firestore di background (opsional)
      addDoc(collection(db, "wishlists"), {
        userId: uid,
        tourId: tour.id,
        tourTitle: tour.title,
        tourImage: tour.images?.[0] || "",
        tourPrice: tour.price,
        category: tour.category,
        location: tour.location,
        rating: tour.rating,
        reviewCount: tour.reviewCount,
        createdAt: serverTimestamp(),
      })
        .then((ref) => {
          // Simpan firestoreId ke localStorage agar bisa dihapus nanti
          setItems((prev) => {
            const updated = prev.map((i) =>
              i.tourId === tour.id ? { ...i, firestoreId: ref.id } : i
            );
            writeStorage(uid, updated);
            return updated;
          });
        })
        .catch(() => { /* Firestore gagal → tetap oke di localStorage */ });
    }
  }, [currentUser, items]);

  // ── Remove by tourId (untuk WishlistPage delete button) ──────────────────
  const removeItem = useCallback((tourId: string) => {
    if (!currentUser) return;
    const uid = currentUser.uid;
    const existing = items.find((i) => i.tourId === tourId);
    const next = items.filter((i) => i.tourId !== tourId);
    setItems(next);
    writeStorage(uid, next);
    if (existing?.firestoreId) {
      deleteDoc(doc(db, "wishlists", existing.firestoreId)).catch(() => {});
    }
  }, [currentUser, items]);

  const wishlistIds = new Set(items.map((i) => i.tourId));
  const isWishlisted = (tourId: string) => wishlistIds.has(tourId);

  return (
    <WishlistContext.Provider value={{ items, wishlistIds, isWishlisted, toggleWishlist, removeItem, loading }}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  return useContext(WishlistContext);
}
