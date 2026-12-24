import assert from "node:assert/strict";

const base = process.env.AUTH_TEST_BASE_URL ?? "http://127.0.0.1:3001";
const origin = process.env.AUTH_TEST_ORIGIN ?? "https://topasufarmer.apps.grok.bot";

async function actionFields(path) {
  const page = await fetch(`${base}${path}`);
  assert.equal(page.status, 200, `${path} should load`);
  const html = await page.text();
  const action = html.match(/id&quot;:&quot;([a-f0-9]+)&quot;/)?.[1];
  const actionKey = html.match(/name="\$ACTION_KEY" value="([^"]+)"/)?.[1] ?? "";
  assert.ok(action, `${path} should include a server action id`);
  return { action, actionKey };
}

async function postForm(path, fields) {
  const { action, actionKey } = await actionFields(path);
  const body = new FormData();
  body.set("$ACTION_REF_1", "");
  body.set("$ACTION_1:0", JSON.stringify({ id: action, bound: "$@1" }));
  body.set("$ACTION_1:1", "[{}]");
  if (actionKey) body.set("$ACTION_KEY", actionKey);
  for (const [key, value] of Object.entries(fields)) body.set(key, value);
  return fetch(`${base}${path}`, {
    method: "POST",
    headers: { Origin: origin },
    body,
    redirect: "manual",
  });
}

const login = await postForm("/login", {
  email: "nobody.origin-test@example.com",
  password: "WrongPass1",
});
const loginText = await login.text();
assert.equal(login.status, 200, `login should not fail when Origin is ${origin}`);
assert.match(loginText, /Email or password is incorrect/);
assert.doesNotMatch(loginText, /Something went wrong/);

const stamp = Date.now();
const buyerEmail = `origin.buyer.${stamp}@example.com`;
const signup = await postForm("/signup", {
  name: "Origin Buyer",
  email: buyerEmail,
  phone: "+12025550185",
  password: "TestBuyer1",
  role: "farmer",
  whatsapp: "",
  facebook: "",
  instagram: "",
  x: "",
  tiktok: "",
});
assert.ok([200, 303].includes(signup.status), `buyer signup should succeed, got ${signup.status}`);
const signupText = await signup.text();
assert.doesNotMatch(signupText, /Something went wrong/);

console.log("auth origin check passed");
