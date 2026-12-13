const JSON_HEADERS = { "content-type": "application/json; charset=utf-8" };

function constantTimeEqual(left, right) {
  if (typeof left !== "string" || typeof right !== "string" || left.length !== right.length) {
    return false;
  }

  let difference = 0;
  for (let i = 0; i < left.length; i += 1) {
    difference |= left.charCodeAt(i) ^ right.charCodeAt(i);
  }
  return difference === 0;
}

async function verifyMetaSignature(rawBody, signatureHeader, appSecret) {
  if (!signatureHeader?.startsWith("sha256=") || !appSecret) return false;

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(appSecret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, rawBody),
  );
  const expected = Array.from(digest, (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  const received = signatureHeader.slice(7).toLowerCase();

  if (received.length !== expected.length) return false;

  let difference = 0;
  for (let i = 0; i < expected.length; i += 1) {
    difference |= expected.charCodeAt(i) ^ received.charCodeAt(i);
  }
  return difference === 0;
}

function getMessageText(message) {
  if (message.type === "text") return message.text?.body?.trim() || "";
  if (message.type === "button") return message.button?.text?.trim() || "";
  if (message.type === "interactive") {
    return (
      message.interactive?.button_reply?.title?.trim() ||
      message.interactive?.list_reply?.title?.trim() ||
      ""
    );
  }
  return "";
}

async function sendWhatsAppMessage(phoneNumberId, token, to, body, env) {
  const version = env.GRAPH_API_VERSION || "v27.0";
  const endpoint = `https://graph.facebook.com/${version}/${phoneNumberId}/messages`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "text",
      text: { preview_url: false, body },
    }),
  });

  const responseText = await response.text();
  let result;
  try {
    result = JSON.parse(responseText);
  } catch {
    result = { error: { message: "Meta returned an unreadable response." } };
  }

  if (!response.ok) {
    console.error("WhatsApp send failed", {
      status: response.status,
      message: result.error?.message,
      code: result.error?.code,
    });
    return { ok: false, status: response.status, error: result.error?.message };
  }

  return {
    ok: true,
    messageId: result.messages?.[0]?.id || null,
  };
}

async function sendApiMessage(request, env) {
  if (!env.WHATSAPP_API_KEY) {
    return Response.json(
      { error: "Message API authentication is not configured" },
      { status: 503, headers: JSON_HEADERS },
    );
  }

  if (!constantTimeEqual(request.headers.get("x-api-key"), env.WHATSAPP_API_KEY)) {
    return Response.json(
      { error: "Unauthorized" },
      { status: 401, headers: JSON_HEADERS },
    );
  }

  if (!env.WHATSAPP_ACCESS_TOKEN || !env.WHATSAPP_PHONE_NUMBER_ID) {
    return Response.json(
      { error: "WhatsApp Cloud API credentials are not configured" },
      { status: 503, headers: JSON_HEADERS },
    );
  }

  let input;
  try {
    input = await request.json();
  } catch {
    return Response.json(
      { error: "Request body must be valid JSON" },
      { status: 400, headers: JSON_HEADERS },
    );
  }

  const recipient = typeof input.to === "string"
    ? input.to.replace(/[+\\s()-]/g, "")
    : "";
  const message = typeof input.message === "string" ? input.message.trim() : "";

  if (!/^\\d{8,15}$/.test(recipient)) {
    return Response.json(
      { error: "The 'to' field must be an international phone number containing 8–15 digits." },
      { status: 400, headers: JSON_HEADERS },
    );
  }
  if (!message || message.length > 4096) {
    return Response.json(
      { error: "The 'message' field must contain 1–4096 characters." },
      { status: 400, headers: JSON_HEADERS },
    );
  }

  try {
    const result = await sendWhatsAppMessage(
      env.WHATSAPP_PHONE_NUMBER_ID,
      env.WHATSAPP_ACCESS_TOKEN,
      recipient,
      message,
      env,
    );

    if (!result.ok) {
      return Response.json(
        { error: result.error || "WhatsApp Cloud API request failed." },
        { status: 502, headers: JSON_HEADERS },
      );
    }

    return Response.json(
      { success: true, message_id: result.messageId },
      { status: 200, headers: JSON_HEADERS },
    );
  } catch (error) {
    console.error("WhatsApp API request failed", error);
    return Response.json(
      { error: "Could not reach the WhatsApp Cloud API." },
      { status: 502, headers: JSON_HEADERS },
    );
  }
}

