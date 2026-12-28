"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { formatMoney, formatRound, localeFor } from "@/lib/money";
import { usePrefs } from "@/lib/prefs";
import {
  DEFAULT_COUNTRY,
  KAKOBUY_ESTIMATOR,
  MAX_WEIGHT,
  MIN_WEIGHT,
  RATES_CHECKED,
  SHIPPING_COUNTRIES,
  shippingQuotes,
  shippingRange,
} from "@/lib/shipping";
import { useToolsText } from "@/lib/tools-text";

const COUNTRY_KEY = "fs:ship-country";

/** The visitor's country: their last pick, else the region of their browser language. */
export function useShipCountry(): [string, (country: string) => void] {
  const [country, setCountry] = useState(DEFAULT_COUNTRY);
  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem(COUNTRY_KEY);
    } catch {
      // storage blocked
    }
    // "fr-BE" → BE, "de" → DE. Catalan ("ca") is not Canada.
    const regions = navigator.languages.map((l) =>
      l === "ca" ? "ES" : (l.split("-").pop() ?? "").toUpperCase(),
    );
    const found = [saved ?? "", ...regions].find((c) =>
      SHIPPING_COUNTRIES.includes(c),
    );
    if (found) setCountry(found);
  }, []);
  const pick = useCallback((next: string) => {
    setCountry(next);
    try {
      window.localStorage.setItem(COUNTRY_KEY, next);
    } catch {
      // the pick still applies for this visit
    }
  }, []);
  return [country, pick];
}

/** Parcel weight inside what the estimator covers, in half kilos (rounded up). */
export function clampWeight(grams: number): number {
  return Math.min(
    MAX_WEIGHT,
    Math.max(MIN_WEIGHT, Math.ceil(grams / 500) * 500),
  );
}

/** Country + weight, and what each Kakobuy line would cost. */
export function ShippingEstimate({
  country,
  onCountry,
  grams,
  onGrams,
  children,
}: {
  country: string;
  onCountry: (country: string) => void;
  /** Parcel weight, already clamped (clampWeight). */
  grams: number;
  onGrams: (grams: number) => void;
  /** Shown between the country and the weight. */
  children?: ReactNode;
}) {
  const { lang, currency, rates } = usePrefs();
  const x = useToolsText();
  const quotes = useMemo(
    () => shippingQuotes(country, grams),
    [country, grams],
  );
  const range = shippingRange(quotes);
  const round = (usd: number) => {
    const amount = currency === "EUR" ? usd * rates.EUR : usd;
    return formatRound(
      amount < 50 ? Math.round(amount) : Math.round(amount / 5) * 5,
      currency,
      lang,
    );
  };
  const countries = useMemo(() => {
    const names = new Intl.DisplayNames(localeFor(lang), { type: "region" });
    return SHIPPING_COUNTRIES.map((code) => ({
      code,
      name: names.of(code) ?? code,
    })).sort((a, b) => a.name.localeCompare(b.name, lang));
  }, [lang]);
  const kilos = (grams / 1000).toLocaleString(localeFor(lang), {
    minimumFractionDigits: 1,
  });
  const checked = new Date(`${RATES_CHECKED}T12:00:00Z`).toLocaleDateString(
    localeFor(lang),
    {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    },
  );

  return (
    <div className="flex flex-col gap-6">
      <label className="flex flex-col gap-2 font-mono text-[11px] font-bold tracking-[0.2em] text-muted-foreground">
        {x.shipping.country}
        <select
          value={country}
          onChange={(e) => onCountry(e.target.value)}
          className="min-h-[48px] w-full cursor-pointer border border-border bg-card px-3 font-mono text-base font-normal tracking-normal text-foreground [color-scheme:dark] hover:border-foreground"
        >
          {countries.map((c) => (
            <option
              key={c.code}
              value={c.code}
              className="bg-card text-foreground"
            >
              {c.name}
            </option>
          ))}
        </select>
      </label>

      {children}

      <label className="flex flex-col gap-2 font-mono text-[11px] font-bold tracking-[0.2em] text-muted-foreground">
        <span className="flex items-baseline justify-between">
          {x.shipping.weight}
          <span className="font-mono text-xl tracking-normal text-foreground tabular-nums">
            {kilos} kg
          </span>
        </span>
        <input
          type="range"
          min={MIN_WEIGHT}
          max={MAX_WEIGHT}
          step={500}
          value={grams}
          onChange={(e) => onGrams(Number(e.target.value))}
          aria-valuetext={`${kilos} kg`}
          className="h-11 w-full cursor-pointer accent-primary"
        />
      </label>

      {range && (
        <div
          className="border-l-4 border-primary bg-card px-4 py-4"
          aria-live="polite"
        >
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
            {x.shipping.total}
          </p>
          <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-primary">
            {round(range[0])} – {round(range[1])}
          </p>
          <p className="mt-2 font-mono text-xs leading-relaxed text-muted-foreground">
            {x.shipping.totalNote}
          </p>
        </div>
      )}

      <div>
        <h2 className="mb-2 font-mono text-[11px] font-bold tracking-[0.2em] text-muted-foreground">
          {x.shipping.lines}
        </h2>
        <ul className="divide-y divide-border border-y border-border">
          {quotes.map((q) => (
            <li
              key={q.name}
              className="flex items-center justify-between gap-4 py-3.5"
            >
              <span className="min-w-0">
                <span className="block font-mono text-[13px] leading-snug text-foreground">
                  {q.name}
                </span>
                <span className="mt-1 block font-mono text-xs text-muted-foreground">
                  {x.shipping.days(...q.days)}
                </span>
              </span>
              <span className="shrink-0 font-mono text-base tabular-nums text-foreground">
                {formatMoney(q.usd, currency, lang, rates)}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <p className="font-mono text-xs leading-relaxed text-muted-foreground">
        {x.shipping.source(checked)}{" "}
        <a
          href={KAKOBUY_ESTIMATOR}
          target="_blank"
          rel="noopener noreferrer"
          className="text-foreground underline underline-offset-4 hover:text-primary"
        >
          {x.shipping.exact}
        </a>
      </p>
    </div>
  );
}
