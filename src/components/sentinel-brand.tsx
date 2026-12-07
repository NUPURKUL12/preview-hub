import { Code2, ShieldCheck } from "lucide-react";

export function SentinelBrand() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="relative grid size-8 place-items-center rounded-lg border border-primary/40 bg-primary/10" aria-hidden="true">
        <ShieldCheck className="size-5 text-primary" />
        <Code2 className="absolute -right-1 -bottom-1 size-3.5 rounded-sm bg-background text-primary" />
      </span>
      <span className="font-display text-base font-semibold text-foreground">
        Sentinel<span className="text-primary">AI</span>
      </span>
    </span>
  );
}
