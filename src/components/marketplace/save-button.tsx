"use client";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { useTransition } from "react";
import { toggleSaveAction } from "@/server/actions";
import { cn } from "@/lib/utils";

export function SaveButton({ campaignId, saved, className }: { campaignId: string; saved: boolean; className?: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(() => toggleSaveAction(campaignId))}
      aria-pressed={saved}
      aria-label={saved ? "Remove from saved campaigns" : "Save campaign"}
      className={cn("inline-flex size-7 items-center justify-center rounded-md text-fg-muted hover:bg-surface-2 hover:text-fg disabled:opacity-50", className)}
    >
      {saved ? <BookmarkCheck className="size-4 text-fg" /> : <Bookmark className="size-4" />}
    </button>
  );
}
