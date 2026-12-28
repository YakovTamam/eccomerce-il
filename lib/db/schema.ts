import {
  pgTable,
  uuid,
  text,
  timestamp,
  boolean,
  jsonb,
  numeric,
  primaryKey,
  index,
  integer,
  unique,
  uniqueIndex,
  foreignKey,
  check,
  date,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

// ── Auth (Better Auth) ─ platform-level tables, NOT tenant data (no RLS) ──────
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  // Platform-level role (NOT a store role). Granted only out-of-band: `pnpm admin:grant <email>`.
  platformRole: text("platform_role", { enum: ["admin"] }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    token: text("token").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("sessions_user_id_idx").on(t.userId)],
);

export const accounts = pgTable(
  "accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      withTimezone: true,
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      withTimezone: true,
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("accounts_user_id_idx").on(t.userId)],
);

export const verifications = pgTable("verifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// ── Tenancy ───────────────────────────────────────────────────────────────────
export const stores = pgTable("stores", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  status: text("status", { enum: ["active", "suspended"] })
    .notNull()
    .default("active"),
  plan: text("plan", { enum: ["basic", "pro", "growth"] })
    .notNull()
    .default("basic"),
  currency: text("currency").notNull().default("ILS"),
  vatRate: numeric("vat_rate", { precision: 4, scale: 3 })
    .notNull()
    .default("0.18"),
  settings: jsonb("settings").notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const storeMembers = pgTable(
  "store_members",
  {
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role", { enum: ["owner", "admin", "staff"] }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.storeId, t.userId] }),
    index("store_members_user_idx").on(t.userId),
  ],
);

/** Pending invitations to join a store's team (token kept only as a SHA-256 hash). */
export const storeInvitations = pgTable(
  "store_invitations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    email: text("email").notNull(), // lower-case
    role: text("role", { enum: ["admin", "staff"] }).notNull(),
    tokenHash: text("token_hash").notNull(),
    invitedBy: uuid("invited_by").references(() => users.id, {
      onDelete: "set null",
    }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    unique("store_invitations_token_uq").on(t.tokenHash),
    index("store_invitations_store_idx").on(t.storeId),
  ],
);

export const storeDomains = pgTable("store_domains", {
  id: uuid("id").primaryKey().defaultRandom(),
  storeId: uuid("store_id")
    .notNull()
    .references(() => stores.id, { onDelete: "cascade" }),
  hostname: text("hostname").notNull().unique(),
  isPrimary: boolean("is_primary").notNull().default(false),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  /** Ownership proof: TXT _ecomil-verify.<hostname> = "ecomil-verify=<token>". */
  verificationToken: text("verification_token"),
  lastCheckedAt: timestamp("last_checked_at", { withTimezone: true }),
  lastError: text("last_error"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// ── Catalog (tenant tables: RLS, see drizzle/0004) ────────────────────────────
export type ProductImage = { url: string; alt: string };

export const categories = pgTable(
  "categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    parentId: uuid("parent_id"),
    position: integer("position").notNull().default(0),
  },
  (t) => [unique("categories_store_slug_uq").on(t.storeId, t.slug)],
);

export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    slug: text("slug").notNull(),
    descriptionMd: text("description_md").notNull().default(""),
    status: text("status", { enum: ["draft", "active", "archived"] })
      .notNull()
      .default("draft"),
    categoryId: uuid("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    images: jsonb("images").$type<ProductImage[]>().notNull().default([]),
    /** What one "1" of the price is: a unit, a square metre, a bag… (lib/catalog/units.ts). */
    unit: text("unit").notNull().default("unit"),
    /** Extra content blocks under the product details (same block types as pages; validated on write). */
    pageBlocks: jsonb("page_blocks").$type<unknown[]>().notNull().default([]),
    seo: jsonb("seo").notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    unique("products_store_slug_uq").on(t.storeId, t.slug),
    unique("products_store_id_uq").on(t.storeId, t.id), // target for composite FKs
    index("products_store_status_idx").on(t.storeId, t.status),
  ],
);

export const productVariants = pgTable(
  "product_variants",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    productId: uuid("product_id").notNull(),
    sku: text("sku"),
    title: text("title").notNull(),
    options: jsonb("options")
      .$type<Record<string, string>>()
      .notNull()
      .default({}),
    priceAgorot: integer("price_agorot").notNull(),
    compareAtAgorot: integer("compare_at_agorot"),
    stockQty: integer("stock_qty").notNull().default(0),
    trackStock: boolean("track_stock").notNull().default(true),
    /** Shipping weight of one sale unit, in grams (null = unknown). */
    weightGrams: integer("weight_grams"),
    position: integer("position").notNull().default(0),
  },
  (t) => [
    // A variant can only point at a product of the SAME store.
    foreignKey({
      columns: [t.storeId, t.productId],
      foreignColumns: [products.storeId, products.id],
      name: "product_variants_store_product_fk",
    }).onDelete("cascade"),
    uniqueIndex("product_variants_store_sku_uq")
      .on(t.storeId, t.sku)
      .where(sql`${t.sku} is not null`),
    index("product_variants_product_idx").on(t.productId),
    check("product_variants_price_nonneg", sql`${t.priceAgorot} >= 0`),
    check(
      "product_variants_compare_nonneg",
      sql`${t.compareAtAgorot} is null or ${t.compareAtAgorot} >= 0`,
    ),
    check("product_variants_stock_nonneg", sql`${t.stockQty} >= 0`),
  ],
);

// ── Pages (block builder) — tenant tables, RLS in drizzle/0007 ────────────────
export const pages = pgTable(
  "pages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(), // "home" is the storefront home page
    title: text("title").notNull(),
    status: text("status", { enum: ["draft", "published"] })
      .notNull()
      .default("draft"),
    blocks: jsonb("blocks").$type<unknown[]>().notNull().default([]), // working copy
    seo: jsonb("seo")
      .$type<{ title?: string; description?: string }>()
      .notNull()
      .default({}),
    publishedVersionId: uuid("published_version_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    unique("pages_store_slug_uq").on(t.storeId, t.slug),
    unique("pages_store_id_uq").on(t.storeId, t.id),
  ],
);

export const pageVersions = pgTable(
  "page_versions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    pageId: uuid("page_id").notNull(),
    blocks: jsonb("blocks").$type<unknown[]>().notNull(),
    createdBy: text("created_by", { enum: ["user", "mcp"] })
      .notNull()
      .default("user"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    foreignKey({
      columns: [t.storeId, t.pageId],
      foreignColumns: [pages.storeId, pages.id],
      name: "page_versions_store_page_fk",
    }).onDelete("cascade"),
    index("page_versions_page_idx").on(t.pageId, t.createdAt),
    unique("page_versions_store_id_uq").on(t.storeId, t.id),
  ],
);

// ── Commerce (tenant tables, RLS in drizzle/0009) ─────────────────────────────
export type CartItem = { variantId: string; qty: number };
export type ShippingAddress = {
  street: string;
  city: string;
  zip?: string;
  notes?: string;
};

export const customers = pgTable(
  "customers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    phoneE164: text("phone_e164").notNull(),
    email: text("email"),
    marketingOptIn: boolean("marketing_opt_in").notNull().default(false),
    optInAt: timestamp("opt_in_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [unique("customers_store_phone_uq").on(t.storeId, t.phoneE164)],
);

export const carts = pgTable(
  "carts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    customerId: uuid("customer_id").references(() => customers.id, {
      onDelete: "set null",
    }),
    channel: text("channel", { enum: ["web", "whatsapp", "telegram"] })
      .notNull()
      .default("web"),
    status: text("status", { enum: ["open", "converted", "abandoned"] })
      .notNull()
      .default("open"),
    // Only variant ids + quantities: prices are ALWAYS recomputed on the server.
    items: jsonb("items").$type<CartItem[]>().notNull().default([]),
    discountCode: text("discount_code"),
    shippingMethod: text("shipping_method", { enum: ["pickup", "delivery"] }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [unique("carts_store_id_uq").on(t.storeId, t.id)],
);

export const storeCounters = pgTable(
  "store_counters",
  {
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    value: integer("value").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.storeId, t.name] })],
);

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    number: integer("number").notNull(), // running per store
    customerId: uuid("customer_id").references(() => customers.id, {
      onDelete: "set null",
    }),
    cartId: uuid("cart_id"),
    channel: text("channel", { enum: ["web", "whatsapp", "telegram", "mcp"] })
      .notNull()
      .default("web"),
    status: text("status", {
      enum: [
        "pending_payment",
        "paid",
        "preparing",
        "ready",
        "shipped",
        "completed",
        "cancelled",
        "refunded",
      ],
    })
      .notNull()
      .default("pending_payment"),
    subtotalAgorot: integer("subtotal_agorot").notNull(),
    discountAgorot: integer("discount_agorot").notNull().default(0),
    shippingAgorot: integer("shipping_agorot").notNull().default(0),
    totalAgorot: integer("total_agorot").notNull(),
    vatRateBp: integer("vat_rate_bp").notNull(), // snapshot, basis points (1800 = 18%)
    discountCode: text("discount_code"),
    /** "card" = provider-hosted page; the others are paid outside the system and marked paid by the store (ADR 0038). */
    paymentMethod: text("payment_method", {
      enum: ["card", "cash", "bank_transfer", "bit"],
    })
      .notNull()
      .default("card"),
    shippingMethod: text("shipping_method", {
      enum: ["pickup", "delivery"],
    }).notNull(),
    shippingAddress: jsonb("shipping_address").$type<ShippingAddress | null>(),
    notes: text("notes").notNull().default(""),
    /** Marketing source of the order (lib/marketing/attribution). Untrusted JSON: re-validate on read. */
    attribution: jsonb("attribution"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    /** Abandoned-checkout reminder sent (at most one per order). */
    recoverySentAt: timestamp("recovery_sent_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    unique("orders_store_number_uq").on(t.storeId, t.number),
    unique("orders_store_id_uq").on(t.storeId, t.id),
    index("orders_store_status_idx").on(t.storeId, t.status, t.createdAt),
    check(
      "orders_amounts_nonneg",
      sql`${t.subtotalAgorot} >= 0 and ${t.discountAgorot} >= 0 and ${t.shippingAgorot} >= 0 and ${t.totalAgorot} >= 0`,
    ),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    orderId: uuid("order_id").notNull(),
    // No FK: catalog rows may change/disappear; the order keeps its own snapshot.
    variantId: uuid("variant_id"),
    titleSnapshot: text("title_snapshot").notNull(),
    unitPriceAgorot: integer("unit_price_agorot").notNull(),
    qty: integer("qty").notNull(),
  },
  (t) => [
    foreignKey({
      columns: [t.storeId, t.orderId],
      foreignColumns: [orders.storeId, orders.id],
      name: "order_items_store_order_fk",
    }).onDelete("cascade"),
    index("order_items_order_idx").on(t.orderId),
    check(
      "order_items_qty_pos",
      sql`${t.qty} > 0 and ${t.unitPriceAgorot} >= 0`,
    ),
  ],
);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    orderId: uuid("order_id").notNull(),
    provider: text("provider").notNull(),
    providerRef: text("provider_ref").notNull(),
    status: text("status", { enum: ["pending", "paid", "failed", "refunded"] })
      .notNull()
      .default("pending"),
    amountAgorot: integer("amount_agorot").notNull(),
    raw: jsonb("raw").notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    foreignKey({
      columns: [t.storeId, t.orderId],
      foreignColumns: [orders.storeId, orders.id],
      name: "payments_store_order_fk",
    }).onDelete("cascade"),
    unique("payments_provider_ref_uq").on(t.provider, t.providerRef), // webhook idempotency
  ],
);

