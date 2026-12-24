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
  intro:
    "The Floor is our own studio, and you can rent it. Shoot in it or rehearse in it, a full shift at a time.",
  description:
    "Rent The Floor, an air-conditioned white studio in New Alipore, Kolkata, by the 8-hour shift. For still photography, dance and theatre rehearsals.",
  bookingNote:
    "This is a request, not a confirmed booking. We will call you to check the date.",
  estimateNote: "Estimate. We'll confirm by phone.",
  planDescription:
    "The Floor is the large room in the middle. The side room is to its left and the toilet to its right. The green room is a long, narrow room along the bottom edge, between The Floor and the open terrace. There are stairs at the top, and more stairs at the bottom left, with a passage that leads into The Floor.",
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
