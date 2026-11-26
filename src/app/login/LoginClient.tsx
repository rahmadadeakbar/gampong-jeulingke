'use client';

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState, useEffect } from "react";
import { LogIn, User, Lock, BarChart3, Users, FileText, Briefcase, Heart, Shield, Home, Eye, EyeOff, WifiOff } from "lucide-react";
import { loginAction, getSessionAction } from '@/actions/auth.action';
type Role = "administrator" | "operator" | "kepala-desa" | "sekretaris-desa" | "kaur-keuangan" | "petugas-layanan" | "warga";

export interface DummyAccount {
  email: string;
  password?: string;
  role: string;
  name?: string;
}

interface LoginClientProps {
  dummyAccounts: DummyAccount[];
}

export default function LoginClient({ dummyAccounts }: LoginClientProps) {
  const router = useRouter();

  // Map dummy accounts to UI-specific data
  const roleOptionsMap: Record<string, { title: string; description: string; icon: React.ReactNode; color: string }> = {
    "administrator": { title: "Administrator", description: "Kelola platform dan semua fitur untuk desa", icon: <Shield size={20} />, color: "from-[#0f766e] to-[#1a8e88]" },
    "operator": { title: "Operator Desa", description: "Kelola semua aspek data dan fitur desa", icon: <BarChart3 size={20} />, color: "from-[#0f766e] to-[#1a8e88]" },
    "kepala-desa": { title: "Kepala Desa", description: "Pantau laporan dan data penting desa", icon: <Home size={20} />, color: "from-[#0f766e] to-[#1a8e88]" },
    "sekretaris-desa": { title: "Sekretaris Desa", description: "Atur administrasi dan dokumentasi desa", icon: <FileText size={20} />, color: "from-[#0f766e] to-[#1a8e88]" },
    "kaur-keuangan": { title: "Kaur Keuangan", description: "Kelola keuangan dan laporan pembukuan", icon: <Briefcase size={20} />, color: "from-[#0f766e] to-[#1a8e88]" },
    "petugas-layanan": { title: "Petugas Layanan", description: "Proses pelayanan dan surat keterangan", icon: <Users size={20} />, color: "from-[#0f766e] to-[#1a8e88]" },
    "warga": { title: "Warga", description: "Akses informasi desa dan ajukan surat", icon: <Heart size={20} />, color: "from-[#0f766e] to-[#1a8e88]" },
  };

  const mappedOptions = dummyAccounts.map(acc => {
    const meta = roleOptionsMap[acc.role] || roleOptionsMap["warga"];
    return {
      role: acc.role as Role,
      email: acc.email,
      password: acc.password || "",
      ...meta
    };
  });

  const [selectedRole, setSelectedRole] = useState<Role>("operator");
  const defaultOp = mappedOptions.find(o => o.role === "operator") || mappedOptions[0];
  const [email, setEmail] = useState(defaultOp?.email || "");
  const [password, setPassword] = useState(defaultOp?.password || "");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [redirectPath, setRedirectPath] = useState<string | null>(null);
  const [appUrl, setAppUrl] = useState<string>("");
  const [isClientOffline, setIsClientOffline] = useState(false);

  // Helper Timeout Race: Toleransi waktu hingga 12 detik untuk mengakomodasi enkripsi hash password Supabase & query profil
  const timeoutPromise = <T,>(promise: Promise<T>, ms: number = 12000): Promise<T> =>
    Promise.race([
      promise,
      new Promise<T>((_, reject) => setTimeout(() => reject(new Error('TIMEOUT_LOGIN')), ms)),
    ]);

  useEffect(() => {
    // Monitor status online/offline secara reaktif berdasarkan koneksi aktual perangkat
    const updateOfflineStatus = () => {
      const isOff = typeof navigator !== 'undefined' && !navigator.onLine;
      setIsClientOffline(isOff);
    };

    updateOfflineStatus();
    window.addEventListener('online', updateOfflineStatus);
    window.addEventListener('offline', updateOfflineStatus);
    window.addEventListener('storage', updateOfflineStatus);

    return () => {
      window.removeEventListener('online', updateOfflineStatus);
      window.removeEventListener('offline', updateOfflineStatus);
      window.removeEventListener('storage', updateOfflineStatus);
    };
  }, []);

  useEffect(() => {
    setAppUrl(window.location.origin);
    const searchParams = new URLSearchParams(window.location.search);
    const redirect = searchParams.get('redirect');
    if (redirect) {
      setRedirectPath(redirect);
    }

    const checkExistingSession = async () => {
      const savedSession = localStorage.getItem('user_session');
      if (savedSession) {
        try {
          const session = JSON.parse(savedSession);
          const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;

          // Jika online, verifikasi dengan Supabase
          if (!isOffline) {
            try {
              const res = await getSessionAction();
              if (res.success && !res.session?.user) {
                localStorage.removeItem('user_session');
                return;
              }
            } catch (netErr) {
              console.warn('[LoginClient] Gagal verifikasi sesi daring (tetap pertahankan sesi lokal):', netErr);
            }
          }

          if (session && session.role) {
            localStorage.setItem('pending_login_sync', 'true');
            if (redirect) {
              router.push(redirect);
            } else {
              const routeMap: Record<Role, string> = {
                "administrator": "/administrator",
                "operator": "/operator",
                "kepala-desa": "/kepala-desa",
                "sekretaris-desa": "/sekretaris-desa",
                "kaur-keuangan": "/kaur-keuangan",
                "petugas-layanan": "/petugas-layanan",
                "warga": "/warga",
              };
              router.push(routeMap[session.role as Role] || "/warga");
            }
          }
        } catch {
          // Gagal parse JSON
          localStorage.removeItem('user_session');
        }
      }
    };

    checkExistingSession();
  }, [router]);

  // Removed handleRoleChange and selectedRole

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    // 1. Verifikasi Status Offline: Cek konektivitas aktual sebelum memproses
    const isCurrentlyOffline = typeof navigator !== 'undefined' && !navigator.onLine;

    if (isCurrentlyOffline) {
      const offlineMsg = "Perangkat sedang offline. Proses masuk ke sistem memerlukan koneksi internet aktif, namun fitur publik dan draf persuratan tetap dapat diakses.";
      setError(offlineMsg);
      setIsClientOffline(true);
      return;
    }

    setIsLoading(true);

    try {
      // 2. Strategi Timeout: Berikan toleransi waktu 12 detik untuk mengakomodasi enkripsi auth Supabase & query profil
      const authRes = await timeoutPromise(loginAction(email.trim(), password), 12000);

      if (!authRes.success) {
        setError(authRes.error || "Gagal masuk. Periksa kembali email dan password Anda.");
        setIsLoading(false);
        return;
      }

      // 3. Get Profile Role
      const role = authRes.data.role;

      if (!role) {
        setError("Gagal mendapatkan profil pengguna");
        setIsLoading(false);
        return;
      }

      const userRole = role as Role;

      // 4. Save role to local storage for backward compatibility UI routing check
      const userId = authRes.data.user?.id || authRes.data.profile?.user_id;
      localStorage.setItem('user_session', JSON.stringify({ role: userRole, email: email.trim(), userId }));
      // Set flag sinkronisasi pasca-login: bulk auto upload lalu bulk auto download
      localStorage.setItem('pending_login_sync', 'true');

      // Simpan metadata otorisasi minimalis di sessionStorage (hanya role, nik, kadus flag - musnah saat tab ditutup)
      if (typeof window !== 'undefined') {
        const profileObj = authRes.data.profile;
        sessionStorage.setItem('user_profile_meta', JSON.stringify({
          role: userRole,
          nik: profileObj?.penduduk?.nik || null,
          isKadus: Boolean(profileObj?.isKadus),
          kadusDusunIds: profileObj?.kadusDusunIds || []
        }));
      }

      // 5. Redirect
      const routeMap: Record<Role, string> = {
        "administrator": "/administrator",
        "operator": "/operator",
        "kepala-desa": "/kepala-desa",
        "sekretaris-desa": "/sekretaris-desa",
        "kaur-keuangan": "/kaur-keuangan",
        "petugas-layanan": "/petugas-layanan",
        "warga": "/warga",
      };

      if (redirectPath) {
        router.push(redirectPath);
      } else {
        router.push(routeMap[userRole] || "/warga");
      }
    } catch (err: any) {
      console.error("Login error:", err);
      if (err?.message === 'TIMEOUT_LOGIN' || err?.message === 'TIMEOUT_3S') {
        const timeoutMsg = "Waktu koneksi melebihi batas (server lambat merespons). Silakan periksa kestabilan jaringan internet Anda dan coba kembali.";
        setError(timeoutMsg);
      } else {
        setError(err.message || "Gagal masuk. Periksa kembali email dan password Anda.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSeed = async () => {
    setIsSeeding(true);
    setError("");
    try {
      const res = await fetch("/api/seed2", {
        method: "POST"
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal melakukan seeding data");
      }
      alert("Seeding berhasil! Akun demo telah diperbarui di database.");
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Terjadi kesalahan saat seeding.");
    } finally {
      setIsSeeding(false);
    }
  };

  return (
    <main className="w-full min-h-screen flex bg-white">
      {/* Left Column - Branding (Hidden on mobile) */}
      <section className="hidden lg:flex lg:w-1/2 relative bg-gradient-to-br from-[#0f766e] via-[#1a8e88] to-[#084d48] overflow-hidden flex-col justify-between p-12 xl:p-16 text-white">
        {/* Background decorations */}
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-white/10 rounded-full mix-blend-overlay filter blur-3xl -translate-y-1/2 translate-x-1/3" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-[#084d48]/50 rounded-full mix-blend-multiply filter blur-3xl translate-y-1/3 -translate-x-1/4" />

        <div className="relative z-10">
          <Link href="/" className="inline-flex items-center gap-3 rounded-full bg-white/10 backdrop-blur-md px-5 py-2.5 border border-white/20 hover:bg-white/20 transition-all shadow-sm">
            <Home size={18} className="text-white" />
            <span className="text-sm font-semibold tracking-wide">Kembali ke Beranda</span>
          </Link>
        </div>

        <div className="relative z-10 max-w-lg">
          <div className="inline-flex items-center justify-center p-5 bg-white/10 rounded-2xl backdrop-blur-md border border-white/20 mb-8 shadow-2xl">
            <Shield size={48} className="text-white" />
          </div>
          <h1 className="text-5xl xl:text-6xl font-extrabold leading-tight mb-6">
            Portal Manajemen<br />Gampong Digital
          </h1>
          <p className="text-lg text-white/80 leading-relaxed mb-8">
            Platform komprehensif terpadu untuk efisiensi administrasi, pelayanan publik, dan transparansi data Gampong Jeulingke.
          </p>

          {appUrl && (
            <div className="mt-8 p-3 bg-white rounded-2xl inline-block shadow-lg">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&margin=1&data=${encodeURIComponent(appUrl)}`}
                alt="QR Code Aplikasi"
                className="w-28 h-28 xl:w-32 xl:h-32 rounded-lg"
              />
            </div>
          )}
        </div>

        <div className="relative z-10 flex items-center gap-4 text-sm text-white/60 font-medium">
          <span>&copy; {new Date().getFullYear()} Gampong Digital.</span>
          <span>•</span>
          <span>Banda Aceh</span>
        </div>
      </section>

      {/* Right Column - Login Form */}
      <section className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 xl:p-16 bg-gray-50/50">
        <div className="w-full max-w-md">
          {/* Mobile Header (Shows only on mobile) */}
          <div className="lg:hidden mb-10 text-center">
            <div className="inline-flex items-center justify-center p-4 bg-[#0f766e]/10 rounded-2xl mb-5 shadow-inner">
              <Shield size={36} className="text-[#0f766e]" />
            </div>
            <h1 className="text-3xl font-extrabold text-gray-900 mb-2">Gampong Digital</h1>
            <p className="text-gray-500 text-sm font-medium">Portal Manajemen Desa Terpadu</p>
          </div>

          <div className="mb-8">
            <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">Selamat Datang</h2>
            <p className="text-gray-500 mt-2 font-medium">Silakan masuk ke akun Anda untuk melanjutkan</p>
          </div>

          {/* Status Offline Notifier Banner */}
          {isClientOffline && (
            <div className="offline-alert-box warning mb-6 p-4 rounded-xl flex items-start gap-3 bg-amber-50 border border-amber-200 text-amber-900 animate-in fade-in">
              <WifiOff size={18} className="text-amber-600 mt-0.5 shrink-0" />
              <div className="text-xs leading-relaxed">
                <strong className="block font-bold mb-0.5">Mode Offline 0ms Aktif</strong>
                Halaman login dibuka seketika dari cache lokal. Proses verifikasi autentikasi ke server memerlukan koneksi internet aktif.
              </div>
            </div>
          )}

          <form className="space-y-6" onSubmit={handleSubmit}>
            {/* Email Input */}
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700 block">
                Alamat Email
              </label>
              <div className="relative group">
                <User size={18} className="absolute left-4 top-3.5 text-gray-400 group-focus-within:text-[#0f766e] transition-colors" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-12 pr-4 py-3.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 focus:border-[#0f766e] transition-all hover:border-gray-300 focus:bg-white shadow-sm"
                  placeholder="nama@gampong.id"
                  required
                />
              </div>
            </div>

            {/* Password Input */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-sm font-bold text-gray-700 block">
                  Kata Sandi
                </label>
              </div>
              <div className="relative group">
                <Lock size={18} className="absolute left-4 top-3.5 text-gray-400 group-focus-within:text-[#0f766e] transition-colors" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-12 pr-12 py-3.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 focus:border-[#0f766e] transition-all hover:border-gray-300 focus:bg-white shadow-sm"
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-3.5 text-gray-400 hover:text-gray-600 transition-colors focus:outline-none"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-4 rounded-xl bg-red-50 border border-red-100 flex items-start gap-3 animate-in fade-in slide-in-from-top-2">
                <div className="p-1 rounded-full bg-red-100/50 mt-0.5">
                  <Shield size={14} className="text-red-600" />
                </div>
                <p className="text-sm text-red-700 font-semibold leading-relaxed">{error}</p>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-[#0f766e] hover:bg-[#0d635c] disabled:opacity-70 disabled:cursor-not-allowed text-white font-bold py-3.5 rounded-xl transition-all duration-300 flex items-center justify-center gap-2 shadow-lg shadow-[#0f766e]/20 hover:shadow-[#0f766e]/30 hover:-translate-y-0.5"
            >
              {isLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Memverifikasi...</span>
                </>
              ) : (
                <>
                  <span>Masuk ke Sistem</span>
                  <LogIn size={18} className="ml-1" />
                </>
              )}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
