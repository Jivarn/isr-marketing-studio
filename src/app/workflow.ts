export const states = [
  "Draft",
  "In review",
  "Approved",
  "Scheduled",
  "Published",
  "Archived",
] as const;
export type Stage = (typeof states)[number];
export type Post = {
  id: string;
  version: number;
  title: string;
  copy: string;
  tag: string;
  status: Stage;
  scheduled: string | null;
  history: { status: Stage; at: string; note: string }[];
};

export const transitions: Record<Stage, Partial<Record<Stage, string>>> = {
  Draft: { Archived: "Archive", "In review": "Send to review" },
  "In review": { Draft: "Request changes", Approved: "Approve" },
  Approved: { Draft: "Return to draft", Scheduled: "Schedule" },
  Scheduled: { Approved: "Unschedule", Published: "Mark published" },
  Published: { Archived: "Archive" },
  Archived: { Draft: "Restore draft" },
};

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-ZA", {
    timeZone: "Africa/Johannesburg",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(value));
}
