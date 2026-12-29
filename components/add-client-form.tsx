"use client";

import { useActionState, useEffect, useRef } from "react";
import {
  createClientAction,
  type ClientActionState,
} from "@/app/dashboard/clients/actions";
import { SUPPORTED_CURRENCIES } from "@/lib/validations/client";

const INITIAL_STATE: ClientActionState = {};

export function AddClientForm() {
  const [state, formAction, isPending] = useActionState(
    createClientAction,
    INITIAL_STATE,
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) {
      formRef.current?.reset();
    }
  }, [state]);

  const fieldErrors = state.fieldErrors;

  const inputClassName =
    "w-full rounded-xl border border-neutral-200/80 bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#0A0A0A] placeholder:text-neutral-400 outline-none transition-all focus:border-neutral-900 focus:bg-white focus:ring-4 focus:ring-neutral-900/5";

  return (
    <section
      aria-labelledby="add-client-heading"
      className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-7"
    >
      <div className="mb-6 border-b border-neutral-200/80 pb-4">
        <h2
          id="add-client-heading"
          className="text-lg font-semibold tracking-[-0.02em] text-[#0A0A0A]"
        >
          Add client
        </h2>
        <p className="mt-1 text-sm text-neutral-500">
          Save a billing contact and default invoice currency.
        </p>
      </div>

      <form ref={formRef} action={formAction} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="client-name"
            className="block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500"
          >
            Name
          </label>
          <input
            id="client-name"
            name="name"
            type="text"
            required
            placeholder="Jane Doe"
            aria-invalid={Boolean(fieldErrors?.name?.length)}
            className={inputClassName}
          />
          {fieldErrors?.name?.[0] ? (
            <p className="text-xs font-medium text-red-600" role="alert">
              {fieldErrors.name[0]}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="client-email"
            className="block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500"
          >
            Email
          </label>
          <input
            id="client-email"
            name="email"
            type="email"
            required
            placeholder="billing@acme.com"
            aria-invalid={Boolean(fieldErrors?.email?.length)}
            className={inputClassName}
          />
          {fieldErrors?.email?.[0] ? (
            <p className="text-xs font-medium text-red-600" role="alert">
              {fieldErrors.email[0]}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="client-company"
            className="block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500"
          >
            Company <span className="normal-case text-neutral-400">(optional)</span>
          </label>
          <input
            id="client-company"
            name="company"
            type="text"
            placeholder="Acme Studio"
            aria-invalid={Boolean(fieldErrors?.company?.length)}
            className={inputClassName}
          />
          {fieldErrors?.company?.[0] ? (
            <p className="text-xs font-medium text-red-600" role="alert">
              {fieldErrors.company[0]}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="client-currency"
            className="block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500"
          >
            Default currency
          </label>
          <select
            id="client-currency"
            name="default_currency"
            defaultValue="USD"
            aria-invalid={Boolean(fieldErrors?.default_currency?.length)}
            className={`${inputClassName} font-mono`}
          >
            {SUPPORTED_CURRENCIES.map((currency) => (
              <option key={currency} value={currency}>
                {currency}
              </option>
            ))}
          </select>
          {fieldErrors?.default_currency?.[0] ? (
            <p className="text-xs font-medium text-red-600" role="alert">
              {fieldErrors.default_currency[0]}
            </p>
          ) : null}
        </div>

        {state.error && !state.fieldErrors ? (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          >
            {state.error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={isPending}
          className="mt-2 w-full cursor-pointer rounded-full bg-[#0A0A0A] px-6 py-3 text-sm font-medium text-white transition-all duration-150 hover:bg-neutral-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending ? "Adding client…" : "Add client"}
        </button>
      </form>
    </section>
  );
}
