"use client";

import { useState, type ReactNode } from "react";
import { z } from "zod";
import {
  DISPLAY_CURRENCIES,
  convertedText,
  formatRateDate,
  describeRate,
  type DisplayCurrency,
  type ShowIn,
} from "@/lib/currency";
import { groupDigitsINR } from "@/lib/format";
import {
  INTERESTS,
  MAX_DAYS,
  MAX_INTERESTS,
  MONTHS,
  TripRequest,
  todayInIndia,
} from "@/lib/trip-request";

type Interest = (typeof INTERESTS)[number];
type FieldName = keyof TripRequest;
type FieldErrors = Partial<Record<FieldName, string>>;

/** What the inputs hold while typing: strings, checked by Zod on submit. */
type FormValues = {
  destination: string;
  month: string;
  days: string;
  kids: string;
  adults: string;
  seniors: string;
  mobilityNotes: string;
  budgetDigits: string; // digits only, e.g. "150000"
  interests: Interest[];
  startDate: string; // "YYYY-MM-DD" or "" (optional)
};

const EMPTY_FORM: FormValues = {
  destination: "",
  month: "",
  days: "",
  kids: "0",
  adults: "2",
  seniors: "0",
  mobilityNotes: "",
  budgetDigits: "",
  interests: [],
  startDate: "",
};

const inputClass =
  "w-full rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-white placeholder:text-white/40 focus-visible:border-amber-300 focus-visible:outline-none aria-invalid:border-rose-400";

/**
 * The trip form. Checks every field with the shared TripRequest schema and
 * shows what to fix next to each field. Only a request that passes is handed
 * to `onSubmit`. The "Show prices in" choice isn't part of the request: it's
 * a display setting held by the planner, so changing it never re-plans.
 */
