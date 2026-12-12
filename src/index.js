const jsonHeaders = { "content-type": "application/json; charset=utf-8" };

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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/" && request.method === "GET") {
      return new Response("WhatsApp Catalog Worker is live", {
        headers: { "content-type": "text/plain; charset=utf-8" },
      });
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

        // Message processing and catalog automation are added in the next stage.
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
