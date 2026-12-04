import { OfflineBanner } from "@/components/kit";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <OfflineBanner />
      <main className="solo">{children}</main>
    </>
  );
}