export function TripForm({
  onSubmit,
  loading = false,
  currency,
  onCurrencyChange,
  showIn,
  ratesNote,
}: {
  onSubmit: (request: TripRequest) => void;
  loading?: boolean;
  currency: DisplayCurrency;
  onCurrencyChange: (currency: DisplayCurrency) => void;
  /** The chosen currency and its rates, once they've arrived. */
  showIn: ShowIn;
  /** "Getting today's exchange rates…" or why they couldn't be fetched. */
  ratesNote?: { text: string; problem: boolean };
}) {
  const [values, setValues] = useState<FormValues>(EMPTY_FORM);
  const [errors, setErrors] = useState<FieldErrors>({});

  /** Updates one input and clears its error, since the user is fixing it. */
  function update<K extends keyof FormValues>(
    key: K,
    value: FormValues[K],
    field: FieldName,
  ) {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  }

  /** Sets the start date, and the month to match it, so the two can't disagree. */
  function pickStartDate(date: string) {
    const month = MONTHS[Number(date.slice(5, 7)) - 1];
    setValues((v) => ({ ...v, startDate: date, ...(month ? { month } : {}) }));
    setErrors((e) => ({ ...e, startDate: undefined, ...(month ? { month: undefined } : {}) }));
  }

  function toggleInterest(interest: Interest) {
    const has = values.interests.includes(interest);
    update(
      "interests",
      has
        ? values.interests.filter((i) => i !== interest)
        : [...values.interests, interest],
      "interests",
    );
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = TripRequest.safeParse({
      destination: values.destination,
      month: values.month,
      days: values.days,
      travelers: {
        kids: values.kids,
        adults: values.adults,
        seniors: values.seniors,
      },
      mobilityNotes: values.mobilityNotes || undefined,
      budgetINR: values.budgetDigits,
      interests: values.interests,
      startDate: values.startDate || undefined,
    });

    // The start date can't be in the past. Checked here, not in the shared
    // schema, because "today" moves on (see lib/trip-request.ts).
    const pastDate =
      values.startDate && values.startDate < todayInIndia()
        ? "The start date can't be in the past"
        : undefined;

    if (!result.success || pastDate) {
      const fieldErrors = result.success ? {} : z.flattenError(result.error).fieldErrors;
      setErrors({
        ...Object.fromEntries(
          Object.entries(fieldErrors).map(([field, messages]) => [
            field,
            messages?.[0],
          ]),
        ),
        ...(pastDate && !fieldErrors.startDate ? { startDate: pastDate } : {}),
      });
      return;
    }

    setErrors({});
    onSubmit(result.data);
  }

  const interestsFull = values.interests.length >= MAX_INTERESTS;

  // Under the budget: its value in the chosen currency, or the rate itself
  // while no budget is typed yet.
  const budgetINR = Number(values.budgetDigits);
  const converted =
    showIn &&
    `${budgetINR > 0 ? convertedText(budgetINR, showIn) : describeRate(showIn.currency, showIn.rates)}` +
      ` · ECB rate of ${formatRateDate(showIn.rates.date)} · estimate`;

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-busy={loading}
      className="space-y-5 rounded-xl border border-white/15 bg-slate-950/40 p-5 backdrop-blur-sm sm:p-6"
    >
      <Field id="destination" label="Region or cities" error={errors.destination}>
        <input
          id="destination"
          type="text"
          placeholder="Rajasthan, or Jaipur, Udaipur"
          value={values.destination}
          onChange={(e) => update("destination", e.target.value, "destination")}
          aria-invalid={Boolean(errors.destination)}
          aria-describedby={errors.destination ? "destination-error" : "destination-hint"}
          className={inputClass}
        />
        {!errors.destination && (
          <p id="destination-hint" className="mt-1 text-xs text-white/50">
            The first city you name is where the trip starts.
          </p>
        )}
      </Field>

      <div className="grid grid-cols-2 gap-4">
        <Field id="month" label="Month" error={errors.month}>
          <select
            id="month"
            value={values.month}
            onChange={(e) => update("month", e.target.value, "month")}
            aria-invalid={Boolean(errors.month)}
            aria-describedby={errors.month ? "month-error" : undefined}
            className={inputClass}
          >
            <option value="" className="bg-slate-900">
              Choose…
            </option>
            {MONTHS.map((m) => (
              <option key={m} value={m} className="bg-slate-900">
                {m}
              </option>
            ))}
          </select>
        </Field>

        <Field id="days" label={`Days (1–${MAX_DAYS})`} error={errors.days}>
          <input
            id="days"
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_DAYS}
            placeholder="3"
            value={values.days}
            onChange={(e) => update("days", e.target.value, "days")}
            aria-invalid={Boolean(errors.days)}
            aria-describedby={errors.days ? "days-error" : undefined}
            className={inputClass}
          />
        </Field>
      </div>

      <Field id="startDate" label="Start date (optional)" error={errors.startDate}>
        <input
          id="startDate"
          type="date"
          value={values.startDate}
          onChange={(e) => pickStartDate(e.target.value)}
          aria-invalid={Boolean(errors.startDate)}
          aria-describedby={errors.startDate ? "startDate-error" : "startDate-hint"}
          className={`${inputClass} [color-scheme:dark]`}
        />
        {!errors.startDate && (
          <p id="startDate-hint" className="mt-1 text-xs text-white/50">
            Add it to get a real weather forecast when your trip is within 16 days.
          </p>
        )}
      </Field>

      <fieldset aria-describedby={errors.travelers ? "travelers-error" : undefined}>
        <legend className="text-sm font-medium text-white/90">Travelers</legend>
        <div className="mt-2 grid grid-cols-3 gap-3">
          <CountInput id="kids" label="Kids" hint="under 16" value={values.kids} invalid={Boolean(errors.travelers)} onChange={(v) => update("kids", v, "travelers")} />
          <CountInput id="adults" label="Adults" hint="16–65" value={values.adults} invalid={Boolean(errors.travelers)} onChange={(v) => update("adults", v, "travelers")} />
          <CountInput id="seniors" label="Seniors" hint="over 65" value={values.seniors} invalid={Boolean(errors.travelers)} onChange={(v) => update("seniors", v, "travelers")} />
        </div>
        <ErrorText id="travelers-error" message={errors.travelers} />
      </fieldset>

      <Field id="mobilityNotes" label="Mobility needs (optional)" error={errors.mobilityNotes}>
        <input
          id="mobilityNotes"
          type="text"
          placeholder="e.g. one senior uses a walking stick"
          value={values.mobilityNotes}
          onChange={(e) => update("mobilityNotes", e.target.value, "mobilityNotes")}
          aria-invalid={Boolean(errors.mobilityNotes)}
          aria-describedby={errors.mobilityNotes ? "mobilityNotes-error" : undefined}
          className={inputClass}
        />
      </Field>

      <Field id="budget" label="Budget (INR, whole trip)" error={errors.budgetINR} errorId="budgetINR-error">
        <div className="relative">
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-white/60">
            ₹
          </span>
          <input
            id="budget"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            placeholder="1,50,000"
            value={groupDigitsINR(values.budgetDigits)}
            onChange={(e) =>
              update("budgetDigits", e.target.value.replace(/\D/g, "").slice(0, 9), "budgetINR")
            }
            aria-invalid={Boolean(errors.budgetINR)}
            aria-describedby={
              errors.budgetINR ? "budgetINR-error" : converted ? "budget-converted" : undefined
            }
            className={`${inputClass} pl-7`}
          />
        </div>
      </Field>

      <div className="-mt-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-white/70">
          <label htmlFor="currency">Show prices in</label>
          <select
            id="currency"
            value={currency}
            onChange={(e) => onCurrencyChange(e.target.value as DisplayCurrency)}
            className="rounded-md border border-white/20 bg-white/10 px-2 py-1 text-xs text-white focus-visible:border-amber-300 focus-visible:outline-none"
          >
            {DISPLAY_CURRENCIES.map((c) => (
              <option key={c.code} value={c.code} className="bg-slate-900">
                {c.name}
              </option>
            ))}
          </select>
        </div>
        {converted && (
          <p id="budget-converted" className="mt-1.5 text-xs text-white/60">
            {converted}
          </p>
        )}
        {/* Always present, so screen readers announce the note when it appears. */}
        <p
          aria-live="polite"
          className={`text-xs empty:hidden ${ratesNote?.problem ? "text-amber-200" : "text-white/60"} ${ratesNote ? "mt-1.5" : ""}`}
        >
          {ratesNote?.text}
        </p>
      </div>

      <fieldset aria-describedby={errors.interests ? "interests-error" : "interests-hint"}>
        <legend className="text-sm font-medium text-white/90">Interests</legend>
        <p id="interests-hint" className="mt-1 text-xs text-white/50">
          Pick 1 to {MAX_INTERESTS}.
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {INTERESTS.map((interest) => {
            const selected = values.interests.includes(interest);
            return (
              <button
                key={interest}
                type="button"
                aria-pressed={selected}
                disabled={!selected && interestsFull}
                onClick={() => toggleInterest(interest)}
                className={`rounded-full border px-3 py-1.5 text-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200 disabled:cursor-not-allowed disabled:opacity-40 ${
                  selected
                    ? "border-amber-300 bg-amber-300 text-slate-950"
                    : "border-white/25 bg-white/5 text-white/85 hover:bg-white/15"
                }`}
              >
                {interest}
              </button>
            );
          })}
        </div>
        <ErrorText id="interests-error" message={errors.interests} />
      </fieldset>

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-full bg-amber-300 px-6 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200 disabled:cursor-wait disabled:opacity-70"
      >
        {loading ? "Planning your trip…" : "Plan my trip"}
      </button>
    </form>
  );
}

function Field({
  id,
  label,
  error,
  errorId = `${id}-error`,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  errorId?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-white/90">
        {label}
      </label>
      {children}
      <ErrorText id={errorId} message={error} />
    </div>
  );
}

function CountInput({
  id,
  label,
  hint,
  value,
  invalid,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  value: string;
  invalid: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs text-white/75">
        {label} <span className="text-white/45">({hint})</span>
      </label>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={0}
        max={10}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={invalid}
        className={inputClass}
      />
    </div>
  );
}

function ErrorText({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1 text-sm text-rose-300">
      {message}
    </p>
  );
}
