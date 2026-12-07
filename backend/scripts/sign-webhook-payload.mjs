import crypto from "crypto";

// Usage:
//   META_APP_SECRET=your_secret node scripts/sign-webhook-payload.mjs '{"object":"whatsapp_business_account","entry":[]}'
//
// Prints the X-Hub-Signature-256 header value for the given JSON payload.

const secret = process.env.META_APP_SECRET;
if (!secret) {
  console.error("Set META_APP_SECRET env var.");
  process.exit(1);
}

const payload = process.argv[2] ?? "{}";
const sig = crypto.createHmac("sha256", secret).update(payload).digest("hex");
console.log(`X-Hub-Signature-256: sha256=${sig}`);
console.log("\nExample curl:");
console.log(
  `curl -X POST http://localhost:5000/webhook -H "Content-Type: application/json" -H "X-Hub-Signature-256: sha256=${sig}" --data '${payload.replace(/'/g, "'\\''")}'`
);
