# To confirm with the client

Everything here is marked `confirmed: false` in `/content`, or has no value yet.
In development these items show a "confirm" badge. In a production build they do
not appear at all.

To confirm a fact: correct its `value` in the content file, set
`confirmed: true`, and tick it here.

## Open items

- [ ] **1. Domain.** Exact name of the new `.design` domain.
      `openFacts.domain` in `content/site.ts`
- [ ] **2. Logo file.** The original vector logo. The site uses a redraw of a
      small picture until then. Replace the paths in `content/logo.ts`.
      `openFacts.logoFile` in `content/site.ts`
- [ ] **3a. Working hours.** `openFacts.hours` in `content/site.ts`
- [ ] **3b. Social media links.** `openFacts.social` in `content/site.ts`
- [ ] **3c. Team names and photos.** `openFacts.team` in `content/site.ts`
- [ ] **4. Client logos.** For each brand below: may we show the logo, and what
      did HB Designs do for them? `brands` in `content/work.ts` and
      `openFacts.clientLogos` in `content/site.ts`
- [ ] **5. Event photos.** Permission to publish photos that show performers or
      other recognisable people. `openFacts.eventPhotos` in `content/site.ts`
- [ ] **6. Events.** Which events did HB Designs manage?
      `events` in `content/work.ts` and `openFacts.events` in `content/site.ts`

## 4. Brand by brand

The brochure's logo page has no caption. Do not write "logos we designed" until
the client confirms it.

| Brand, as spelled in the brochure | May we show it? | What HB Designs did |
|---|---|---|
| Citi Mart | | |
| Mega Shop | | |
| Aquatica | | |
| Kartica Racing Circuit | | |
| Baazar Kolkata | | |
| Vishal Garments | | |
| Spice Garden | | |
| Curio-city | | |
| Orko's | | |
| La Lingerie | | |
| যাচ্ছি | | |
| City Shop | | |
| Ramans | | |
| Bazaar India | | |
| Bharatiya Loksanskriti Utsav | | |
| Unix | | |
| The Gariahaat Mall | | |
| Chirag | | |
| Rendezvous | | |
| Fashion Mart | | |
| Chilli Garlic | | |
| Pink Bunnies | | |
| KLH | | |
| Rhino TMT Bar | | |
| Smithy Group | | |
| The Lake Land Country Club | | |
| Arcvac Speciality Steels | | |
| King Lal | | |
| SRFTI (public body, take extra care) | | |
| Biswa Bangla (public body, take extra care) | | |
| Ogo Badhu Sundari | | |

Two more marks are on that page but not in the brief's list, so they are not in
`content/work.ts` either. Please name them:

- A green panel with a white line figure on a bicycle, carrying the Biswa Bangla
  emblem.
- A drawing of a woman behind an open book. The cover reads "Study &" and a word
  that is too small to read.

## 6. Event by event

| Event, as spelled in the brochure | Did HB Designs manage it? |
|---|---|
| Bharatiya Lok Sanskriti Utsav | |
| Viva Show | |
| Rakhi Shawant show | |
| A name ending "...nment Fair", partly hidden by a photo | |

The last two are not in `content/work.ts`. One names a performer, and the other
cannot be read in full.

## Please read and approve

These are written for the site and are already visible, so the client should read
them before launch.

- [ ] **Page copy.** Service pages and About, in `content/services.ts` and
      `content/pages.ts`. It is based on the brief, but it describes how HB
      Designs works, so it should sound right to them.
- [ ] **Privacy page.** `content/privacy.ts`. It describes what the site does with
      enquiries. Have someone who knows Indian data protection law check it.
