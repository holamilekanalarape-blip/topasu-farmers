"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { AssistantChat } from "./assistant-chat";

export function AskTopasu() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  if (pathname === "/assistant") return null;

  return (
    <div className="ask-topasu">
      {open ? (
        <div className="ask-panel" role="dialog" aria-label="Ask Topasu">
          <div className="ask-panel-head">
            <strong>Ask Topasu</strong>
            <div className="ask-panel-actions">
              <Link href="/assistant">Open full page</Link>
              <button className="text-btn" type="button" onClick={() => setOpen(false)}>Close</button>
            </div>
          </div>
          <AssistantChat compact />
        </div>
      ) : null}
      <button className="ask-fab" type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open}>
        Ask Topasu
      </button>
    </div>
  );
}
