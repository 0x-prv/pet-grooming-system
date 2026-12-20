"use client";

import { AlertCircle, LoaderCircle } from "lucide-react";
import { useActionState } from "react";
import { login, type LoginState } from "./actions";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});

  return (
    <form action={action} className="space-y-4" noValidate={false}>
      <input type="hidden" name="next" value={next ?? ""} />
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          className="input"
          aria-describedby={state.error ? "login-error" : undefined}
        />
      </div>
      <div>
        <label htmlFor="password" className="label">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="input"
          aria-describedby={state.error ? "login-error" : undefined}
        />
      </div>
      {state.error && (
        <p
          id="login-error"
          role="alert"
          className="flex items-start gap-2 rounded-xl bg-danger-50 px-3.5 py-2.5 text-sm font-semibold text-danger-700"
        >
          <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className="btn-primary w-full">
        {pending && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
        {pending ? "Nagla-log in…" : "Log in"}
      </button>
    </form>
  );
}
