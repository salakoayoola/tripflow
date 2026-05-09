"use client";

import { Compass, Loader2, Lock } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

function UnlockForm() {
  const router = useRouter();
  const params = useSearchParams();
  // `next` is filled in by the middleware redirect; sanitize to prevent
  // open-redirect to off-site URLs by only honoring same-origin paths.
  const rawNext = params.get("next") || "/trips";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/trips";

  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!password.trim() || submitting) return;
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (response.ok) {
        router.replace(next);
        return;
      }
      setError("Wrong password.");
    } catch {
      setError("Couldn't reach the server. Try again?");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[hsl(var(--text-secondary))]">
          Demo password
        </label>
        <input
          type="password"
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          className="w-full rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--bg-secondary))] px-4 py-3 text-sm transition-all placeholder:text-[hsl(var(--text-tertiary))] focus:border-[hsl(var(--accent))] focus:outline-none focus:ring-2 focus:ring-[hsl(var(--accent))/0.15]"
        />
        {error && (
          <p className="mt-2 text-xs text-[hsl(0_72%_60%)]">{error}</p>
        )}
      </div>

      <button
        type="submit"
        disabled={!password.trim() || submitting}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[hsl(var(--accent))] px-5 py-3 text-sm font-semibold text-[hsl(var(--accent-foreground))] shadow-sm transition-all hover:bg-[hsl(var(--accent-hover))] hover:shadow-md active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Unlocking…
          </>
        ) : (
          <>
            <Lock className="h-4 w-4" />
            Unlock
          </>
        )}
      </button>
    </form>
  );
}

export default function UnlockPage() {
  return (
    <div className="relative flex min-h-screen items-center justify-center px-6">
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(ellipse at 50% 30%, hsl(16 65% 22% / 0.4), transparent 60%), hsl(var(--bg-primary))",
        }}
      />
      <div className="w-full max-w-sm">
        <Link
          href="/"
          className="mb-8 inline-flex items-center gap-2 text-[hsl(var(--text-secondary))] transition-colors hover:text-[hsl(var(--text-primary))]"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[hsl(var(--bg-elevated))] ring-1 ring-[hsl(var(--border))]">
            <Compass className="h-5 w-5 text-[hsl(var(--accent))]" />
          </div>
          <span className="text-lg font-semibold tracking-tight text-[hsl(var(--text-primary))]">
            Tinerari
          </span>
        </Link>

        <div className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--bg-secondary))/0.7] p-6 shadow-xl backdrop-blur-md">
          <h1 className="font-display text-2xl text-[hsl(var(--text-primary))]">
            Demo access
          </h1>
          <p className="mt-1 text-sm text-[hsl(var(--text-secondary))]">
            This deployment is private. Enter the password to plan a trip.
          </p>

          <div className="mt-5">
            <Suspense fallback={null}>
              <UnlockForm />
            </Suspense>
          </div>
        </div>

        <p className="mt-4 text-center text-xs text-[hsl(var(--text-tertiary))]">
          Don&apos;t have a password?{" "}
          <Link href="/" className="text-[hsl(var(--text-secondary))] underline-offset-4 hover:underline">
            Back to the homepage
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
