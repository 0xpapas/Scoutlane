import { Plus, UserPlus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Container, PageHeader } from "@/components/layout/site-header";
import { PipelineBoard } from "@/components/dashboard/pipeline-board";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Money } from "@/components/ui/misc";
import { Stat, StatGrid } from "@/components/ui/stat";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { formatDate } from "@/lib/utils";
import { getEmployerWorkspace } from "@/server/queries";

export const metadata: Metadata = { title: "Employer dashboard" };

const BOUNTY_TONE = { published: "success", pending_review: "warning", draft: "neutral", paused: "neutral", closed: "neutral", filled: "info", rejected: "danger" } as const;

export default async function EmployerDashboard() {
  const ws = await getEmployerWorkspace();
  const active = ws.submissions.filter((s) => !["rejected", "withdrawn", "bounty_paid"].includes(s.status));
  const interviewing = ws.submissions.filter((s) => ["interviewing", "final_interview"].includes(s.status)).length;
  const owed = ws.obligations.filter((l) => l.status !== "paid" && l.status !== "void").reduce((n, l) => n - l.amountCents, 0);

  return (
    <Container className="space-y-6">
      <PageHeader
        eyebrow={`${ws.org.name} · signed in as ${ws.contactName} (demo)`}
        title="Hiring overview"
        actions={<>
          <Button size="sm"><UserPlus />Invite teammate</Button>
          <ButtonLink href="/employer/bounties/new" variant="primary" size="sm"><Plus />New bounty</ButtonLink>
        </>}
      />
      <StatGrid>
        <Stat label="Open bounties" value={ws.bounties.filter((b) => b.status === "published").length} detail={`${ws.bounties.length} total`} />
        <Stat label="Active candidates" value={active.length} detail={`${ws.awaitingConsent} awaiting candidate consent`} />
        <Stat label="Interviewing" value={interviewing} />
        <Stat label="Payment obligations" value={<Money cents={owed} />} detail="Simulated · due after guarantee" />
      </StatGrid>

      <Card>
        <CardHeader title="Candidate pipeline" description="All bounties. Submissions appear once the candidate has confirmed consent." />
        <div className="p-3"><PipelineBoard items={ws.submissions} /></div>
      </Card>

      <Card>
        <CardHeader title="Bounties" />
        <Table>
          <thead><tr><Th>Role</Th><Th>Status</Th><Th className="text-right">Bounty</Th><Th className="text-right">Submissions</Th><Th>Closes</Th></tr></thead>
          <tbody>
            {ws.bounties.map((b) => (
              <Tr key={b.id}>
                <Td><Link href={`/bounties/${b.id}`} className="font-medium hover:underline">{b.title}</Link><div className="font-mono text-[11.5px] text-fg-subtle">{b.id}</div></Td>
                <Td><Badge tone={BOUNTY_TONE[b.status]}>{b.status.replace("_", " ")}</Badge></Td>
                <Td className="text-right"><Money cents={b.bountyCents} /></Td>
                <Td className="text-right font-mono tabular">{b.submissionsCount}</Td>
                <Td className="text-fg-muted">{formatDate(b.closesAt)}</Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </Container>
  );
}
