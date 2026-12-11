import { Card, CardBody, CardHeader } from "@/components/ui/card";

/** Settings sections that depend on real accounts (Milestone 2). Shows what will be there. */
export function SettingsSections({ sections }: { sections: { title: string; body: string; items: string[] }[] }) {
  return (
    <div className="space-y-4">
      {sections.map((s) => (
        <Card key={s.title}>
          <CardHeader title={s.title} description={s.body} />
          <CardBody>
            <ul className="grid gap-1.5 text-[13px] text-fg-muted sm:grid-cols-2">
              {s.items.map((i) => <li key={i} className="flex justify-between gap-2 rounded-md bg-surface-2 px-3 py-1.5"><span>{i}</span><span className="text-[11.5px] text-fg-subtle">With accounts</span></li>)}
            </ul>
          </CardBody>
        </Card>
      ))}
    </div>
  );
}
