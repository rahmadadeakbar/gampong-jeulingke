import DashboardHeader from '@/components/dashboard/DashboardHeader';
import DashboardNav from '@/components/dashboard/DashboardNav';

export default function SekretarisDesaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-gray-50 to-gray-100 pb-20 md:pb-0">
      <DashboardHeader />
      <DashboardNav />
      <div>{children}</div>
    </div>
  );
}
