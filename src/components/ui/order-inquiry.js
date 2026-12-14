"use client";

import { useRef, useState } from "react";
import { MessageCircle } from "lucide-react";
import { buildOrderDraft, waUrl } from "@/lib/whatsapp";
import { WHATSAPP_DISPLAY } from "@/lib/site";
import { trackStorefront } from "@/lib/storefront-events";

export function OrderInquiry({ lines, source, disabled = false, secondary = false }) {
  const [copy, setCopy] = useState(null);
  const [pin, setPin] = useState("");
  const invalidPin = pin !== "" && !/^\d{6}$/.test(pin);
  const blocked = disabled || invalidPin;
  const lastClick = useRef(0);
  const draft = blocked ? "" : buildOrderDraft(lines, pin);
  const label = secondary ? "Ask on WhatsApp" : "Check delivery & order on WhatsApp";
  const colors = secondary
    ? "border border-farm-green/25 bg-white text-farm-green"
    : "bg-farm-green text-farm-green-light";
  const actionClass = `focus-ring inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-3 py-2 text-center text-sm font-semibold ${colors}`;
  const copyOrder = async () => {
    try {
      await navigator.clipboard.writeText(draft);
      setCopy({ draft, success: true });
    } catch {
      setCopy({ draft, success: false });
    }
  };

  return (
    <div className="space-y-2">
      {blocked ? (
        <button type="button" disabled className={`${actionClass} opacity-50`}>
          {label}
        </button>
      ) : (
        <a
          className={actionClass}
          href={waUrl(draft)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(event) => {
            const now = Date.now();
            if (now - lastClick.current < 1000) {
              event.preventDefault();
              return;
            }
            lastClick.current = now;
            trackStorefront("whatsapp-order-click", lines.length === 1 ? lines[0].product : null, source);
          }}
        >
          <MessageCircle className="size-4 shrink-0" aria-hidden />
          {label}
        </a>
      )}
      <p className="text-xs leading-relaxed text-farm-sage">
        Share your PIN code on WhatsApp to confirm delivery, charges and availability.{" "}
        <a href="/terms-of-service#delivery" target="_blank" rel="noopener noreferrer" className="focus-ring underline">
          Delivery and replacement terms
        </a>
      </p>
      <details className="text-sm text-farm-sage">
        <summary className="focus-ring min-h-11 w-fit cursor-pointer py-3 text-farm-green underline">Add delivery PIN (optional)</summary>
        <label className="block">
          Six-digit delivery PIN
          <input
            type="text"
            value={pin}
            onChange={(event) => setPin(event.target.value)}
            inputMode="numeric"
            aria-invalid={invalidPin}
            className="focus-ring mt-1 block h-11 w-32 rounded-lg border border-farm-green/25 bg-white px-3 text-farm-green-dark"
          />
        </label>
        {invalidPin && <p role="status" className="mt-1 text-farm-accent-dark">Enter six digits or leave the PIN blank.</p>}
      </details>
      <div className="flex flex-wrap items-center gap-x-3 text-sm">
        <button type="button" onClick={copyOrder} disabled={blocked} className="focus-ring min-h-11 text-farm-green underline disabled:opacity-50">
          Copy order details
        </button>
        <span className="text-farm-sage">WhatsApp {WHATSAPP_DISPLAY}</span>
      </div>
      {copy?.draft === draft && (copy.success ? (
        <p role="status" className="text-sm text-farm-green">Order details copied.</p>
      ) : (
        <div>
          <p role="status" className="text-sm text-farm-sage">Select the text below to copy it.</p>
          <textarea aria-label="Order details" readOnly value={draft} rows={4} className="focus-ring w-full rounded-lg bg-white p-2 text-sm" />
        </div>
      ))}
    </div>
  );
}
