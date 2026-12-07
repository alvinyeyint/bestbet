import { headers } from "next/headers";
import { auth } from "@/lib/auth/server";

type CreatedUser = { userId: string };

async function resolveAppOrigin(): Promise<string> {
  const headerStore = await headers();
  const origin = headerStore.get("origin");
  if (origin) return origin;

  const referer = headerStore.get("referer");
  if (referer) {
    try {
      return new URL(referer).origin;
    } catch {
      // ignore invalid referer
    }
  }

  const host = headerStore.get("x-forwarded-host") || headerStore.get("host");
  const proto = headerStore.get("x-forwarded-proto") || "http";
  if (host) return `${proto.split(",")[0]!.trim()}://${host.split(",")[0]!.trim()}`;

  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL.replace(/\/$/, "")}`;
  }
  return "http://localhost:3000";
}

/**
 * Create an Auth user without replacing the admin browser session.
 * Tries Better Auth admin.createUser first, then falls back to a direct
 * Neon Auth sign-up call that never writes Set-Cookie into this response.
 */
export async function createAuthUserAccount(input: {
  email: string;
  password: string;
  name: string;
}): Promise<CreatedUser> {
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();
  const password = input.password;
  const origin = await resolveAppOrigin();

  const adminApi = (
    auth as unknown as {
      admin?: {
        createUser?: (body: {
          email: string;
          password: string;
          name: string;
          role?: string;
        }) => Promise<{
          data?: { user?: { id?: string } };
          user?: { id?: string };
          error?: { message?: string } | null;
        }>;
      };
    }
  ).admin;

  if (typeof adminApi?.createUser === "function") {
    try {
      const result = await adminApi.createUser({
        email,
        password,
        name,
        role: "user",
      });
      const userId = result?.data?.user?.id || result?.user?.id;
      if (userId) return { userId };
    } catch {
      // Fall through to direct sign-up.
    }
  }

  const base = process.env.NEON_AUTH_BASE_URL?.replace(/\/$/, "");
  if (!base) {
    throw new Error("NEON_AUTH_BASE_URL is not configured");
  }

  const res = await fetch(`${base}/sign-up/email`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: origin,
    },
    body: JSON.stringify({
      email,
      password,
      name,
      callbackURL: `${origin}/auth/sign-in`,
    }),
  });

  const json = (await res.json().catch(() => ({}))) as {
    user?: { id?: string };
    data?: { user?: { id?: string } };
    message?: string;
    error?: { message?: string } | string;
  };

  if (!res.ok) {
    const message =
      (typeof json.error === "string" ? json.error : json.error?.message) ||
      json.message ||
      "Failed to create auth user";
    throw new Error(message);
  }

  const userId = json.user?.id || json.data?.user?.id;
  if (!userId) {
    throw new Error("Auth user created but id missing");
  }
  return { userId };
}
