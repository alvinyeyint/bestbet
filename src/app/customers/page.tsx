import { redirect } from "next/navigation";
import { CustomerCreateForm } from "@/components/CustomerCreateForm";
import {
  agentCustomerFilter,
  requireMembership,
} from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { tReplace } from "@/lib/i18n/dictionaries";
import { getI18n } from "@/lib/i18n/locale";

export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  const membership = await requireMembership();
  if (membership.role !== "AGENT") {
    redirect("/admin");
  }

  const { dict } = await getI18n();
  const customers = await prisma.customer.findMany({
    where: agentCustomerFilter(membership),
    orderBy: { name: "asc" },
    include: {
      _count: { select: { bets: true } },
    },
  });

  return (
    <div className="space-y-4 px-4 py-4">
      <CustomerCreateForm />
      <div className="divide-y divide-[var(--line)] overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--surface)]">
        {customers.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-[var(--muted)]">
            {dict.noCustomers}
          </p>
        ) : (
          customers.map((c) => (
            <div key={c.id} className="px-4 py-3">
              <p className="font-medium text-[var(--ink)]">{c.name}</p>
              <p className="text-xs text-[var(--muted)]">
                {c.phone || dict.noPhone} ·{" "}
                {tReplace(
                  c._count.bets === 1 ? dict.betsCount : dict.betsCountPlural,
                  { count: c._count.bets },
                )}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
