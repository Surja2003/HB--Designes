# HB Designs website

Next.js, React, TypeScript and Tailwind. The landing page `/` tells a scrolling
3D story and then runs on into the main site. `/home` is the same front page at
an address of its own.

## Run it

```
npm install
npm run dev        # http://localhost:3000
npm run check      # types, lint and content rules
npm run build && npm start
```

Node 20.9 or newer.

## Change the words and facts

Everything the client may want to change is in `content/`.

| File | What is in it |
|---|---|
| `site.ts` | Phone, email, office address, menu |
| `floor.ts` | The Floor: address, rates, rooms |
| `pages.ts`, `services.ts` | Page copy, questions and answers |
| `work.ts`, `illustrations.ts` | Projects, brands, portraits |
| `images.ts` | Which picture goes where. See `ASSETS.md` |

A fact marked `confirmed: false` shows a badge while developing and is left out
of a production build. `CONFIRM.md` lists all of them.

## Settings

Copy `.env.example` to `.env.local`, and set the same names where the site is
hosted.

- `NEXT_PUBLIC_SITE_URL`: the public address. While it is empty, every build
  asks search engines to stay away. Set it on launch day.
- `RESEND_API_KEY`, `ENQUIRY_FROM`: needed before the forms can send email.
  Until then they offer the phone number and WhatsApp instead.

## Put it online

Any host for Next.js will do, such as Vercel: connect the repository, add the
settings above, deploy.

If the old domain is still the client's, point it at the new site and set a
permanent (301) redirect from every old address to the same path on the new
domain, or to `/home` where there is no such page. Most registrars and hosts
have this as "redirect domain".

## The landing story

A device with a graphics chip draws the story live, at High, Medium or Low. The
page watches the frame rate, and asks for less if it falls under about 50 frames
a second. A device that still cannot keep up, or has no graphics chip, plays the
same story as recorded pictures (`public/story/*.film`) that follow the scroll.
A drawing made on the first screen goes up on the hoarding either way.

- `/?debug` shows the tier, the reason for it and the frame time. Development only.
- `/?tier=high`, `medium`, `low`, `film` or `still` holds one version.
- After changing anything a scene looks like, record it again. The steps are at
  the top of `scripts/record-story.mjs`.
