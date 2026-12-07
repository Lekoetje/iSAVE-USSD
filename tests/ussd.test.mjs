import test from "node:test";
import assert from "node:assert/strict";
import { buildMenu, parseGatewayRequest } from "../netlify/functions/ussd.mjs";

test("starts with language selection", () => {
  assert.match(buildMenu(""), /^CON Choose language/);
});

test("shows English menu after language selection", () => {
  assert.match(buildMenu("1"), /^CON Welcome to iSAVE/);
});

test("shows Sesotho menu after language selection", () => {
  assert.match(buildMenu("2"), /^CON O amohetswe/);
});

test("ends the about flow", () => {
  assert.match(buildMenu("1*1"), /^END iSAVE/);
});

test("does not offer money movement as active", () => {
  assert.match(buildMenu("1*2"), /not active yet/);
});

test("parses JSON gateway requests", async () => {
  const request = new Request("https://example.test/ussd", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ sessionId: "abc", text: "1" })
  });
  const parsed = await parseGatewayRequest(request);
  assert.equal(parsed.sessionId, "abc");
  assert.equal(parsed.text, "1");
});

test("parses URL-encoded gateway requests", async () => {
  const request = new Request("https://example.test/ussd", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: "session_id=abc&text=1%2A2"
  });
  const parsed = await parseGatewayRequest(request);
  assert.equal(parsed.session_id, "abc");
  assert.equal(parsed.text, "1*2");
});
