export type Address = {
  street: string;
  area: string;
  city: string;
  postcode: string;
};

/** "1A, Madan Pal Lane, Bhawanipur, Kolkata 700025" */
export function addressLine({ street, area, city, postcode }: Address): string {
  return `${street}, ${area}, ${city}\u00a0${postcode}`;
}
