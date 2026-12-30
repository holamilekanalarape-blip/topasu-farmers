import { NextResponse } from "next/server";
import { ensureDatabase, query } from "@/lib/db";
import { cancelUnpaidBySession, markCheckoutPaid, syncConnectAccount } from "@/lib/payments";
import { getStripe, stripeWebhookSecret } from "@/lib/stripe";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const stripe = getStripe();
  const secret = stripeWebhookSecret();
  if (!stripe || !secret) {
    return NextResponse.json({ ok: false, code: "unconfigured" }, { status: 503 });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const payload = await request.text();
  let event;
  try {
    event = stripe.webhooks.constructEvent(payload, signature, secret);
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  await ensureDatabase();
  const seen = await query("select id from stripe_events where id = $1", [event.id]);
  if (seen.rowCount) {
    return NextResponse.json({ ok: true, duplicate: true });
  }

  try {
    let sessionId = "";
    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      sessionId = session.id ?? "";
      if (session.payment_status === "paid" && session.id) {
        const intent = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id ?? "";
        await markCheckoutPaid(session.id, intent);
      }
    } else if (event.type === "checkout.session.expired") {
      const session = event.data.object;
      sessionId = session.id ?? "";
      if (session.id) await cancelUnpaidBySession(session.id);
    } else if (event.type === "account.updated") {
      const account = event.data.object;
      if (account.id) await syncConnectAccount(account.id);
    }

    await query(
      "insert into stripe_events (id, type, session_id) values ($1, $2, $3) on conflict (id) do nothing",
      [event.id, event.type, sessionId],
    );
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
