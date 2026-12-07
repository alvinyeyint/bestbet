import { CreateAgentForm } from "@/components/CreateAgentForm";
import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { getI18n } from "@/lib/i18n/locale";

export const dynamic = "force-dynamic";

export default async function AdminAgentsPage() {
  const membership = await requireRole("ADMIN");
  const { dict } = await getI18n();

  const agents = await prisma.agentProfile.findMany({
    where: { organizationId: membership.organizationId },
    include: { membership: true },
    orderBy: { name: "asc" },
  });

  return (
    <div className="space-y-4 px-4 py-4">
      <div>
        <h2 className="text-lg font-semibold text-[var(--ink)]">
          {dict.agentsTitle}
        </h2>
        <p className="text-sm text-[var(--muted)]">{dict.agentsSubtitle}</p>
      </div>

      <CreateAgentForm
        labels={{
          title: dict.createAgent,
          subtitle: dict.createAgentHint,
          name: dict.name,
          email: dict.email,
          password: dict.password,
          create: dict.createAgent,
          creating: dict.saving,
          success: dict.agentCreated,
          shareHint: dict.agentShareHint,
          copy: dict.copyCredentials,
          copied: dict.copied,
        }}
      />

      <div className="divide-y divide-[var(--line)] overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--surface)]">
        {agents.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-[var(--muted)]">
            {dict.noAgents}
          </p>
        ) : (
          agents.map((agent) => (
            <div key={agent.id} className="px-4 py-3">
              <p className="font-medium text-[var(--ink)]">{agent.name}</p>
              <p className="text-xs text-[var(--muted)]">
                {agent.email || dict.inviteActive}
                {agent.membership ? ` · ${dict.inviteActive}` : ""}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
