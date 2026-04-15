import React, { createContext, useContext, useState, useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../lib/firebase";

export interface CartItem {
  tourId: string;
  tourTitle: string;
  tourImage: string;
  price: number;
  date: string;
  participants: number;
  vendorId: string;
  vendorName: string;
  category: string;
  pickupPoint?: string;   // titik jemput yang dipilih traveler
  pickupPoints?: string[]; // daftar semua titik jemput dari tour (untuk dropdown di checkout)
  // Booker info
  bookerName: string;
  bookerEmail: string;
  bookerWhatsApp: string;
}

interface CartContextType {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (index: number) => void;
  updateItem: (index: number, item: CartItem) => void;
  clearCart: () => void;
  totalPrice: number;
  itemCount: number;
}

const CartContext = createContext<CartContextType>({
  items: [],
  addItem: () => {},
  removeItem: () => {},
  updateItem: () => {},
  clearCart: () => {},
  totalPrice: 0,
  itemCount: 0,
});

export function useCart() {
  return useContext(CartContext);
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  // Kosongkan keranjang otomatis saat user logout
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (!user) setItems([]);
    });
    return unsub;
  }, []);

  function addItem(item: CartItem) {
    setItems((prev) => {
      // Merge jika: tourId + tanggal + identitas pemesan semuanya sama
      const existingIdx = prev.findIndex(
        (it) =>
          it.tourId === item.tourId &&
          it.date === item.date &&
          it.bookerName.trim().toLowerCase() === item.bookerName.trim().toLowerCase() &&
          it.bookerEmail.trim().toLowerCase() === item.bookerEmail.trim().toLowerCase() &&
          it.bookerWhatsApp.trim() === item.bookerWhatsApp.trim()
      );
      if (existingIdx !== -1) {
        // Pemesan & paket sama → tambah peserta, update pickupPoints jika ada yang baru
        return prev.map((it, i) =>
          i === existingIdx
            ? {
                ...it,
                participants: it.participants + item.participants,
                // Jika item baru membawa pickupPoints, gunakan itu (lebih fresh dari Firestore)
                pickupPoints: item.pickupPoints && item.pickupPoints.length > 0
                  ? item.pickupPoints
                  : it.pickupPoints,
                pickupPoint: item.pickupPoint || it.pickupPoint,
              }
            : it
        );
      }
      // Beda paket / beda tanggal / beda pemesan → item baru
      return [...prev, item];
    });
  }

  function removeItem(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  function updateItem(index: number, item: CartItem) {
    setItems((prev) => prev.map((it, i) => (i === index ? item : it)));
  }

  function clearCart() {
    setItems([]);
  }

  const totalPrice = items.reduce((sum, item) => sum + item.price * item.participants, 0);
  const itemCount = items.reduce((sum, item) => sum + item.participants, 0);

  return (
    <CartContext.Provider value={{ items, addItem, removeItem, updateItem, clearCart, totalPrice, itemCount }}>
      {children}
    </CartContext.Provider>
  );
}