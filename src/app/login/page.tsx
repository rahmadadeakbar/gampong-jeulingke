import { AuthService } from "@/data/services/auth-service";
import LoginClient from "./LoginClient";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Login | Gampong Digital",
  description: "Masuk ke Portal Manajemen Gampong Digital",
};

export default async function LoginPage() {
  // Ambil data akun dummy dari Service Layer (Single Source of Truth)
  // Ini dieksekusi di Server Side saat halaman dirender
  const dummyAccounts = await AuthService.getDummyAccounts();

  return <LoginClient dummyAccounts={dummyAccounts} />;
}
