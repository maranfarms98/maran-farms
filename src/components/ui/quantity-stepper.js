"use client";

import { useId } from "react";
import { Minus, Plus } from "lucide-react";
import { quantityError } from "@/lib/catalog-order";

export function QuantityStepper({ value, onChange, rules, label = "Quantity", stretchDesktop = false }) {
  const errorId = useId();
  const error = quantityError(value, rules);
  const quantity = error ? rules.min : Number(value);

  return (
    <div className="min-w-0">
      <div className={`inline-flex h-11 max-w-full items-center rounded-full border border-farm-green-dark/15 bg-white ${stretchDesktop ? "lg:flex lg:w-full" : ""}`}>
        <button
          type="button"
          aria-label={`Decrease ${label.toLowerCase()}`}
          disabled={!!error || quantity <= rules.min}
          className="focus-ring flex size-11 shrink-0 items-center justify-center rounded-full text-farm-green disabled:opacity-40"
          onClick={() => onChange(String(quantity - rules.step))}
        >
          <Minus className="size-4" aria-hidden />
        </button>
        <input
          type="text"
          inputMode="numeric"
          value={value}
          aria-label={label}
          aria-invalid={!!error}
          aria-describedby={error ? errorId : undefined}
          className={`focus-ring h-11 w-16 min-w-0 rounded-md bg-transparent text-center text-sm font-semibold text-farm-green-dark ${stretchDesktop ? "lg:flex-1" : ""}`}
          onChange={(event) => onChange(event.target.value)}
        />
        <button
          type="button"
          aria-label={`Increase ${label.toLowerCase()}`}
          disabled={!!error || quantity + rules.step > rules.max}
          className="focus-ring flex size-11 shrink-0 items-center justify-center rounded-full text-farm-green disabled:opacity-40"
          onClick={() => onChange(String(quantity + rules.step))}
        >
          <Plus className="size-4" aria-hidden />
        </button>
      </div>
      {error && <p id={errorId} role="status" className="mt-1 text-sm text-farm-accent-dark">{error}</p>}
    </div>
  );
}
