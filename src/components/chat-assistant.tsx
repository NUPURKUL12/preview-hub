import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Bot, ImagePlus, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

interface Msg {
  role: "user" | "assistant";
  content: string;
  image?: string;
}

const ERRORS: Record<number, string> = {
  429: "The assistant is busy right now. Please wait a moment and try again.",
  402: "The assistant has run out of AI credits for this workspace.",
};

export function ChatAssistant({ context, attach }: { context: string; attach?: { image: string; id: number } }) {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([
    { role: "assistant", content: "Hi! I'm **Sentinel**. Ask me how to use the scanner, what a finding means, or attach a screenshot and I'll take a look." },
  ]);
  const [text, setText] = useState("");
  const [image, setImage] = useState<string>();
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (attach) {
      setImage(attach.image);
      setOpen(true);
    }
  }, [attach]);

  const pickImage = (f: File | undefined) => {
    if (!f || !f.type.startsWith("image/")) return;
    const r = new FileReader();
    r.onload = () => setImage(String(r.result));
    r.readAsDataURL(f);
  };

  const send = async () => {
    if (busy || (!text.trim() && !image)) return;
    const userMsg: Msg = image ? { role: "user", content: text.trim(), image } : { role: "user", content: text.trim() };
    const history = [...msgs.slice(1), userMsg];
    setMsgs((m) => [...m, userMsg, { role: "assistant", content: "" }]);
    setText("");
    setImage(undefined);
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: history, context }),
      });
      if (!res.ok || !res.body) throw new Error(ERRORS[res.status] ?? "The assistant couldn't answer. Please try again.");
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = dec.decode(value, { stream: true });
        setMsgs((m) => {
          const copy = [...m];
          const last = copy[copy.length - 1];
          if (last) copy[copy.length - 1] = { ...last, content: last.content + chunk };
          return copy;
        });
        endRef.current?.scrollIntoView({ block: "end" });
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Something went wrong.";
      setMsgs((m) => [...m.slice(0, -1), { role: "assistant", content: `_${msg}_` }]);
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <Button className="fixed right-6 bottom-6 z-50 rounded-full shadow-lg" size="lg" onClick={() => setOpen(true)}>
        <Bot /> Ask Sentinel
      </Button>
    );
  }

  return (
    <div className="fixed right-6 bottom-6 z-50 flex h-[560px] w-[380px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-xl border border-border bg-card shadow-2xl">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <span className="flex items-center gap-2 font-display font-semibold"><Bot className="size-5 text-primary" /> Sentinel assistant</span>
        <Button variant="ghost" size="icon" aria-label="Close assistant" onClick={() => setOpen(false)}><X /></Button>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {msgs.map((m, i) => (
          <div key={i} className={m.role === "user" ? "ml-8 rounded-lg bg-primary/15 p-3 text-sm" : "mr-4 text-sm"}>
            {m.image && <img src={m.image} alt="Attached" className="mb-2 max-h-40 rounded" />}
            {m.role === "assistant" ? (
              <div className="prose prose-sm prose-invert max-w-none [&_pre]:overflow-x-auto [&_pre]:rounded [&_pre]:bg-muted [&_pre]:p-2">
                <ReactMarkdown>{m.content || "…"}</ReactMarkdown>
              </div>
            ) : (
              m.content
            )}
          </div>
        ))}
        <div ref={endRef} />
      </div>
      <div className="border-t border-border p-3">
        {image && (
          <div className="relative mb-2 inline-block">
            <img src={image} alt="To send" className="h-16 rounded" />
            <button className="absolute -top-2 -right-2 rounded-full bg-background p-0.5" aria-label="Remove image" onClick={() => setImage(undefined)}><X className="size-3" /></button>
          </div>
        )}
        <div className="flex items-end gap-2">
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { pickImage(e.target.files?.[0]); e.target.value = ""; }} />
          <Button variant="ghost" size="icon" aria-label="Attach image" onClick={() => fileRef.current?.click()}><ImagePlus /></Button>
          <Textarea
            aria-label="Message"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }}
            placeholder="Ask anything…"
            className="min-h-10 resize-none text-sm"
            rows={1}
          />
          <Button size="icon" aria-label="Send" disabled={busy} onClick={() => void send()}><Send /></Button>
        </div>
      </div>
    </div>
  );
}