export const invoices = pgTable(
  "invoices",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    orderId: uuid("order_id").notNull(),
    provider: text("provider").notNull(),
    providerDocId: text("provider_doc_id").notNull(),
    url: text("url").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    foreignKey({
      columns: [t.storeId, t.orderId],
      foreignColumns: [orders.storeId, orders.id],
      name: "invoices_store_order_fk",
    }).onDelete("cascade"),
    unique("invoices_store_order_uq").on(t.storeId, t.orderId), // one invoice per order
  ],
);

export const discounts = pgTable(
  "discounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    code: text("code").notNull(), // stored UPPERCASE
    type: text("type", {
      enum: ["percent", "fixed", "free_shipping"],
    }).notNull(),
    value: integer("value").notNull().default(0), // percent 1-100, or agorot for "fixed"
    startsAt: timestamp("starts_at", { withTimezone: true }),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    usageLimit: integer("usage_limit"),
    usedCount: integer("used_count").notNull().default(0),
    status: text("status", { enum: ["active", "disabled"] })
      .notNull()
      .default("active"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    unique("discounts_store_code_uq").on(t.storeId, t.code),
    check(
      "discounts_value_ok",
      sql`${t.value} >= 0 and (${t.type} <> 'percent' or ${t.value} <= 100)`,
    ),
  ],
);

