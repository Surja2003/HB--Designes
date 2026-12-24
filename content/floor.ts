/**
 * The Floor, the studio for rent. Location and rates were confirmed by the
 * client in December 2026. Rates appear here and nowhere else.
 */
export const floor = {
  name: "The Floor",
  href: "/the-floor",
  headline: "A bright white floor in New Alipore. Yours for the shift.",
  address: {
    street: "P 546, Block N",
    area: "New Alipore",
    city: "Kolkata",
    postcode: "700053",
  },
  shiftHours: 8,
  rates: [
    { id: "photography", use: "Still photography", perShift: 6000 },
    { id: "rehearsal", use: "Dance and theatre rehearsal", perShift: 10000 },
  ],
  extraHour: 500,
  features: [
    "Air-conditioned floor",
    "Air-conditioned make-up room",
    "8-hour shift with a caretaker",
    "Green room",
    "Toilet",
    "Open terrace alongside",
  ],
  /** Only two rooms have sizes in the brochure. The rest are not to scale. */
  rooms: [
    { name: "The Floor", size: "24'7\" × 12'5\"" },
    { name: "Side room", size: "5'7\" × 9'2\"" },
    { name: "Green room", size: null },
    { name: "Toilet", size: null },
    { name: "Stairs", size: null },
    { name: "Open terrace", size: null },
  ],
} as const;

const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatRupees(amount: number): string {
  return rupees.format(amount);
}
