// iSAVE USSD gateway adapter (provider-neutral starter).
// Supports common GET, form-POST and JSON gateway payloads.
// Real customer authentication, balances and money movement are intentionally
// unavailable until an approved financial provider is integrated.

const reply = (body, status = 200) =>
  new Response(body, {
    status,
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" }
  });

function value(data, ...keys) {
  for (const key of keys) {
    const found = data?.[key] ?? data?.[key.toLowerCase()];
    if (found !== undefined && found !== null) return String(found);
  }
  return "";
}

async function readRequest(request) {
  const url = new URL(request.url);
  if (request.method === "GET") return Object.fromEntries(url.searchParams.entries());
  const type = request.headers.get("content-type") || "";
  if (type.includes("application/json")) return await request.json();
  if (type.includes("application/x-www-form-urlencoded")) {
    return Object.fromEntries(new URLSearchParams(await request.text()).entries());
  }
  return {};
}

function menu(input) {
  const text = input.trim();
  if (!text) {
    return "CON Welcome to iSAVE\\n1. Register\\n2. Login\\n3. Help\\n0. Exit";
  }

  const steps = text.split("*").filter(Boolean);
  const first = steps[0];

  if (first === "0") return "END Thank you for using iSAVE.";

  if (first === "1") {
    if (steps.length === 1) return "CON Registration is not open yet.\\nContact iSAVE support for approved onboarding.\\n0. Exit";
    return "END Registration is not available until identity checks and the approved account provider are connected.";
  }

  if (first === "2") {
    if (steps.length === 1) return "CON Login is not enabled yet.\\nNo PIN or password will be requested on this demo gateway.\\n0. Exit";
    return "END Secure login will be enabled after operator and financial-provider integration.";
  }

  if (first === "3") {
    return "END iSAVE help: use the number keys to navigate. Never share your PIN. Support and service terms will be published before launch.";
  }

  return "END Invalid selection. Please dial again.";
}

export default async (request) => {
  if (request.method !== "GET" && request.method !== "POST") {
    return reply("END Method not supported.", 405);
  }

  try {
    const data = await readRequest(request);
    const sessionId = value(data, "sessionId", "session_id", "SESSIONID");
    const phone = value(data, "phoneNumber", "phone_number", "MSISDN");
    const userText = value(data, "text", "ussdString", "ussd_string");

    // Do not log phone numbers, session IDs, PINs, or submitted menu text.
    if (!sessionId || !phone) return reply("END Invalid gateway request.", 400);

    return reply(menu(userText));
  } catch {
    return reply("END Service temporarily unavailable. Please try again.", 400);
  }
};
