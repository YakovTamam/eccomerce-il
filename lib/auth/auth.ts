import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { getDb } from "@/lib/db/client";
import * as schema from "@/lib/db/schema";
import { passwordResetEmail, verifyEmailEmail } from "@/lib/email/templates";
import { sendAuthEmail } from "./emails";

// Lazily built so `next build` doesn't need runtime secrets/DB.
let instance: ReturnType<typeof create> | undefined;

function create() {
  return betterAuth({
    baseURL: process.env.APP_URL,
    secret: process.env.AUTH_SECRET,
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema: {
        user: schema.users,
        session: schema.sessions,
        account: schema.accounts,
        verification: schema.verifications,
      },
    }),
    advanced: { database: { generateId: "uuid" } },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      resetPasswordTokenExpiresIn: 60 * 60,
      // A reset logs out every other device (someone else may have had the old password).
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: ({ user, url }) =>
        sendAuthEmail(
          "password_reset",
          passwordResetEmail(user.email, user.name, url),
        ),
    },
    // Verification is not required to sign in; unverified accounts see a banner and can't
    // connect a payment terminal until they verify.
    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: true,
      expiresIn: 60 * 60 * 24,
      sendVerificationEmail: ({ user, url }) =>
        sendAuthEmail(
          "verify_email",
          verifyEmailEmail(user.email, user.name, url),
        ),
    },
    // Magic link is deferred until an email provider is chosen (MVP_SPEC §15.5).
    plugins: [nextCookies()],
  });
}

export function getAuth() {
  return (instance ??= create());
}
