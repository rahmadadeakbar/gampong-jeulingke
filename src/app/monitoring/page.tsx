import Link from "next/link";

const villages = [
  { name: "Gampong Pante", package: "Enterprise", users: 27, services: "99.98%", status: "Sehat" },
  { name: "Gampong Blang", package: "Pro", users: 14, services: "99.91%", status: "Sehat" },
  { name: "Gampong Lamteh", package: "Basic", users: 9, services: "99.76%", status: "Perlu Review" },
  { name: "Gampong Meunasah", package: "Pro", users: 18, services: "99.89%", status: "Sehat" },
  { name: "Gampong Alue", package: "Enterprise", users: 34, services: "99.99%", status: "Sehat" },
  { name: "Gampong Kuta", package: "Basic", users: 11, services: "99.67%", status: "Perlu Review" },
];

const steps = [
  "Registrasi tenant desa dan verifikasi data instansi.",
  "Aktivasi subdomain, role pengguna, serta paket langganan.",
  "Setup modul layanan berdasarkan kebutuhan desa.",
  "Monitoring penggunaan, tagihan, dan performa layanan secara berkala.",
];

export default function MonitoringPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <header className="panel-surface rounded-[24px] border px-6 py-6">
        <p className="font-mono text-xs uppercase tracking-[0.28em] text-primary">SaaS Control Center</p>
        <h1 className="mt-3 text-3xl font-semibold sm:text-4xl">Monitoring Multi-Desa Berbasis Langganan</h1>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-muted sm:text-base">
          Halaman ini menampilkan konsep pusat kontrol untuk memantau operasional setiap desa pelanggan: status layanan,
          penggunaan akun, serta paket berlangganan. Struktur ini bisa dilanjutkan ke integrasi billing dan alerting.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/monitoring/surat-keterangan"
            className="inline-flex rounded-full bg-orange-500 px-5 py-2.5 text-sm font-bold text-white transition-all hover:bg-orange-600 hover:shadow-lg"
          >
            Persetujuan Surat Keterangan
          </Link>
          <Link
            href="/administrator"
            className="inline-flex rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-strong"
          >
            Kembali ke Administrator
          </Link>
          <Link
            href="/"
            className="inline-flex rounded-full border border-line bg-white px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-[#eff6f4]"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </header>

      <section className="mt-6 grid gap-4 sm:grid-cols-3">
        <article className="panel-surface rounded-[20px] border p-5">
          <p className="text-sm text-muted">Total Tenant</p>
          <p className="mt-3 text-4xl font-semibold text-primary">36</p>
          <p className="mt-2 text-sm text-muted">Desa aktif berlangganan</p>
        </article>
        <article className="panel-surface rounded-[20px] border p-5">
          <p className="text-sm text-muted">MRR Estimasi</p>
          <p className="mt-3 text-4xl font-semibold text-primary">Rp 54,2 Jt</p>
          <p className="mt-2 text-sm text-muted">Pendapatan bulanan berulang</p>
        </article>
        <article className="panel-surface rounded-[20px] border p-5">
          <p className="text-sm text-muted">Health Score</p>
          <p className="mt-3 text-4xl font-semibold text-primary">97/100</p>
          <p className="mt-2 text-sm text-muted">Rata-rata performa layanan tenant</p>
        </article>
      </section>

      <section className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <article className="panel-surface rounded-[24px] border p-5 sm:p-6">
          <h2 className="text-xl font-semibold">Status Tenant Desa</h2>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[650px] border-separate border-spacing-y-2">
              <thead>
                <tr>
                  <th className="px-3 py-2 text-left text-xs uppercase tracking-[0.16em] text-muted">Desa</th>
                  <th className="px-3 py-2 text-left text-xs uppercase tracking-[0.16em] text-muted">Paket</th>
                  <th className="px-3 py-2 text-left text-xs uppercase tracking-[0.16em] text-muted">User Aktif</th>
                  <th className="px-3 py-2 text-left text-xs uppercase tracking-[0.16em] text-muted">Uptime</th>
                  <th className="px-3 py-2 text-left text-xs uppercase tracking-[0.16em] text-muted">Status</th>
                </tr>
              </thead>
              <tbody>
                {villages.map((village) => (
                  <tr key={village.name} className="rounded-xl bg-white">
                    <td className="rounded-l-xl px-3 py-3 text-sm font-semibold text-foreground">{village.name}</td>
                    <td className="px-3 py-3 text-sm text-foreground">{village.package}</td>
                    <td className="px-3 py-3 text-sm text-foreground">{village.users}</td>
                    <td className="px-3 py-3 text-sm text-foreground">{village.services}</td>
                    <td className="rounded-r-xl px-3 py-3 text-sm">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          village.status === "Sehat" ? "bg-[#e4f5ef] text-[#0f766e]" : "bg-[#fff4dc] text-[#b66a10]"
                        }`}
                      >
                        {village.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

        <article className="panel-surface rounded-[24px] border p-5 sm:p-6">
          <h2 className="text-xl font-semibold">Alur SaaS Berlangganan</h2>
          <ul className="mt-5 space-y-3">
            {steps.map((step, index) => (
              <li key={step} className="flex gap-3 rounded-xl border border-line bg-white p-3">
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-white">
                  {index + 1}
                </span>
                <p className="text-sm leading-7 text-muted">{step}</p>
              </li>
            ))}
          </ul>
        </article>
      </section>
    </main>
  );
}
