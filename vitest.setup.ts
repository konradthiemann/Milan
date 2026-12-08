import { config } from "dotenv";

process.env.TZ = "Europe/Berlin";
// Lokal: DATABASE_URL etc. aus .env.local. In CI setzt der Workflow die Werte.
config({ path: ".env.local" });
process.env.AUTH_SECRET ??= "test-secret";