export const outboxJobs = pgTable(
  "outbox_jobs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    payload: jsonb("payload").notNull().default({}),
    dedupeKey: text("dedupe_key"),
    runAt: timestamp("run_at", { withTimezone: true }).notNull().defaultNow(),
    attempts: integer("attempts").notNull().default(0),
    status: text("status", { enum: ["pending", "done", "failed"] })
      .notNull()
      .default("pending"),
    lastError: text("last_error"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("outbox_pending_idx").on(t.status, t.runAt),
    unique("outbox_dedupe_uq").on(t.storeId, t.dedupeKey), // enqueue is idempotent
  ],
);

// ── OAuth 2.1 for MCP (platform tables: not tenant data, no RLS; owner connection only) ──
export const oauthClients = pgTable("oauth_clients", {
  id: uuid("id").primaryKey().defaultRandom(),
  clientId: text("client_id").notNull().unique(),
  name: text("name").notNull(),
  redirectUris: jsonb("redirect_uris").$type<string[]>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const oauthCodes = pgTable("oauth_codes", {
  id: uuid("id").primaryKey().defaultRandom(),
  codeHash: text("code_hash").notNull().unique(),
  clientId: text("client_id").notNull(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  storeId: uuid("store_id")
    .notNull()
    .references(() => stores.id, { onDelete: "cascade" }),
  scopes: jsonb("scopes").$type<string[]>().notNull(),
  codeChallenge: text("code_challenge").notNull(),
  redirectUri: text("redirect_uri").notNull(),
  resource: text("resource"),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
});

export const oauthGrants = pgTable(
  "oauth_grants",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: text("client_id").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    scopes: jsonb("scopes").$type<string[]>().notNull(),
    resource: text("resource"),
    accessTokenHash: text("access_token_hash").notNull().unique(),
    accessExpiresAt: timestamp("access_expires_at", {
      withTimezone: true,
    }).notNull(),
    refreshTokenHash: text("refresh_token_hash").notNull().unique(),
    prevRefreshTokenHash: text("prev_refresh_token_hash"), // reuse detection after rotation
    refreshExpiresAt: timestamp("refresh_expires_at", {
      withTimezone: true,
    }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("oauth_grants_store_idx").on(t.storeId)],
);

export const rateLimits = pgTable(
  "rate_limits",
  {
    key: text("key").notNull(),
    windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
    count: integer("count").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.key, t.windowStart] })],
);

