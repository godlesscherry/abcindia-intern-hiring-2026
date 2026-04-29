import { requireRole } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { ROLES } from "@/lib/workflow";

export default async function EvaluatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireRole(ROLES.EVALUATOR, ROLES.ADMIN);
  return <AppShell user={user}>{children}</AppShell>;
}
