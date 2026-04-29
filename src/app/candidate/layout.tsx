import { requireRole } from "@/lib/auth";
import { ROLES } from "@/lib/workflow";
import { AppShell } from "@/components/AppShell";

export default async function CandidateLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireRole(ROLES.CANDIDATE);
  return <AppShell user={user}>{children}</AppShell>;
}
