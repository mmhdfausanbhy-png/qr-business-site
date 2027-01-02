import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

function read(path) {
  return readFileSync(new URL("../" + path, import.meta.url), "utf8");
}

function checkPageBindings(pagePath, scriptPath) {
  const html = read(pagePath);
  const js = read(scriptPath);
  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]));
  const referencedIds = [...js.matchAll(/document\.getElementById\(["']([^"']+)["']\)/g)]
    .map((match) => match[1]);

  assert.match(html, new RegExp('<script[^>]+type="module"[^>]+src="' + scriptPath + '"'));
  for (const id of referencedIds) {
    assert.ok(ids.has(id), pagePath + " is missing element #" + id);
  }
  assert.doesNotMatch(js, /\b(?:innerHTML|outerHTML)\s*=/, scriptPath + " must not inject HTML strings");
  assert.doesNotMatch(js, /\beval\s*\(|\bnew\s+Function\s*\(/, scriptPath + " must not evaluate dynamic code");
  return referencedIds.length;
}

const authBindings = checkPageBindings("merchant-auth.html", "merchant-auth.js");
const dashboardBindings = checkPageBindings("merchant-dashboard.html", "merchant-dashboard.js");
const auth = read("merchant-auth.js");
const dashboard = read("merchant-dashboard.js");
const client = read("supabase-client.js");
const configExample = read("supabase-config.example.js");
const ignore = read(".gitignore");
const workflow = read(".github/workflows/database-quality.yml");

for (const method of ["signUp(", "signInWithPassword(", "resetPasswordForEmail(", "resend(", "updateUser(", "getSession(", "onAuthStateChange("]) {
  assert.ok(auth.includes(method), "Authentication flow is missing " + method);
}
assert.ok(auth.includes("resendLink"), "The UI must expose confirmation-email resend");
assert.ok(auth.includes('mode === "resend") &&') && auth.includes(".test(email)"), "Confirmation resend must validate the email address");
assert.ok(auth.includes("passwordInput.value = \"\""), "Password fields must be cleared when changing auth modes");
assert.ok(read("merchant-auth.html").includes('id="resend-link"'), "Auth page is missing the resend-confirmation control");
for (const method of ["getUser(", "business_memberships", 'rpc("create_business"', 'signOut({ scope: "local" })']) {
  assert.ok(dashboard.includes(method), "Merchant workspace is missing " + method);
}
assert.ok(dashboard.includes('.eq("user_id", currentUser.id)'), "Membership query must be scoped to the verified user");
assert.ok(dashboard.includes("isCreatingStore"), "Store creation must prevent duplicate submissions");
for (const id of [
  "product-store-select", "product-form", "product-name", "product-sku",
  "product-description", "product-price", "product-available", "product-submit",
  "product-cancel-edit", "product-readonly-note", "product-list", "product-message",
  "product-refresh"
]) {
  assert.ok(read("merchant-dashboard.html").includes('id="' + id + '"'), "Product UI is missing #" + id);
}
for (const method of ['.from("products")', ".insert(payload)", ".update(payload)", ".delete()", ".eq(\"business_id\", selectedProductStoreId)"]) {
  assert.ok(dashboard.includes(method), "Product management is missing " + method);
}
assert.ok(dashboard.includes('["owner", "manager"].includes(currentProductRole())'), "Only owner and manager should manage products");
assert.ok(dashboard.includes("window.confirm("), "Product deletion must require explicit confirmation");

assert.ok(dashboard.includes("window.location.replace(\"merchant-auth.html\")"), "Protected dashboard must redirect unauthenticated users");
assert.ok(client.includes("@supabase/supabase-js@2.121.0"), "Supabase SDK must be version-pinned");
assert.ok(client.includes("persistSession: true") && client.includes("autoRefreshToken: true"), "Session persistence and refresh must be enabled");
assert.ok(configExample.includes("sb_publishable_"), "Browser config example must use a publishable key");
assert.ok(!configExample.includes("sb_secret_") && !configExample.includes("service_role"), "Browser config must not contain a secret key");
assert.ok(ignore.split(/\r?\n/).includes("/supabase-config.js"), "Local Supabase config must be git-ignored");
assert.ok(workflow.includes("node --input-type=module --check"), "CI must syntax-check browser modules");
assert.ok(read("supabase/tests/merchant_foundation.test.sql").includes("plan(32)"), "RLS regression suite is missing");

console.log("Merchant auth smoke checks passed.");
console.log("Verified HTML bindings: " + (authBindings + dashboardBindings));
console.log("Verified auth flows, session handling, store-creation guard, safe config and RLS test hook.");
