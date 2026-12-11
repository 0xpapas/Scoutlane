"use client";
import { Button } from "@/components/ui/button";

export default function ErrorBoundary({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto max-w-md flex-1 px-4 py-16 text-center">
      <h1 className="text-lg font-semibold">Something went wrong</h1>
      <p className="mt-1 text-[13px] text-fg-muted">The error was logged. Reference: <span className="font-mono">{error.digest ?? "n/a"}</span></p>
      <Button onClick={reset} className="mt-4">Try again</Button>
    </main>
  );
}
