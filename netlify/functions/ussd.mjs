import { timingSafeEqual } from "node:crypto";

const HEADERS = {
  "content-type": "text/plain; charset=utf-8",
  "cache-control": "no-store, no-cache, must-revalidate",
  "pragma": "no-cache",
  "x-content-type-options": "nosniff"
};

const reply = (message, status = 200) =>
  new Response(message, { status, headers: HEADERS });

const pick = (data, keys) => {
  for (const key of keys) {
    const value = data?.[key] ?? data?.[key.toLowerCase()];
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      return String(value).trim();
    }
  }
  return "";
};

export async function parseGatewayRequest(request) {
  const url = new URL(request.url);
  let body = {};

  if (request.method === "GET") {
    body = Object.fromEntries(url.searchParams.entries());
  } else {
    const type = (request.headers.get("content-type") || "").toLowerCase();

    if (type.includes("multipart/form-data")) {
      body = Object.fromEntries((await request.formData()).entries());
    } else {
      const raw = await request.text();
      if (raw.length > 8192) throw new Error("Request too large");

      if (type.includes("application/json")) {
        body = raw ? JSON.parse(raw) : {};
      } else if (type.includes("application/x-www-form-urlencoded") || raw) {
        // Some gateways POST URL-encoded data without a content-type header.
        body = Object.fromEntries(new URLSearchParams(raw).entries());
      }
    }
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new Error("Invalid request body");
  }

  const nested = body.data && typeof body.data === "object" ? body.data : {};
  return { ...body, ...nested };
}

function validGatewayToken(request, expected) {
  if (!expected) return false;
  const supplied =
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ||
    request.headers.get("x-ussd-token") ||
    "";
  const a = Buffer.from(supplied);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

const menus = {
  en: {
    welcome: "CON Welcome to iSAVE\n1. About iSAVE\n2. Savings services\n3. Register interest\n4. Help\n0. Exit",
    about: "END iSAVE is a mobile savings service being prepared for Lesotho. Service launch will be announced after approvals.",
    savings: "END Savings accounts, balances and transactions are not active yet. Your money will not be accepted through this menu.",
    register: "END Registration is not open yet. Please try again after the official launch.",
    help: "END Help: use the number keys to choose. Never send your PIN or banking password by USSD or SMS.",
    exit: "END Thank you for choosing iSAVE."
  },
  st: {
    welcome: "CON O amohetswe ho iSAVE\n1. Ka iSAVE\n2. Ditshebeletso tsa poloko\n3. Ngodisa thahasello\n4. Thuso\n0. Tsoa",
    about: "END iSAVE ke tshebeletso ya poloko ka mohala e ntseng e lokisetswa Lesotho. Tsebiso e tla latela kamora ditumello.",
    savings: "END Diakhaonto, tjhelete le ditransekshene ha di eso sebetse. O se ke wa romela tjhelete ka menu ena.",
    register: "END Ngodiso ha e eso bulwe. Ka kopo leka hape kamora phatlalatso ya semmuso.",
    help: "END Thuso: sebedisa dinomoro ho kgetha. O se ke wa fana ka PIN kapa phasewete ya banka.",
    exit: "END Re a leboha ka ho kgetha iSAVE."
  }
};

export function buildMenu(input = "") {
  const steps = String(input).split("*").filter(Boolean);

  if (!steps.length) {
    return "CON Choose language / Kgetha puo\\n1. English\\n2. Sesotho\\n0. Exit";
  }
  if (steps.length === 1 && steps[0] === "0") return menus.en.exit;
  if (steps[0] !== "1" && steps[0] !== "2") {
    return "END Invalid choice. Please dial again.";
  }

  const menu = steps[0] === "2" ? menus.st : menus.en;
  if (steps.length === 1) return menu.welcome;

  const choice = steps[1];
  if (choice === "0") return menu.exit;

  switch (choice) {
    case "1": return menu.about;
    case "2": return menu.savings;
    case "3": return menu.register;
    case "4": return menu.help;
    default: return "END Invalid choice. Please dial again.";
  }
}

export async function handleUssd(request) {
  if (request.method !== "GET" && request.method !== "POST") {
    return reply("END Method not supported.", 405);
  }

  const expectedToken = Netlify.env.get("USSD_GATEWAY_TOKEN");
  if (!expectedToken || !validGatewayToken(request, expectedToken)) {
    // Fail closed: the public endpoint must not accept unverified gateway traffic.
    return reply("END Service temporarily unavailable. Please try later.", 503);
  }

  try {
    const data = await parseGatewayRequest(request);
    const sessionId = pick(data, [
      "sessionId", "session_id", "sessionID", "SESSIONID",
      "transactionId", "transaction_id", "requestId", "request_id"
    ]);
    const userText = pick(data, [
      "text", "ussdString", "ussd_string", "input", "userInput", "user_input"
    ]);

    // MSISDN is deliberately not required: some operator gateways omit it.
    if (!sessionId || userText.length > 160 || /[\u0000-\u001f]/.test(userText)) {
      return reply("END Invalid request. Please dial again.", 400);
    }

    return reply(buildMenu(userText));
  } catch {
    // Do not log request bodies: they can contain subscriber identifiers.
    return reply("END Service temporarily unavailable. Please try again.", 200);
  }
}

export default async (request) => handleUssd(request);
