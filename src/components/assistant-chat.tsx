"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";

type ChatMessage = { role: "user" | "assistant"; content: string };

const MAX_CHARS = 800;

function renderContent(content: string) {
  const parts = content.split(/(\/(?:seeds|market)\/[0-9a-f-]{36})/gi);
  return parts.map((part, index) => {
    if (/^\/(?:seeds|market)\/[0-9a-f-]{36}$/i.test(part)) {
      return <Link key={`${part}-${index}`} href={part}>{part}</Link>;
    }
    return <span key={`${index}-${part.slice(0, 12)}`}>{part}</span>;
  });
}

export function AssistantChat({ compact = false }: { compact?: boolean }) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content: "Ask about crops, seeds, planting by state and season, the seed shop, the US farm market, or loan applications.",
    },
  ]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, pending]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const message = draft.trim();
    if (!message || pending) return;
    setDraft("");
    setPending(true);
    const history = messages.filter((item) => item.role === "user" || item.content.length > 0).slice(-6);
    setMessages((current) => [...current, { role: "user", content: message }, { role: "assistant", content: "" }]);

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, history }),
      });
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let text = "";
      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          text += decoder.decode(value, { stream: true });
          const snapshot = text;
          setMessages((current) => {
            const next = [...current];
            next[next.length - 1] = { role: "assistant", content: snapshot };
            return next;
          });
        }
      } else {
        text = await response.text();
      }
      if (!text.trim()) text = "Ask Topasu is unavailable right now. Please try again in a few minutes.";
      setMessages((current) => {
        const next = [...current];
        next[next.length - 1] = { role: "assistant", content: text };
        return next;
      });
    } catch {
      setMessages((current) => {
        const next = [...current];
        next[next.length - 1] = {
          role: "assistant",
          content: "Ask Topasu is unavailable right now. Please try again in a few minutes.",
        };
        return next;
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={`assistant-chat${compact ? " assistant-chat-compact" : ""}`}>
      <div className="assistant-log" aria-live="polite">
        {messages.map((message, index) => (
          <div key={`${message.role}-${index}`} className={`assistant-bubble assistant-${message.role}`}>
            {renderContent(message.content || (pending && index === messages.length - 1 ? "…" : ""))}
          </div>
        ))}
        <div ref={endRef} />
      </div>
      <p className="muted small">
        Loan applications are reviewed with licensed lending partners. Topasu never promises approval. This chat is general information, not financial or legal advice.
      </p>
      <form onSubmit={onSubmit} className="assistant-form">
        <textarea
          id={compact ? "assistant-compact-input" : "assistant-input"}
          aria-label="Ask Topasu"
          value={draft}
          maxLength={MAX_CHARS}
          rows={compact ? 2 : 3}
          placeholder="Ask about planting, seeds, the market, or loans"
          onChange={(event) => setDraft(event.target.value)}
        />
        <button className="btn btn-forest" type="submit" disabled={pending || !draft.trim()}>
          {pending ? "Asking…" : "Send"}
        </button>
      </form>
    </div>
  );
}
