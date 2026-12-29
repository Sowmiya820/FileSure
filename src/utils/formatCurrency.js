const CRORE = 10_000_000;
const LAKH = 100_000;

export function formatInrAmount(amountInr, options = {}) {
  const {
    scale = "auto", // "auto" | "inr" | "lakhs" | "crores"
    decimals = 2,
    signed = false,
    fallback = "—",
  } = options;

  if (typeof amountInr !== "number" || !Number.isFinite(amountInr)) {
    return fallback;
  }

  const sign = amountInr < 0 ? "-" : signed && amountInr > 0 ? "+" : "";
  const abs = Math.abs(amountInr);

  let chosenScale = scale;
  if (scale === "auto") {
    if (abs >= CRORE) chosenScale = "crores";
    else if (abs >= LAKH) chosenScale = "lakhs";
    else chosenScale = "inr";
  }

  if (chosenScale === "crores") {
    const val = (abs / CRORE).toFixed(decimals);
    return `${sign}₹${val} Cr`;
  }

  if (chosenScale === "lakhs") {
    const val = (abs / LAKH).toFixed(decimals);
    return `${sign}₹${val} L`;
  }

  const formatted = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: abs % 1 === 0 ? 0 : decimals,
  }).format(abs);
  return `${sign}₹${formatted}`;
}

export function formatPercent(value, decimals = 1, signed = false) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return "—";
  }
  const sign = value > 0 && signed ? "+" : "";
  return `${sign}${value.toFixed(decimals)}%`;
}

export function pickChartScale(valuesInr = []) {
  const finite = valuesInr.filter((v) => typeof v === "number" && Number.isFinite(v));
  if (finite.length === 0) return "lakhs";
  const maxAbs = Math.max(...finite.map((v) => Math.abs(v)));
  if (maxAbs >= CRORE) return "crores";
  if (maxAbs >= LAKH) return "lakhs";
  return "inr";
}

export function toScaledNumber(amountInr, scale = "lakhs") {
  if (typeof amountInr !== "number" || !Number.isFinite(amountInr)) {
    return null;
  }
  if (scale === "crores") return amountInr / CRORE;
  if (scale === "lakhs") return amountInr / LAKH;
  return amountInr;
}