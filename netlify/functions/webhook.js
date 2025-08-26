const crypto = require("crypto");

// Authorize.Net sends a header: X-ANET-SIGNATURE: "sha512=<hmac>"
function verifySignature(signatureKeyHex, payload, headerVal) {
  if (!headerVal || !headerVal.startsWith("sha512=")) return false;
  const provided = headerVal.slice(7).toLowerCase();

  // SignatureKey is hex; convert to bytes
  const keyBytes = Buffer.from(signatureKeyHex, "hex");
  const hmac = crypto.createHmac("sha512", keyBytes).update(payload, "utf8").digest("hex");
  return crypto.timingSafeEqual(Buffer.from(provided, "hex"), Buffer.from(hmac, "hex"));
}

exports.handler = async (event) => {
  try {
    const sigHeader = event.headers["x-anet-signature"] || event.headers["X-ANET-SIGNATURE"];
    const signatureKey = process.env.PAYKINGS_SIGNATURE_KEY;
    const raw = event.body || "";

    const ok = verifySignature(signatureKey, raw, sigHeader);
    if (!ok) return { statusCode: 401, body: "Invalid signature" };

    // Parse and act (e.g., mark contest entry paid)
    const body = JSON.parse(raw);
    console.log("Webhook OK:", body?.eventType, body?.payload?.id || "");

    // TODO: Persist to your storage (KV, Supabase, etc.)
    return { statusCode: 200, body: "OK" };
  } catch (e) {
    return { statusCode: 400, body: "Bad Request" };
  }
};