const jsonHeaders = { "content-type": "application/json; charset=utf-8" };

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
  if (!signatureHeader || !signatureHeader.startsWith("sha256=") || !appSecret) {
    return false;
  }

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
  const received = signatureHeader.slice("sha256=".length).toLowerCase();

  if (received.length !== expected.length) return false;

  let difference = 0;
  for (let i = 0; i < expected.length; i += 1) {
    difference |= expected.charCodeAt(i) ^ received.charCodeAt(i);
  }
  return difference === 0;
}

async function sendWhatsAppText(request, env) {
  if (!env.WHATSAPP_API_KEY) {
    return Response.json(
      { error: "Message API authentication is not configured" },
      { status: 503, headers: jsonHeaders },
    );
  }

  const suppliedKey = request.headers.get("x-api-key");
  if (!constantTimeEqual(suppliedKey, env.WHATSAPP_API_KEY)) {
    return Response.json(
      { error: "Unauthorized" },
      { status: 401, headers: jsonHeaders },
    );
  }

  if (!env.WHATSAPP_ACCESS_TOKEN || !env.WHATSAPP_PHONE_NUMBER_ID) {
    return Response.json(
      { error: "WhatsApp Cloud API credentials are not configured" },
      { status: 503, headers: jsonHeaders },
    );
  }

  let input;
  try {
    input = await request.json();
  } catch {
    return Response.json(
      { error: "Request body must be valid JSON" },
      { status: 400, headers: jsonHeaders },
    );
  }

  const recipient = typeof input.to === "string" ? input.to.replace(/[+\\s()-]/g, "") : "";
  const message = typeof input.message === "string" ? input.message.trim() : "";

  if (!/^\\d{8,15}$/.test(recipient)) {
    return Response.json(
      { error: "The 'to' field must be a phone number in international format, digits only (8–15 digits)." },
      { status: 400, headers: jsonHeaders },
    );
  }

  if (!message || message.length > 4096) {
    return Response.json(
      { error: "The 'message' field must contain 1–4096 characters." },
      { status: 400, headers: jsonHeaders },
    );
  }

  const version = env.GRAPH_API_VERSION || "v27.0";
  const endpoint = `https://graph.facebook.com/${version}/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`;

  let metaResponse;
  try {
    metaResponse = await fetch(endpoint, {
      method: "POST",
      headers: {
        authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: recipient,
        type: "text",
        text: { preview_url: false, body: message },
      }),
    });
  } catch {
    return Response.json(
      { error: "Could not reach the WhatsApp Cloud API." },
      { status: 502, headers: jsonHeaders },
    );
  }

  const responseText = await metaResponse.text();
  let result;
  try {
    result = JSON.parse(responseText);
  } catch {
    result = { error: { message: "Meta returned an unreadable response." } };
  }

  if (!metaResponse.ok) {
    return Response.json(
      {
        error: result.error?.message || "WhatsApp Cloud API request failed.",
        code: result.error?.code,
        details: result.error?.error_data?.details,
        fbtrace_id: result.error?.fbtrace_id,
      },
      { status: metaResponse.status, headers: jsonHeaders },
    );
  }

  return Response.json(
    {
      success: true,
      message_id: result.messages?.[0]?.id || null,
      contacts: result.contacts || [],
    },
    { status: 200, headers: jsonHeaders },
  );
}

export default {
  async fetch(request, env) {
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
      return sendWhatsAppText(request, env);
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
        challenge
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
          { status: 503, headers: jsonHeaders },
        );
      }

      const rawBody = await request.arrayBuffer();
      const signature = request.headers.get("x-hub-signature-256");
      const valid = await verifyMetaSignature(
        rawBody,
        signature,
        env.WHATSAPP_APP_SECRET,
      );

      if (!valid) {
        return Response.json(
          { error: "Invalid webhook signature" },
          { status: 401, headers: jsonHeaders },
        );
      }

      try {
        const payload = JSON.parse(new TextDecoder().decode(rawBody));
        if (payload.object !== "whatsapp_business_account") {
          return Response.json(
            { error: "Unsupported webhook object" },
            { status: 400, headers: jsonHeaders },
          );
        }

        // Inbound message and delivery-status processing is the next stage.
        return Response.json(
          { received: true },
          { status: 200, headers: jsonHeaders },
        );
      } catch {
        return Response.json(
          { error: "Invalid JSON payload" },
          { status: 400, headers: jsonHeaders },
        );
      }
    }

    return new Response("Method not allowed", {
      status: 405,
      headers: { allow: "GET, POST" },
    });
  },
};
