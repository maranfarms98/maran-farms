const LABELS = {
  bulk: "Bulk",
  new: "New",
  limited: "Limited Stock",
  bestseller: "Bestseller",
};

/** Padding and type scale from the label length so short tags stay readable and long ones fit the card. */
export function tagSizeClass(label = "") {
  const letters = label.replace(/\s/g, "").length;
  if (letters <= 4) {
    return "px-2.5 py-1 text-[0.7rem] tracking-[0.08em]";
  }
  if (letters <= 10) {
    return "px-2 py-0.5 text-[0.62rem] tracking-[0.04em]";
  }
  return "max-w-[9.5rem] px-1.5 py-0.5 text-[0.55rem] leading-tight tracking-normal whitespace-normal text-left";
}

export function ProductBadge({ type, className = "" }) {
  if (!type || !LABELS[type]) return null;
  const label = LABELS[type];
  return (
    <span
      className={`inline-flex items-center rounded-full bg-farm-accent font-semibold text-white uppercase ${tagSizeClass(label)} ${className}`}
    >
      {label}
    </span>
  );
}
