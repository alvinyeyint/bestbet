import Link from "next/link";
import { SignOutButton } from "@/components/SignOutButton";

export default function PendingMembershipPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-xl font-semibold text-[var(--ink)]">
        Waiting for access
      </h1>
      <p className="max-w-sm text-sm text-[var(--muted)]">
        Your account is signed in, but an admin has not assigned you to an
        organization yet.
      </p>
      <SignOutButton />
      <Link href="/auth/sign-in" className="text-sm text-[var(--accent)]">
        Back to sign in
      </Link>
    </div>
  );
}
