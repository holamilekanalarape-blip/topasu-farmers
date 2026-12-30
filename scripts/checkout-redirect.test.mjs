import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const actions = readFileSync(new URL("../src/app/actions.ts", import.meta.url), "utf8");

function catchBlock(marker) {
  const start = actions.indexOf(marker);
  assert.notEqual(start, -1, `missing ${marker}`);
  const catchAt = actions.indexOf("} catch (error) {", start);
  assert.notEqual(catchAt, -1, `missing catch after ${marker}`);
  const end = actions.indexOf("\n}", catchAt);
  return actions.slice(catchAt, end);
}

for (const [marker, cancel] of [
  ['revalidatePath("/seeds");', 'cancelUnpaidOrder("seed"'],
  ['revalidatePath("/market/orders");', 'cancelUnpaidOrder("market"'],
]) {
  const block = catchBlock(marker);
  const redirectAt = block.indexOf("if (isRedirectError(error)) throw error;");
  const cancelAt = block.indexOf(cancel);
  assert.notEqual(redirectAt, -1, `${marker} catch must rethrow redirects`);
  assert.notEqual(cancelAt, -1, `${marker} catch must still cancel failed checkouts`);
  assert.ok(redirectAt < cancelAt, `${marker} must rethrow the Stripe redirect before cancelling the order`);
}

const connect = actions.slice(actions.indexOf("export async function startConnectOnboardingAction"));
const createAt = connect.indexOf("stripe.accounts.create");
const tryAt = connect.indexOf("try {");
assert.ok(tryAt !== -1 && createAt > tryAt, "Connect account creation must be inside the error handler");
assert.match(connect, /connectSetupNeeded/);
