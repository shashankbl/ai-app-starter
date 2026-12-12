const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

/** Formats rupees with Indian digit grouping: 150000 → "₹1,50,000". */
export function formatINR(amount: number) {
  return inr.format(amount);
}

/** Groups digits the Indian way without the ₹ sign: "150000" → "1,50,000". */
export function groupDigitsINR(digits: string) {
  return digits ? Number(digits).toLocaleString("en-IN") : "";
}
