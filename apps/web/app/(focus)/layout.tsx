import { RequireAuth } from "@/components/shell";
import { OfflineBanner } from "@/components/kit";

/** Full-screen flows (practice session, exam attempt): no tab bar, no sidebar. */
export default function FocusLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth>
      <OfflineBanner />
      <main>{children}</main>
    </RequireAuth>
  );
}
