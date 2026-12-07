"use server";

import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import { getAppMembership } from "@/lib/auth/session";
import { prisma } from "@/lib/db";

export async function signUpWithEmail(
  _prevState: { error: string } | null,
  formData: FormData,
) {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const name = String(formData.get("name") || "").trim();
  const password = String(formData.get("password") || "");

  if (!email || !name || !password) {
    return { error: "Name, email, and password are required" };
  }

  const membershipCount = await prisma.membership.count();
  if (membershipCount > 0) {
    return {
      error:
        "Public sign-up is closed. Ask an admin for an agent login (email + password).",
    };
  }

  const { error } = await auth.signUp.email({
    email,
    name,
    password,
  });

  if (error) {
    return { error: error.message || "Failed to create account" };
  }

  await getAppMembership();
  redirect("/");
}
