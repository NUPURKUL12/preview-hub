import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { CheckCircle2, ScanSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { SentinelBrand } from "@/components/sentinel-brand";
import { riskScore, scanCode, SEVERITY_ORDER, type Finding, type Severity } from "@/lib/scanner";

export const Route = createFileRoute("/console")({
  head: () => ({
    meta: [
      { title: "Security console — SentinelAI" },
      { name: "description", content: "Scan code for secrets, injection risks and unsafe patterns." },
      { property: "og:title", content: "Security console — SentinelAI" },
      { property: "og:description", content: "Scan code for secrets, injection risks and unsafe patterns." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Console,
});

const SAMPLE = `const AWS_KEY = "AKIAIOSFODNN7EXAMPLE";
const password = "hunter2secret";

app.get("/user", (req, res) => {
  db.query("SELECT * FROM users WHERE id = " + req.query.id);
  res.send(eval(req.query.expr));
});

el.innerHTML = userInput;
const hash = crypto.createHash("md5");
fetch("http://api.example.com/data");`;

const SEV_STYLE: Record<Severity, string> = {
  critical: "bg-destructive text-destructive-foreground",
  high: "bg-destructive/20 text-destructive",
  medium: "bg-warning/20 text-warning",
  low: "bg-secondary text-muted-foreground",
};

function Console() {
  const [code, setCode] = useState("");
  const [findings, setFindings] = useState<Finding[] | null>(null);
  const score = findings ? riskScore(findings) : null;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link to="/"><SentinelBrand /></Link>
          <span className="font-mono text-xs text-muted-foreground">Security console</span>
        </div>
      </header>
      <main className="mx-auto grid max-w-6xl gap-6 px-6 py-8 lg:grid-cols-2">
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h1 className="font-display text-xl font-semibold">Code to scan</h1>
            <Button variant="ghost" size="sm" onClick={() => setCode(SAMPLE)}>Load sample</Button>
          </div>
          <Textarea
            aria-label="Code to scan"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Paste your code here…"
            className="min-h-[420px] font-mono text-sm"
          />
          <Button onClick={() => setFindings(scanCode(code))} disabled={!code.trim()}>
            <ScanSearch /> Scan code
          </Button>
        </section>
        <section className="flex flex-col gap-3">
          <h2 className="font-display text-xl font-semibold">Findings</h2>
          {findings === null ? (
            <div className="grid min-h-[420px] place-items-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
              Results appear here after a scan.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-5 gap-2">
                <div className="rounded-lg border border-border bg-card p-3 text-center">
                  <div className="font-display text-2xl font-bold text-primary">{score}</div>
                  <div className="text-xs text-muted-foreground">Score</div>
                </div>
                {SEVERITY_ORDER.map((s) => (
                  <div key={s} className="rounded-lg border border-border bg-card p-3 text-center">
                    <div className="font-display text-2xl font-bold">{findings.filter((f) => f.severity === s).length}</div>
                    <div className="text-xs capitalize text-muted-foreground">{s}</div>
                  </div>
                ))}
              </div>
              {findings.length === 0 ? (
                <div className="flex items-center gap-2 rounded-xl border border-border bg-card p-6 text-success">
                  <CheckCircle2 /> No issues found.
                </div>
              ) : (
                <ul className="flex flex-col gap-2">
                  {findings.map((f, i) => (
                    <li key={i} className="rounded-xl border border-border bg-card p-4">
                      <div className="flex items-center gap-2">
                        <span className={`rounded px-2 py-0.5 text-xs font-semibold uppercase ${SEV_STYLE[f.severity]}`}>{f.severity}</span>
                        <span className="min-w-0 truncate font-medium">{f.title}</span>
                        <span className="ml-auto shrink-0 font-mono text-xs text-muted-foreground">line {f.line}</span>
                      </div>
                      <pre className="mt-2 overflow-x-auto rounded bg-muted p-2 font-mono text-xs">{f.snippet}</pre>
                      <p className="mt-2 text-sm text-muted-foreground">{f.fix}</p>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </section>
      </main>
    </div>
  );
}
