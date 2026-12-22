const fs = require("node:fs");
const crypto = require("node:crypto");
const path = require("node:path");

const envPath = path.join(__dirname, "..", ".env");
if (fs.existsSync(envPath)) {
  console.log(".env existente preservado.");
} else {
  const secret = crypto.randomBytes(48).toString("hex");
  fs.writeFileSync(envPath,
    `SESSION_SECRET=${secret}\nPORT=3000\nAPP_ORIGIN=http://localhost:3000\nNODE_ENV=development\n`,
    { flag: "wx", mode: 0o600 });
  console.log(".env local criado.");
}