/**
 * Short-lived pairing between a phone and a big screen on our public concept pages (/shaot).
 * Platform table: no store, no personal data, rows are deleted after a day (ADR 0039).
 */
export const demoRooms = pgTable("demo_rooms", {
  code: text("code").primaryKey(),
  state: jsonb("state"),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// ── Audit log & drafts (tenant tables: RLS in drizzle/0011) ───────────────────
export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    actorType: text("actor_type", {
      enum: ["user", "mcp", "ai_agent", "system"],
    }).notNull(),
    actorId: text("actor_id"),
    action: text("action").notNull(),
    entity: text("entity").notNull(),
    entityId: text("entity_id"),
    before: jsonb("before"),
    after: jsonb("after"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("audit_store_created_idx").on(t.storeId, t.createdAt)],
);

export const drafts = pgTable(
  "drafts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    kind: text("kind", {
      enum: [
        "page",
        "discount",
        "product_update",
        "product_bulk_update",
        "campaign",
        "design",
      ],
    }).notNull(),
    parentId: uuid("parent_id"), // campaign children point at their campaign draft
    title: text("title").notNull(), // short human label
    summary: jsonb("summary").$type<string[]>().notNull().default([]), // readable diff lines (Hebrew)
    payload: jsonb("payload").notNull(),
    status: text("status", {
      enum: ["pending", "approved", "rejected", "expired"],
    })
      .notNull()
      .default("pending"),
    createdBy: text("created_by", {
      enum: ["mcp", "ai_agent", "user"],
    }).notNull(),
    createdByRef: text("created_by_ref"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    decidedBy: text("decided_by"),
    lastError: text("last_error"),
  },
  (t) => [
    index("drafts_store_status_idx").on(t.storeId, t.status, t.createdAt),
    index("drafts_parent_idx").on(t.parentId),
  ],
);

