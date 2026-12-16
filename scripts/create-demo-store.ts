/**
 * Creates the example stores (lib/demo/stores.ts) for an existing user. Safe in production: only new
 * stores are created; existing slugs are skipped.
 *   pnpm demo:store owner@example.com          # all 5 example stores
 *   pnpm demo:store owner@example.com bakery   # one template (bakery|boutique|cosmetics|plants|coffee)
 *   pnpm demo:store owner@example.com bakery my-slug
 * Needs DATABASE_URL(_UNPOOLED) and, in production, the R2_* image storage variables.
 */
import "dotenv/config";
import { eq } from "drizzle-orm";
import { getDb } from "../lib/db/client";
import { users } from "../lib/db/schema";
import {
  createAllDemoStores,
  createDemoStore,
  DEMO_TEMPLATES,
  imageLoader,
} from "../lib/demo/stores";

const [email, which, slug] = process.argv.slice(2);
if (!email?.includes("@")) {
  console.error(
    "usage: pnpm demo:store <owner-email> [jewelry|bakery|boutique|cosmetics|plants|coffee] [slug]",
  );
  process.exit(1);
}
const [owner] = await getDb()
  .select()
  .from(users)
  .where(eq(users.email, email.toLowerCase()));
if (!owner) {
  console.error(`No user ${email}. Sign up first, then run this again.`);
  process.exit(1);
}
const load = imageLoader();
if (!which || which === "all") {
  const r = await createAllDemoStores(owner.id, load, {
    ownerEmail: owner.email,
  });
  for (const s of r.created)
    console.log(`created ${s.slug} (${s.products} products)`);
  for (const s of r.skipped) console.log(`skipped ${s} (already exists)`);
} else {
  const t = DEMO_TEMPLATES.find((x) => x.key === which);
  if (!t) {
    console.error(`unknown template "${which}"`);
    process.exit(1);
  }
  const s = await createDemoStore(owner.id, t, load, {
    slug,
    ownerEmail: owner.email,
  });
  console.log(`created ${s.slug} (${s.products} products)`);
}
process.exit(0);
