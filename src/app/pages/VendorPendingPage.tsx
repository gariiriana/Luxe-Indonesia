import React from "react";
import { Navigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import { VendorWaitingApproval } from "./VendorWaitingApproval";

/**
 * Route khusus `/vendor-pending`:
 * - Jika auth masih loading → tampilkan spinner (JANGAN redirect dulu)
 * - Jika sudah login sebagai vendor → tampilkan VendorWaitingApproval
 * - Jika sudah approved → kirim ke /vendor
 * - Jika bukan vendor / belum login → kirim ke /login
 */
export function VendorPendingPage() {
  const { userProfile, loading } = useAuth();

  // Masih menunggu auth state → jangan ambil keputusan apapun
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full" />
          <p className="text-amber-400/70 text-sm">Memuat akun Anda…</p>
        </div>
      </div>
    );
  }

  // Belum login sama sekali
  if (!userProfile) {
    return <Navigate to="/login" replace />;
  }

  // Sudah login tapi bukan vendor
  if (userProfile.role !== "vendor") {
    return <Navigate to="/" replace />;
  }

  // Sudah approved → masuk dashboard
  if (userProfile.vendorApproved === true) {
    return <Navigate to="/vendor" replace />;
  }

  // vendorApproved === false (atau undefined untuk vendor baru) → tampilkan waiting
  return <VendorWaitingApproval />;
}