// ── Platform admin (platform tables: owner connection only) ───────────────────
export const platformAuditLog = pgTable(
  "platform_audit_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorUserId: uuid("actor_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    action: text("action").notNull(),
    storeId: uuid("store_id").references(() => stores.id, {
      onDelete: "set null",
    }),
    details: jsonb("details").notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("platform_audit_created_idx").on(t.createdAt),
    index("platform_audit_store_idx").on(t.storeId),
  ],
);

// Configured by a platform admin in the MVP (no Embedded Signup). Read by the WhatsApp channel in Phase 6 via withStore.
export const whatsappAccounts = pgTable(
  "whatsapp_accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    phoneNumberId: text("phone_number_id").notNull(),
    wabaId: text("waba_id").notNull(),
    displayPhone: text("display_phone").notNull(),
    accessTokenEncrypted: text("access_token_encrypted").notNull(), // AES-256-GCM, never shown
    status: text("status", { enum: ["pending", "active", "disabled"] })
      .notNull()
      .default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    unique("whatsapp_store_uq").on(t.storeId),
    unique("whatsapp_phone_number_uq").on(t.phoneNumberId),
  ],
);

// ── Chat channels (Phase 6): WhatsApp + Telegram share one conversation model (ADR 0011) ──────────

/** A store's Telegram bot (connected by the store owner with a BotFather token). */
export const telegramBots = pgTable(
  "telegram_bots",
  {
    id: uuid("id").primaryKey().defaultRandom(), // also the webhook path segment
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    botUserId: text("bot_user_id").notNull(), // Telegram's numeric bot id
    username: text("username").notNull(),
    tokenEncrypted: text("token_encrypted").notNull(), // AES-256-GCM, never shown
    webhookSecretEncrypted: text("webhook_secret_encrypted").notNull(),
    status: text("status", { enum: ["active", "disabled"] })
      .notNull()
      .default("active"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    unique("telegram_store_uq").on(t.storeId),
    unique("telegram_bot_user_uq").on(t.botUserId),
  ],
);

export const CHAT_CHANNELS = ["whatsapp", "telegram"] as const;
export type ChatChannel = (typeof CHAT_CHANNELS)[number];

/** One customer thread on one channel (WhatsApp wa_id / Telegram chat id). */
export const conversations = pgTable(
  "conversations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    channel: text("channel", { enum: CHAT_CHANNELS }).notNull(),
    externalId: text("external_id").notNull(),
    displayName: text("display_name").notNull().default(""),
    phoneE164: text("phone_e164"), // WhatsApp: always; Telegram: only if the customer shared it
    customerId: uuid("customer_id").references(() => customers.id, {
      onDelete: "set null",
    }),
    cartId: uuid("cart_id").references(() => carts.id, {
      onDelete: "set null",
    }),
    /** bot = the AI agent answers; human = a person from the business answers (agent stays silent). */
    mode: text("mode", { enum: ["bot", "human"] })
      .notNull()
      .default("bot"),
    handoffReason: text("handoff_reason"),
    /** Checkout details collected in the chat (name, email, address). Untrusted JSON: re-validated on read. */
    state: jsonb("state").notNull().default({}),
    unread: integer("unread").notNull().default(0),
    lastInboundAt: timestamp("last_inbound_at", { withTimezone: true }),
    lastMessageAt: timestamp("last_message_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    unique("conversations_ext_uq").on(t.storeId, t.channel, t.externalId),
    index("conversations_recent_idx").on(t.storeId, t.lastMessageAt),
  ],
);

export const RESOLVED_BY = ["rule", "ai", "human"] as const;
export type ResolvedBy = (typeof RESOLVED_BY)[number];
export const CHAT_DEPARTMENTS = [
  "orders",
  "info",
  "catalog",
  "human",
  "ai",
  "other",
] as const;
export type ChatDepartment = (typeof CHAT_DEPARTMENTS)[number];

export type ChatMedia = {
  kind: "voice";
  /** WhatsApp media id / Telegram file_id (never a URL: those expire and carry tokens). */
  ref: string;
  mime?: string;
  seconds?: number;
  bytes?: number;
  status: "pending" | "processing" | "done" | "failed" | "skipped";
  reason?: string;
};

export const chatMessages = pgTable(
  "chat_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    direction: text("direction", { enum: ["in", "out"] }).notNull(),
    author: text("author", {
      enum: ["customer", "bot", "agent", "system"],
    }).notNull(),
    /** Provider message id, namespaced ("wa:<wamid>", "tg:<bot>:<update>"); unique → idempotent webhooks. */
    externalId: text("external_id"),
    body: text("body").notNull(),
    /** WhatsApp pricing category of outbound messages (service / utility / marketing). */
    category: text("category"),
    status: text("status", {
      enum: ["received", "sent", "failed", "skipped"],
    }).notNull(),
    error: text("error"),
    /**
     * Automation tracking (ADR 0025) on outbound replies: who resolved the customer's message —
     * a rule (0 tokens), the AI agent, or a person. Null for notifications and rows from before tracking.
     */
    resolvedBy: text("resolved_by", { enum: RESOLVED_BY }),
    department: text("department", { enum: CHAT_DEPARTMENTS }),
    inputTokens: integer("input_tokens"),
    outputTokens: integer("output_tokens"),
    /** AI replies only: a short, scrubbed snippet of the message no rule recognised (no digits/e-mails). */
    triggerSnippet: text("trigger_snippet"),
    /** Inbound voice note (ADR 0034): provider file ref + transcription status. Null for text. */
    media: jsonb("media").$type<ChatMedia | null>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    unique("chat_messages_ext_uq").on(t.storeId, t.externalId),
    index("chat_messages_conv_idx").on(t.conversationId, t.createdAt),
    index("chat_messages_resolved_idx").on(
      t.storeId,
      t.createdAt,
      t.resolvedBy,
    ),
  ],
);

