import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, FileSearch, KeyRound, ShieldAlert, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SentinelBrand } from "@/components/sentinel-brand";
import { ChatAssistant } from "@/components/chat-assistant";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SentinelAI — Find security holes in your code" },
      { name: "description", content: "Paste code and SentinelAI flags leaked secrets, injection risks and unsafe patterns, with fixes." },
      { property: "og:title", content: "SentinelAI — Find security holes in your code" },
      { property: "og:description", content: "Leaked secrets, injection risks and unsafe patterns, flagged in seconds." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const FEATURES = [
  { icon: KeyRound, title: "Leaked secrets", text: "API keys, private keys and hard-coded passwords caught before they ship." },
  { icon: ShieldAlert, title: "Injection risks", text: "SQL, shell command and HTML injection patterns flagged line by line." },
  { icon: FileSearch, title: "Clear fixes", text: "Every finding comes with severity and a plain fix you can apply right away." },
];

function Index() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <SentinelBrand />
        <Button asChild size="sm"><Link to="/console">Open console</Link></Button>
      </header>
      <main>
        <section className="bg-glow">
          <div className="mx-auto max-w-4xl px-6 pt-20 pb-24 text-center">
            <p className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 font-mono text-xs text-muted-foreground">
              <Zap className="size-3.5 text-primary" /> Instant code security review
            </p>
            <h1 className="font-display text-5xl font-bold leading-tight md:text-6xl">
              Catch security holes <span className="text-primary">before attackers do</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
              Paste any code and SentinelAI scans it for leaked secrets, injection risks and unsafe patterns, then tells you exactly how to fix them.
            </p>
            <div className="mt-10 flex justify-center gap-3">
              <Button asChild size="lg"><Link to="/console">Start a scan <ArrowRight /></Link></Button>
            </div>
          </div>
        </section>
        <section className="mx-auto grid max-w-6xl gap-4 px-6 pb-24 md:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-xl border border-border bg-card p-6">
              <f.icon className="size-6 text-primary" />
              <h2 className="mt-4 font-display text-lg font-semibold">{f.title}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{f.text}</p>
            </div>
          ))}
        </section>
      </main>
      <footer className="border-t border-border py-8 text-center text-xs text-muted-foreground">© SentinelAI</footer>
      <ChatAssistant context="The user is on the home page and has not scanned anything yet." />
    </div>
  );
}
