import { getCurrentUser } from "@/lib/auth";
import {
  ASSISTANT_MAX_CHARS,
  ASSISTANT_MAX_HISTORY,
  ASSISTANT_RATE_LIMIT,
  ASSISTANT_UNAVAILABLE,
  assistantRateLimited,
  cleanAssistantText,
  recordAssistantAttempt,
  streamAssistantReply,
  type AssistantTurn,
} from "@/lib/assistant";
import { clientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

function sameOriginRequest(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return false;
  return true;
}

function textResponse(message: string, status = 200) {
  return new Response(message, {
    status,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(request: Request) {
  if (!sameOriginRequest(request)) return textResponse("This request could not be accepted.", 403);

  const raw = await request.text();
  if (raw.length > 8000) return textResponse("Please shorten your question.", 400);

  let body: { message?: unknown; history?: unknown };
  try {
    body = JSON.parse(raw) as { message?: unknown; history?: unknown };
  } catch {
    return textResponse("Please send a question.", 400);
  }

  const message = cleanAssistantText(typeof body.message === "string" ? body.message : "");
  if (!message) return textResponse("Please enter a question.", 400);
  if (typeof body.message === "string" && body.message.trim().length > ASSISTANT_MAX_CHARS) {
    return textResponse(`Please keep questions under ${ASSISTANT_MAX_CHARS} characters.`, 400);
  }

  const history = Array.isArray(body.history) ? body.history.slice(-ASSISTANT_MAX_HISTORY) : [];
  const turns: AssistantTurn[] = [];
  for (const item of history) {
    if (!item || typeof item !== "object") continue;
    const role = (item as { role?: unknown }).role;
    const content = (item as { content?: unknown }).content;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string") continue;
    const cleaned = cleanAssistantText(content, role === "user" ? ASSISTANT_MAX_CHARS : 2000);
    if (cleaned) turns.push({ role, content: cleaned });
  }
  turns.push({ role: "user", content: message });

  const user = await getCurrentUser().catch(() => null);
  const ip = await clientIp();
  if (await assistantRateLimited(ip, user?.id ?? null)) {
    return textResponse(ASSISTANT_RATE_LIMIT, 429);
  }
  await recordAssistantAttempt(ip, user?.id ?? null);

  try {
    const upstream = await streamAssistantReply(turns);
    if (!upstream.ok) {
      const response = textResponse(ASSISTANT_UNAVAILABLE, 503);
      response.headers.set("X-Topasu-Assistant", upstream.reason);
      return response;
    }

    const encoder = new TextEncoder();
    const decoder = new TextDecoder();
    const stream = new ReadableStream({
      async start(controller) {
        const reader = upstream.body.getReader();
        let buffer = "";
        let wrote = false;
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() ?? "";
            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed.startsWith("data:")) continue;
              const data = trimmed.slice(5).trim();
              if (!data || data === "[DONE]") continue;
              try {
                const parsed = JSON.parse(data) as { choices?: { delta?: { content?: string } }[] };
                const piece = parsed.choices?.[0]?.delta?.content;
                if (piece) {
                  wrote = true;
                  controller.enqueue(encoder.encode(piece));
                }
              } catch {
                // Ignore a partial or malformed stream line.
              }
            }
          }
          if (!wrote) controller.enqueue(encoder.encode(ASSISTANT_UNAVAILABLE));
        } catch {
          if (!wrote) controller.enqueue(encoder.encode(ASSISTANT_UNAVAILABLE));
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    const response = textResponse(ASSISTANT_UNAVAILABLE, 503);
    response.headers.set("X-Topasu-Assistant", "server-error");
    return response;
  }
}
