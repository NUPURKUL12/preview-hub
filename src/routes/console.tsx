import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { CheckCircle2, FileCode2, FileQuestion, ImageIcon, ScanSearch, Upload, X } from "lucide-react";
import { ChatAssistant } from "@/components/chat-assistant";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { SentinelBrand } from "@/components/sentinel-brand";
import { riskScore, scanCode, sortFindings, SEVERITY_ORDER, type Finding, type Severity } from "@/lib/scanner";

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

interface Uploaded {
  name: string;
  kind: "code" | "image" | "other";
  text?: string;
  url?: string;
}

const MAX_TEXT = 2_000_000;

function readFile(f: File): Promise<Uploaded> {
  return new Promise((resolve) => {
    const r = new FileReader();
    if (f.type.startsWith("image/")) {
      r.onload = () => resolve({ name: f.name, kind: "image", url: String(r.result) });
      r.readAsDataURL(f);
      return;
    }
    if (f.size > MAX_TEXT) return resolve({ name: f.name, kind: "other" });
    r.onload = () => {
      const text = String(r.result);
      // Binary files (zip, pdf, exe…) contain NUL bytes; they can't be pattern-scanned.
      resolve(text.includes("\u0000") ? { name: f.name, kind: "other" } : { name: f.name, kind: "code", text });
    };
    r.readAsText(f);
  });
}

function Console() {
  const [code, setCode] = useState("");
  const [files, setFiles] = useState<Uploaded[]>([]);
  const [findings, setFindings] = useState<Finding[] | null>(null);
  const [attach, setAttach] = useState<{ image: string; id: number }>();
  const [dragging, setDragging] = useState(false);
  const score = findings ? riskScore(findings) : null;

  const addFiles = async (list: FileList | null) => {
    if (!list) return;
    const read = await Promise.all(Array.from(list).map(readFile));
    setFiles((prev) => [...prev, ...read]);
  };

  const runScan = () => {
    const all = [...(code.trim() ? scanCode(code, "Pasted code") : [])];
    for (const f of files) if (f.kind === "code" && f.text) all.push(...scanCode(f.text, f.name));
    setFindings(sortFindings(all));
  };

  const canScan = code.trim() !== "" || files.some((f) => f.kind === "code");
  const context = findings
    ? `Score ${score}/100. Findings:\n${findings.slice(0, 30).map((f) => `- [${f.severity}] ${f.title} (${f.file ?? ""} line ${f.line}): ${f.snippet}`).join("\n")}`
    : "No scan run yet.";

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
            className="min-h-[300px] font-mono text-sm"
          />
          <label
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => { e.preventDefault(); setDragging(false); void addFiles(e.dataTransfer.files); }}
            className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border border-dashed p-5 text-center text-sm transition-colors ${dragging ? "border-primary bg-primary/10" : "border-border hover:border-primary/60"}`}
          >
            <Upload className="size-5 text-primary" />
            <span className="font-medium">Upload files or images</span>
            <span className="text-xs text-muted-foreground">Drop any files here or click to choose. Code and text files get scanned; images can be explained by the assistant.</span>
            <input type="file" multiple hidden aria-label="Upload files" onChange={(e) => { void addFiles(e.target.files); e.target.value = ""; }} />
          </label>
          {files.length > 0 && (
            <ul className="flex flex-col gap-2">
              {files.map((f, i) => (
                <li key={i} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-border bg-card p-2 text-sm">
                  {f.kind === "image" && f.url ? (
                    <img src={f.url} alt={f.name} className="size-10 rounded object-cover" />
                  ) : f.kind === "code" ? (
                    <FileCode2 className="m-2 size-6 text-primary" />
                  ) : (
                    <FileQuestion className="m-2 size-6 text-muted-foreground" />
                  )}
                  <div className="min-w-0">
                    <div className="truncate font-medium">{f.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {f.kind === "code" ? "Will be scanned" : f.kind === "image" ? "Image" : "Contents can't be scanned"}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {f.kind === "image" && f.url && (
                      <Button variant="ghost" size="sm" onClick={() => setAttach({ image: f.url ?? "", id: Date.now() })}>
                        <ImageIcon /> Explain
                      </Button>
                    )}
                    <Button variant="ghost" size="icon" aria-label={`Remove ${f.name}`} onClick={() => setFiles((p) => p.filter((_, j) => j !== i))}>
                      <X />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Button onClick={runScan} disabled={!canScan}>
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
                        <span className="ml-auto shrink-0 font-mono text-xs text-muted-foreground">{f.file ? `${f.file} · ` : ""}line {f.line}</span>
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
      <ChatAssistant context={context} {...(attach ? { attach } : {})} />
    </div>
  );
}
