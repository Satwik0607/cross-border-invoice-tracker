"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { login, signup } from "@/app/auth/actions";

interface AuthFormProps {
  mode: "login" | "signup";
}

export function AuthForm({ mode }: AuthFormProps) {
  const isLogin = mode === "login";
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      const action = isLogin ? login : signup;
      const result = await action(formData);
      if (result?.error) {
        setError(result.error);
      }
    });
  }

  return (
    <div className="w-full max-w-md border border-border bg-background p-8 sm:p-10">
      <div className="mb-10 space-y-2.5">
        <Link
          href="/"
          className="inline-block font-mono text-xs uppercase tracking-[0.12em] text-muted transition-colors hover:text-ink"
        >
          Invoice Tracker
        </Link>
        <h1 className="text-4xl font-semibold leading-[1.08] tracking-[-0.03em] text-ink">
          {isLogin ? "Log in" : "Create account"}
        </h1>
        <p className="text-sm leading-relaxed text-muted">
          {isLogin
            ? "Sign in to manage your clients and invoices."
            : "Start sending multi-currency invoices with exact math."}
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div className="space-y-2">
          <label
            htmlFor="email"
            className="block font-mono text-xs uppercase tracking-[0.08em] text-muted"
          >
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@example.com"
            className="w-full border border-border bg-surface px-4 py-3 text-sm text-ink placeholder:text-muted/70 focus:border-ink focus:bg-background focus:outline-none"
          />
        </div>

        <div className="space-y-2">
          <label
            htmlFor="password"
            className="block font-mono text-xs uppercase tracking-[0.08em] text-muted"
          >
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete={isLogin ? "current-password" : "new-password"}
            required
            minLength={isLogin ? 1 : 6}
            placeholder={
              isLogin ? "Enter your password" : "At least 6 characters"
            }
            className="w-full border border-border bg-surface px-4 py-3 text-sm text-ink placeholder:text-muted/70 focus:border-ink focus:bg-background focus:outline-none"
          />
        </div>

        {error ? (
          <p
            role="alert"
            className="border border-ink bg-surface px-4 py-3 text-sm text-ink"
          >
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={isPending}
          className="mt-2 w-full cursor-pointer rounded-full bg-[#0A0A0A] px-6 py-3.5 text-sm font-medium text-white transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending
            ? isLogin
              ? "Logging in…"
              : "Creating account…"
            : isLogin
              ? "Log in"
              : "Create account"}
        </button>
      </form>

      <div className="mt-8 border-t border-border pt-6 text-sm text-muted">
        {isLogin ? "New here? " : "Already have an account? "}
        <Link
          href={isLogin ? "/signup" : "/login"}
          className="font-medium text-ink underline decoration-border underline-offset-4 transition-colors hover:decoration-ink"
        >
          {isLogin ? "Create account" : "Log in"}
        </Link>
      </div>
    </div>
  );
}
