import { LogoMark } from "@/components/layout/logo";

export function AuthCard({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <main className="flex flex-1 items-start justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <LogoMark className="size-7" />
        <h1 className="mt-4 text-lg font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 text-[13px] text-fg-muted">{description}</p>
        <div className="mt-6 space-y-3">{children}</div>
        <p className="mt-6 rounded-md bg-surface-2 px-3 py-2 text-[12px] text-fg-muted">
          Accounts arrive in the next milestone. For now, open the demo workspaces from the menu.
        </p>
      </div>
    </main>
  );
}
