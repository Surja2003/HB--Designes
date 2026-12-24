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

/** Opens a Google Maps search for the address. */
export function mapSearchUrl(address: Address): string {
  const query = encodeURIComponent(addressLine(address).replace("\u00a0", " "));
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}

/** The map that can be shown inside a page. Only loaded when asked for. */
export function mapEmbedUrl(address: Address): string {
  const query = encodeURIComponent(addressLine(address).replace("\u00a0", " "));
  return `https://www.google.com/maps?q=${query}&output=embed`;
}