/** Outbound message counts per month — the basis for future plan quotas/billing. */
export const messageUsage = pgTable(
  "message_usage",
  {
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    month: text("month").notNull(), // YYYY-MM (Israel time)
    channel: text("channel", { enum: CHAT_CHANNELS }).notNull(),
    category: text("category").notNull(),
    count: integer("count").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.storeId, t.month, t.channel, t.category] })],
);

/**
 * A store's own payment terminal (Cardcom). Each business is the merchant of record for its sales,
 * so money goes straight to its account (ADR 0013). Credentials are encrypted; never shown again.
 */
export const paymentAccounts = pgTable(
  "payment_accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    /** Provider id from lib/payments/registry (text: adding a provider needs no migration). */
    provider: text("provider").notNull(),
    /** Non-secret identifier shown in the dashboard (e.g. Cardcom terminal number). */
    publicRef: text("public_ref").notNull(),
    /** All credentials as encrypted JSON (ENCRYPTION_KEY); shape validated by the provider's schema. */
    credentialsEncrypted: text("credentials_encrypted"),
    // Legacy (first Cardcom-only version); read only when credentials_encrypted is null.
    terminalNumber: text("terminal_number"),
    apiNameEncrypted: text("api_name_encrypted"),
    apiPasswordEncrypted: text("api_password_encrypted"),
    status: text("status", { enum: ["active", "disabled"] })
      .notNull()
      .default("active"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [unique("payment_accounts_store_uq").on(t.storeId)],
);

// ── Bulk product import (ADR 0020; RLS, drizzle/0028) ──────────────────────────
export const productImports = pgTable(
  "product_imports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    fileName: text("file_name").notNull(),
    status: text("status", {
      enum: ["receiving", "running", "done", "cancelled"],
    })
      .notNull()
      .default("receiving"),
    /** { createNew, updateDetails, publish } */
    options: jsonb("options").notNull().default({}),
    total: integer("total").notNull().default(0),
    processed: integer("processed").notNull().default(0),
    created: integer("created").notNull().default(0),
    updated: integer("updated").notNull().default(0),
    failed: integer("failed").notNull().default(0),
    createdBy: uuid("created_by"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  },
  (t) => [index("product_imports_store_idx").on(t.storeId, t.createdAt)],
);

export const productImportItems = pgTable(
  "product_import_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    importId: uuid("import_id")
      .notNull()
      .references(() => productImports.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    /** One product group (validated with importGroupSchema). */
    payload: jsonb("payload").notNull(),
    status: text("status", { enum: ["pending", "done", "failed"] })
      .notNull()
      .default("pending"),
    result: text("result"), // created | updated | skipped
    error: text("error"),
    /** Lease while a worker processes it (images are fetched outside a transaction). */
    claimedUntil: timestamp("claimed_until", { withTimezone: true }),
  },
  (t) => [
    index("product_import_items_pending_idx").on(
      t.importId,
      t.status,
      t.position,
    ),
  ],
);

// ── Platform marketing calendar (ADR 0027) ─ platform-level tables, NOT tenant data (no store_id, no RLS) ──
// The platform's own content plan (posts for Instagram / Facebook groups / LinkedIn), managed in /admin/marketing.
export type MarketingVisual = {
  type: string;
  prompts: string[];
  videoClips?: number | string | string[] | null;
  overlay?: string | null;
};

export const marketingPosts = pgTable(
  "marketing_posts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Id from the calendar file (e.g. "p01"); unique per campaign so the importer can upsert. */
    slug: text("slug").notNull(),
    /** Calendar file name without .json (e.g. "2026-12-20"). */
    campaign: text("campaign").notNull(),
    date: date("date", { mode: "string" }).notNull(),
    week: integer("week").notNull(),
    channel: text("channel", {
      enum: ["brand", "instagram", "facebook_groups", "linkedin"],
    }).notNull(),
    format: text("format", {
      enum: ["reel", "carousel", "image", "text"],
    }).notNull(),
    goal: text("goal", { enum: ["exposure", "trust", "leads"] }).notNull(),
    audience: text("audience").notNull().default(""),
    title: text("title").notNull(),
    hook: text("hook").notNull().default(""),
    text: text("text").notNull().default(""),
    cta: text("cta").notNull().default(""),
    metricName: text("metric_name").notNull().default(""),
    metricTarget: integer("metric_target").notNull().default(0),
    metricActual: integer("metric_actual"),
    visual: jsonb("visual")
      .$type<MarketingVisual>()
      .notNull()
      .default({ type: "", prompts: [] }),
    notes: text("notes").notNull().default(""),
    status: text("status", {
      enum: ["draft", "approved", "scheduled", "published"],
    })
      .notNull()
      .default("draft"),
    publishedUrl: text("published_url"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    unique("marketing_posts_campaign_slug_uq").on(t.campaign, t.slug),
    index("marketing_posts_date_idx").on(t.date),
  ],
);

export const marketingAssets = pgTable(
  "marketing_assets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    postId: uuid("post_id").references(() => marketingPosts.id, {
      onDelete: "set null",
    }),
    kind: text("kind", { enum: ["image", "video"] }).notNull(),
    url: text("url").notNull(),
    source: text("source").notNull().default("manual"), // e.g. "higgsfield"
    sourceRef: text("source_ref"), // provider job id
    prompt: text("prompt"),
    selected: boolean("selected").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("marketing_assets_post_idx").on(t.postId)],
);

