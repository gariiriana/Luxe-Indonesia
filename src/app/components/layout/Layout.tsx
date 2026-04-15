import React, { useEffect } from "react";
import { Outlet, useLocation } from "react-router";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { Toaster } from "../ui/sonner";

// Scroll to top on every route change
// Menggunakan location.key agar trigger pada SEMUA navigasi (bukan hanya pathname change)
function ScrollToTop() {
  const location = useLocation();

  useEffect(() => {
    // Jika ada scrollToPromo state, biarkan HomePage yang handle scroll-nya
    if ((location.state as any)?.scrollToPromo) return;

    // Gunakan double rAF agar scroll terjadi setelah browser selesai paint konten baru
    const raf1 = requestAnimationFrame(() => {
      const raf2 = requestAnimationFrame(() => {
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      });
      return () => cancelAnimationFrame(raf2);
    });
    return () => cancelAnimationFrame(raf1);
  }, [location.key]); // location.key berubah di SETIAP navigasi

  return null;
}

export function Layout() {
  const location = useLocation();
  const isVendorDashboard = location.pathname === "/vendor";
  const isAdminDashboard  = location.pathname === "/admin";

  return (
    <div className="min-h-screen flex flex-col">
      <ScrollToTop />
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      {!isAdminDashboard && (
        <div className={isVendorDashboard ? "lg:ml-56" : ""}>
          <Footer />
        </div>
      )}
      <Toaster position="top-right" />
    </div>
  );
}