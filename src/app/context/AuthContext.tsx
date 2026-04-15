import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { auth, db } from "../lib/firebase";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  signInWithPopup,
  GoogleAuthProvider,
  User,
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";

export type UserRole = "user" | "vendor" | "admin";

export interface UserProfile {
  uid: string;
  email: string;
  role: UserRole;
  displayName: string;
  phone?: string;
  photoURL?: string;
  title?: string;
  dateOfBirth?: string;
  country?: string;
  vendorName?: string;
  vendorDescription?: string;
  vendorApproved?: boolean;
  createdAt: string;
  updatedAt?: string;
}

interface AuthContextType {
  currentUser: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<UserProfile | null>;
  loginWithGoogle: () => Promise<UserProfile | null>;
  register: (email: string, password: string, role: UserRole, displayName: string, extra?: any) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export function useAuth() {
  return useContext(AuthContext);
}

// ── localStorage helpers ─────────────────────────────────────────────────────
function saveProfileLocal(profile: UserProfile) {
  try {
    localStorage.setItem(`iluxe_profile_${profile.uid}`, JSON.stringify(profile));
  } catch {}
}

function getProfileLocal(uid: string): UserProfile | null {
  try {
    const data = localStorage.getItem(`iluxe_profile_${uid}`);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
}

// Pilih profil yang lebih baru berdasarkan updatedAt
function pickNewer(a: UserProfile, b: UserProfile): UserProfile {
  const ta = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
  const tb = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
  return ta >= tb ? a : b;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser]     = useState<User | null>(null);
  const [userProfile, setUserProfile]     = useState<UserProfile | null>(null);
  const [loading, setLoading]             = useState(true);

  /**
   * Flag: true saat register() sedang berjalan.
   * Ini mencegah onAuthStateChanged mengoverwrite userProfile
   * yang belum selesai dibuat (race condition).
   */
  const isRegistering = useRef(false);

  function buildProfileFromUser(user: User): UserProfile {
    // Fallback hanya dipakai saat Firestore & localStorage kosong.
    // Default role = "user" agar vendor baru tidak salah terdeteksi.
    return {
      uid: user.uid,
      email: user.email || "",
      role: "user",
      displayName: user.displayName || user.email?.split("@")[0] || "User",
      vendorApproved: undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }

  async function fetchProfile(user: User): Promise<UserProfile> {
    const localProfile = getProfileLocal(user.uid);

    try {
      const docRef = doc(db, "users", user.uid);
      const snap   = await getDoc(docRef);

      if (snap.exists()) {
        const firestoreProfile = snap.data() as UserProfile;

        // Pakai yang lebih baru
        const winner = localProfile
          ? pickNewer(firestoreProfile, localProfile)
          : firestoreProfile;

        // Jika localStorage lebih baru → sync balik ke Firestore
        if (winner === localProfile) {
          try { await setDoc(docRef, winner, { merge: true }); } catch {}
        }

        setUserProfile(winner);
        saveProfileLocal(winner);
        return winner;
      } else {
        // Dokumen belum ada di Firestore
        if (localProfile) {
          try { await setDoc(docRef, localProfile); } catch {}
          setUserProfile(localProfile);
          return localProfile;
        }
        // Buat profil fallback (role "user") dan simpan
        const profile = buildProfileFromUser(user);
        try { await setDoc(docRef, profile); } catch {}
        setUserProfile(profile);
        saveProfileLocal(profile);
        return profile;
      }
    } catch {
      // Firestore read gagal → pakai localStorage atau build dari auth
      if (localProfile) {
        setUserProfile(localProfile);
        return localProfile;
      }
      const profile = buildProfileFromUser(user);
      setUserProfile(profile);
      saveProfileLocal(profile);
      return profile;
    }
  }

  async function login(email: string, password: string): Promise<UserProfile | null> {
    const cred    = await signInWithEmailAndPassword(auth, email, password);
    const profile = await fetchProfile(cred.user);
    return profile;
  }

  async function loginWithGoogle(): Promise<UserProfile | null> {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    const cred = await signInWithPopup(auth, provider);
    const user = cred.user;

    // Cek apakah sudah ada profil di Firestore / localStorage
    const localProfile = getProfileLocal(user.uid);
    const docRef = doc(db, "users", user.uid);
    const snap = await getDoc(docRef);

    if (snap.exists()) {
      // Pengguna lama → fetch profil seperti biasa
      const profile = await fetchProfile(user);
      return profile;
    } else {
      // Pengguna baru via Google → buat profil baru
      const now = new Date().toISOString();
      const profile: UserProfile = {
        uid: user.uid,
        email: user.email || "",
        role: "user",
        displayName: user.displayName || user.email?.split("@")[0] || "User",
        photoURL: user.photoURL || undefined,
        vendorApproved: undefined,
        createdAt: now,
        updatedAt: now,
      };
      saveProfileLocal(profile);
      try { await setDoc(docRef, profile); } catch {}
      setCurrentUser(user);
      setUserProfile(profile);
      return profile;
    }
  }

  async function register(
    email: string,
    password: string,
    role: UserRole,
    displayName: string,
    extra?: any,
  ) {
    // ── Pasang flag SEBELUM createUser agar onAuthStateChanged tahu ──────────
    isRegistering.current = true;

    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);

      const now     = new Date().toISOString();
      const profile: UserProfile = {
        uid:         cred.user.uid,
        email,
        role,
        displayName,
        vendorApproved: role === "vendor" ? false : undefined,
        vendorName:          extra?.vendorName,
        vendorDescription:   extra?.vendorDescription,
        phone:               extra?.phone,
        createdAt: now,
        updatedAt: now,
      };

      // Tulis ke localStorage DULU (sebelum Firestore agar fetchProfile
      // yang berjalan paralel di onAuthStateChanged bisa membacanya jika perlu)
      saveProfileLocal(profile);

      // Tulis ke Firestore
      try { await setDoc(doc(db, "users", cred.user.uid), profile); } catch {}

      // Simpan ke state — ini sumber kebenaran untuk sesi ini
      setCurrentUser(cred.user);
      setUserProfile(profile);
      setLoading(false);
    } finally {
      // Lepas flag setelah semua selesai
      isRegistering.current = false;
    }
  }

  async function logout() {
    await signOut(auth);
    setUserProfile(null);
  }

  async function updateProfile(data: Partial<UserProfile>) {
    if (!currentUser) return;
    const updated: UserProfile = {
      ...userProfile,
      ...data,
      updatedAt: new Date().toISOString(),
    } as UserProfile;

    saveProfileLocal(updated);
    setUserProfile(updated);

    try {
      const docRef = doc(db, "users", currentUser.uid);
      await setDoc(docRef, updated, { merge: true });
    } catch {}
  }

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);

      if (user) {
        // ── Jika register() masih berjalan, JANGAN overwrite profile ──────────
        // register() sudah handle sendiri setUserProfile & setLoading.
        if (isRegistering.current) return;

        await fetchProfile(user);
      } else {
        setUserProfile(null);
      }

      setLoading(false);
    });
    return unsub;
  }, []);

  return (
    <AuthContext.Provider
      value={{ currentUser, userProfile, loading, login, loginWithGoogle, register, logout, updateProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
}