/**
 * The in-house store assistant (ADR 0032): the owner/admin talks to our AI about their store from the
 * dashboard, WhatsApp or Telegram. One thread per member across channels. Text only; tool results are not kept.
 */
export const ASSISTANT_CHANNELS = [
  "dashboard",
  "whatsapp",
  "telegram",
] as const;
export type AssistantChannel = (typeof ASSISTANT_CHANNELS)[number];

export const assistantMessages = pgTable(
  "assistant_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    channel: text("channel", { enum: ASSISTANT_CHANNELS }).notNull(),
    role: text("role", { enum: ["user", "assistant"] }).notNull(),
    body: text("body").notNull(),
    /** Provider message id of an inbound channel message (idempotency). */
    externalId: text("external_id"),
    /** Drafts the assistant created while producing this reply (approved by the person, never by the model). */
    draftIds: jsonb("draft_ids").$type<string[]>().notNull().default([]),
    inputTokens: integer("input_tokens"),
    outputTokens: integer("output_tokens"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("assistant_messages_thread_idx").on(t.storeId, t.userId, t.createdAt),
    uniqueIndex("assistant_messages_external_uq").on(t.storeId, t.externalId),
  ],
);

/** A member's WhatsApp number / Telegram chat linked to the assistant with a one-time code from the dashboard. */
export const assistantLinks = pgTable(
  "assistant_links",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    channel: text("channel", { enum: CHAT_CHANNELS }).notNull(),
    /** WhatsApp wa_id / Telegram chat id, set once the code was sent from it. */
    externalId: text("external_id"),
    codeHash: text("code_hash"),
    codeExpiresAt: timestamp("code_expires_at", { withTimezone: true }),
    linkedAt: timestamp("linked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("assistant_links_member_uq").on(t.storeId, t.userId, t.channel),
    uniqueIndex("assistant_links_external_uq").on(
      t.storeId,
      t.channel,
      t.externalId,
    ),
  ],
);