async function handleIncomingWebhook(payload, env) {
  if (!env.WHATSAPP_ACCESS_TOKEN) {
    console.error("Incoming webhook cannot reply: WHATSAPP_ACCESS_TOKEN is not configured.");
    return;
  }

  for (const entry of payload.entry || []) {
    for (const change of entry.changes || []) {
      const value = change.value;
      const phoneNumberId =
        value?.metadata?.phone_number_id || env.WHATSAPP_PHONE_NUMBER_ID;
      if (!phoneNumberId) continue;

      for (const message of value?.messages || []) {
        const from = message.from;
        const incomingText = getMessageText(message);
        if (!from || !incomingText) continue;

        const contact = (value.contacts || []).find(
          (item) => item.wa_id === from,
        );
        const suppliedName = contact?.profile?.name;
        const customerName = typeof suppliedName === "string"
          ? suppliedName.trim().slice(0, 80)
          : "";
        const greeting = customerName ? `Hello ${customerName}!` : "Hello!";
        const reply = `${greeting} 👋 Thanks for contacting Joes Catalog.

We received your message: "${incomingText.slice(0, 500)}"

Our product catalogue connection is being set up. You can ask us about products, prices, or availability, and we'll be ready to assist once the catalogue is connected.`;

        try {
          await sendWhatsAppMessage(
            phoneNumberId,
            env.WHATSAPP_ACCESS_TOKEN,
            from,
            reply,
            env,
          );
        } catch (error) {
          console.error("Failed to process incoming WhatsApp message", {
            messageId: message.id,
            error: String(error),
          });
        }
      }
    }
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname === "/" && request.method === "GET") {
      return new Response("WhatsApp Catalog Worker is live", {
        headers: { "content-type": "text/plain; charset=utf-8" },
      });
    }

    if (url.pathname === "/messages") {
      if (request.method !== "POST") {
        return new Response("Method not allowed", {
          status: 405,
          headers: { allow: "POST" },
        });
      }
      return sendApiMessage(request, env);
    }

    if (url.pathname !== "/webhook") {
      return new Response("Not found", { status: 404 });
    }

    if (request.method === "GET") {
      const mode = url.searchParams.get("hub.mode");
      const token = url.searchParams.get("hub.verify_token");
      const challenge = url.searchParams.get("hub.challenge");

      if (
        mode === "subscribe" &&
        env.WHATSAPP_VERIFY_TOKEN &&
        token === env.WHATSAPP_VERIFY_TOKEN &&
        challenge !== null
      ) {
        return new Response(challenge, {
          status: 200,
          headers: { "content-type": "text/plain; charset=utf-8" },
        });
      }
      return new Response("Webhook verification failed", { status: 403 });
    }

    if (request.method === "POST") {
      if (!env.WHATSAPP_APP_SECRET) {
        return Response.json(
          { error: "Webhook signature validation is not configured" },
          { status: 503, headers: JSON_HEADERS },
        );
      }

      const rawBody = await request.arrayBuffer();
      const valid = await verifyMetaSignature(
        rawBody,
        request.headers.get("x-hub-signature-256"),
        env.WHATSAPP_APP_SECRET,
      );
      if (!valid) {
        return Response.json(
          { error: "Invalid webhook signature" },
          { status: 401, headers: JSON_HEADERS },
        );
      }

      let payload;
      try {
        payload = JSON.parse(new TextDecoder().decode(rawBody));
      } catch {
        return Response.json(
          { error: "Invalid JSON payload" },
          { status: 400, headers: JSON_HEADERS },
        );
      }

      if (payload.object !== "whatsapp_business_account") {
        return Response.json(
          { error: "Unsupported webhook object" },
          { status: 400, headers: JSON_HEADERS },
        );
      }

      ctx.waitUntil(handleIncomingWebhook(payload, env));
      return new Response("EVENT_RECEIVED", {
        status: 200,
        headers: { "content-type": "text/plain; charset=utf-8" },
      });
    }

    return new Response("Method not allowed", {
      status: 405,
      headers: { allow: "GET, POST" },
    });
  },
};
