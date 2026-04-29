import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { CreateUserForm } from "./CreateUserForm";
import { ROLES } from "@/lib/workflow";
import { formatDate } from "@/lib/utils";

export default async function UsersPage() {
  const users = await prisma.user.findMany({
    where: { role: { in: [ROLES.ADMIN, ROLES.EVALUATOR] } },
    orderBy: [{ role: "asc" }, { fullName: "asc" }],
  });
  return (
    <div className="space-y-6">
      <PageHeader
        title="Users"
        description="Admins and evaluators with platform access."
      />
      <div className="card card-body">
        <CreateUserForm />
      </div>

      {users.length === 0 ? (
        <EmptyState title="No users yet" />
      ) : (
        <div className="card overflow-hidden">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Evaluator role</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="font-medium text-slate-900">{u.fullName}</td>
                  <td>{u.email}</td>
                  <td>
                    <span className="badge border-brand-200 bg-brand-50 text-brand-700">
                      {u.role}
                    </span>
                  </td>
                  <td>{u.evaluatorRole ?? "—"}</td>
                  <td className="text-slate-500">{formatDate(u.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
