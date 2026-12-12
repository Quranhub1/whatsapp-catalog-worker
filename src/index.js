export default {
  async fetch(request, env, ctx) {
    return new Response("WhatsApp Catalog Worker is live", {
      status: 200,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  },
};