/** Assistant messages and tokens per month (quota per plan). */
export const assistantUsage = pgTable(
  "assistant_usage",
  {
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    month: text("month").notNull(), // YYYY-MM (Israel time)
    messages: integer("messages").notNull().default(0),
    inputTokens: integer("input_tokens").notNull().default(0),
    outputTokens: integer("output_tokens").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.storeId, t.month] })],
);

/** Platform-wide settings edited by platform admins (no tenant data; not under RLS). */
export const platformSettings = pgTable("platform_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedBy: uuid("updated_by"),
});

/**
 * Assistant "fuel" ledger (ADR 0033): pay-as-you-go by tokens. Balance = sum(amount_agorot).
 * usage rows: amount = -(part paid from the wallet), included = part paid from the plan's monthly fuel.
 */
export const assistantFuel = pgTable(
  "assistant_fuel",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: ["topup", "usage", "adjust"] }).notNull(),
    amountAgorot: integer("amount_agorot").notNull(),
    includedAgorot: integer("included_agorot").notNull().default(0),
    month: text("month").notNull(), // YYYY-MM (Israel time)
    tokens: jsonb("tokens").$type<{
      input: number;
      cacheWrite: number;
      cacheRead: number;
      output: number;
    } | null>(),
    /** Idempotency: the top-up id, the assistant message id, or an adjustment id. */
    ref: text("ref").notNull(),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("assistant_fuel_ref_uq").on(t.storeId, t.kind, t.ref),
    index("assistant_fuel_month_idx").on(t.storeId, t.month),
  ],
);

/** A fuel purchase on the platform's own payment page. Card details never touch us. */
export const fuelTopups = pgTable("fuel_topups", {
  id: uuid("id").primaryKey().defaultRandom(),
  storeId: uuid("store_id")
    .notNull()
    .references(() => stores.id, { onDelete: "cascade" }),
  amountAgorot: integer("amount_agorot").notNull(),
  status: text("status", { enum: ["pending", "paid", "failed"] })
    .notNull()
    .default("pending"),
  provider: text("provider").notNull(),
  providerRef: text("provider_ref"),
  createdBy: uuid("created_by").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  paidAt: timestamp("paid_at", { withTimezone: true }),
});
