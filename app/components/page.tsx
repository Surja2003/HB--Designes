import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { GraphiteLine } from "@/components/brand/graphite-line";
import { Logo } from "@/components/brand/logo";
import { Pencil } from "@/components/brand/pencil";
import { FactValue } from "@/components/facts/confirm";
import { BottomBarButtons } from "@/components/layout/bottom-bar";
import { HeaderBar } from "@/components/layout/header";
import { Button, ButtonLink } from "@/components/ui/button";
import {
  CheckboxField,
  ChoiceField,
  SelectField,
  TextAreaField,
  TextField,
} from "@/components/ui/fields";
import { FormMessage } from "@/components/ui/form-message";
import { SiteImage } from "@/components/ui/site-image";
import { StepperField } from "@/components/ui/stepper-field";
import { TextLink } from "@/components/ui/text-link";
import { floor, formatRupees } from "@/content/floor";
import { images } from "@/content/images";
import { services } from "@/content/services";
import { enquiryHref, openFacts, site } from "@/content/site";
import { brands, events } from "@/content/work";
import { addressLine } from "@/lib/address";
import { contrast } from "@/lib/contrast";
import { visibleFacts } from "@/lib/facts";

export const metadata: Metadata = {
  title: "Components",
  description: "Every part the HB Designs website is built from.",
  robots: { index: false, follow: false },
};

/** A working page for the team. Production builds only show it on request. */
const available =
  process.env.NODE_ENV !== "production" || process.env.SHOW_COMPONENTS === "1";

const sections = [
  ["logo", "Logo"],
  ["colour", "Colour"],
  ["type", "Type"],
  ["buttons", "Buttons and links"],
  ["fields", "Form fields"],
  ["navigation", "Navigation"],
  ["line", "Line and pencil"],
  ["images", "Images"],
  ["facts", "Facts to confirm"],
] as const;

type SectionId = (typeof sections)[number][0];

function Section({
  id,
  note,
  children,
}: {
  id: SectionId;
  note: ReactNode;
  children: ReactNode;
}) {
  const title = sections.find(([key]) => key === id)?.[1];
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="border-t border-rule py-14 md:py-20"
    >
      <div className="wrap">
        <div className="grid-page mb-10 gap-y-3 md:mb-12">
          <h2 id={`${id}-title`} className="display-2 col-span-4 md:col-span-6">
            {title}
          </h2>
          <p className="measure col-span-4 text-graphite md:col-span-6">
            {note}
          </p>
        </div>
        {children}
      </div>
    </section>
  );
}

/* ---------- Colour ---------- */

const palette = [
  { name: "paper", hex: "#FAFAF7", use: "Main background", span: "md:col-span-5" },
  { name: "slate", hex: "#373C42", use: "Landing hero, footer", span: "md:col-span-4" },
  { name: "ink", hex: "#23272C", use: "Main text, darkest surfaces", span: "md:col-span-3" },
  { name: "pencil-yellow", hex: "#EFC82A", use: "Main button on dark", span: "md:col-span-4" },
  { name: "pencil-red", hex: "#E12129", use: "Large shapes only", span: "md:col-span-3" },
  { name: "pencil-red-text", hex: "#760202", use: "Buttons and small red text on paper", span: "md:col-span-5" },
  { name: "wood", hex: "#FBEDDF", use: "Soft panels", span: "md:col-span-3" },
  { name: "silver", hex: "#D9D7D8", use: "Second text colour on dark", span: "md:col-span-5" },
  { name: "graphite", hex: "#5B6067", use: "Second text colour on paper, the line", span: "md:col-span-4" },
] as const;

const registration = [
  { name: "cyan", hex: "#00AEEF" },
  { name: "magenta", hex: "#EC008C" },
  { name: "key", hex: "#1A1A1A" },
] as const;

const serviceHex: Record<string, string> = {
  "service-print": "#00763A",
  "service-outdoor": "#B5006E",
  "service-media": "#98151A",
  "service-events": "#8E0052",
  "service-web": "#0B4E9F",
  "service-photo": "#23272C",
};

const pairs = [
  { text: "Ink on paper", fg: "#23272C", bg: "#FAFAF7" },
  { text: "Graphite on paper", fg: "#5B6067", bg: "#FAFAF7" },
  { text: "White on dark red", fg: "#FFFFFF", bg: "#760202" },
  { text: "Ink on yellow", fg: "#23272C", bg: "#EFC82A" },
  { text: "White on slate", fg: "#FFFFFF", bg: "#373C42" },
  { text: "Silver on slate", fg: "#D9D7D8", bg: "#373C42" },
] as const;

const ratio = (a: string, b: string) => `${contrast(a, b).toFixed(1)}:1`;
const textOn = (hex: string) =>
  contrast("#23272C", hex) > contrast("#FFFFFF", hex) ? "#23272C" : "#FFFFFF";

function ColourSection() {
  return (
    <Section
      id="colour"
      note="Components take their colours from the surface they sit on. That is how red text stays off slate, and yellow text stays off paper."
    >
      <ul className="grid-page gap-y-4 md:gap-y-6">
        {palette.map((colour) => (
          <li
            key={colour.name}
            className={`flex min-h-36 flex-col justify-end rounded-cut p-3.5 md:min-h-44 md:p-4 ${colour.span} ${
              colour.name === "paper"
                ? "col-span-4 border border-rule"
                : "col-span-2"
            }`}
            style={{ background: colour.hex, color: textOn(colour.hex) }}
          >
            <span className="font-semibold leading-snug">{colour.name}</span>
            <span className="small">{colour.hex}</span>
            <span className="small leading-snug">{colour.use}</span>
          </li>
        ))}
      </ul>

      <h3 className="display-3 mt-14">One colour for each service</h3>
      <ul className="mt-5">
        {services.map((service) => {
          const hex = serviceHex[service.colour] ?? "#23272C";
          return (
            <li
              key={service.slug}
              className="flex flex-wrap items-baseline justify-between gap-x-6 border-t border-rule py-3"
              style={{ color: hex }}
            >
              <span className="display-2">{service.name}</span>
              <span className="small text-graphite">
                {hex}, {ratio(hex, "#FAFAF7")} on paper
              </span>
            </li>
          );
        })}
      </ul>

      <div className="grid-page mt-14 gap-y-12">
        <div className="col-span-4 md:col-span-7">
          <h3 className="display-3">Contrast, measured</h3>
          <p className="mt-2 text-graphite">
            Normal text needs at least 4.5:1.
          </p>
          <ul className="mt-5 grid gap-px sm:grid-cols-2">
            {pairs.map((pair) => (
              <li
                key={pair.text}
                className="flex justify-between gap-4 px-4 py-3.5 font-semibold"
                style={{ background: pair.bg, color: pair.fg }}
              >
                <span>{pair.text}</span>
                <span className="tabular-nums">{ratio(pair.fg, pair.bg)}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="col-span-4 md:col-span-4 md:col-start-9">
          <h3 className="display-3">Registration colours</h3>
          <p className="mt-2 text-graphite">
            For the loader and image hovers only. Never for text.
          </p>
          <ul className="mt-5">
            {registration.map((colour) => (
              <li key={colour.name} className="flex items-center gap-4 py-1.5">
                <span
                  className="h-9 w-20 rounded-cut"
                  style={{ background: colour.hex }}
                />
                {colour.name} {colour.hex}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  );
}

/* ---------- Form fields ---------- */

const serviceOptions = [
  ...services.map(({ slug, name }) => ({ value: slug as string, label: name })),
  { value: "the-floor", label: floor.name },
];

const floorOptions = floor.rates.map((rate) => ({
  value: rate.id,
  label: rate.use,
  note: formatRupees(rate.perShift),
}));

function FieldsSection() {
  return (
    <Section
      id="fields"
      note="Labels stay visible, optional fields say so, and every error says how to fix it. These samples do not send anything. The working forms come in phase 2."
    >
      <div className="grid-page gap-y-14">
        <div className="col-span-4 space-y-6 md:col-span-6 md:pr-6">
          <h3 className="display-3">Ready to fill in</h3>
          <TextField label="Your name" name="name" autoComplete="name" required />
          <TextField
            label="Phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            hint="10-digit Indian mobile, with or without +91"
            required
          />
          <TextField
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
          />
          <SelectField
            label="What do you need?"
            name="service"
            options={serviceOptions}
            required
          />
          <TextAreaField
            label="Message"
            name="message"
            hint="What is it for, and when do you need it?"
            required
          />
          <CheckboxField name="consent" required>
            You may contact me about this enquiry.
          </CheckboxField>
        </div>

        <div className="col-span-4 space-y-6 md:col-span-6 md:pl-6">
          <h3 className="display-3">With errors</h3>
          <TextField
            label="Your name"
            name="name-error"
            error="Please tell us your name."
            required
          />
          <TextField
            label="Phone"
            name="phone-error"
            type="tel"
            inputMode="tel"
            defaultValue="90621"
            hint="10-digit Indian mobile, with or without +91"
            error="This number is too short. Please enter all 10 digits."
            required
          />
          <TextField
            label="Email"
            name="email-error"
            type="email"
            defaultValue="name@"
            error="This email is incomplete. Add the part after the @, or leave it empty."
          />
          <SelectField
            label="What do you need?"
            name="service-error"
            options={serviceOptions}
            error="Please choose one, so the right person calls you."
            required
          />
          <TextAreaField
            label="Message"
            name="message-error"
            error="Please write a line or two about the job."
            required
          />
          <CheckboxField
            name="consent-error"
            error="Please tick this box so we can call you back."
            required
          >
            You may contact me about this enquiry.
          </CheckboxField>
        </div>

        <div className="col-span-4 space-y-6 md:col-span-6 md:pr-6">
          <h3 className="display-3">For studio bookings</h3>
          <ChoiceField
            label="What will you use The Floor for?"
            name="use"
            hint={`Rate for a shift of ${floor.shiftHours} hours`}
            options={floorOptions}
            defaultValue={floorOptions[0]?.value}
            required
          />
          <StepperField
            label="Hours"
            name="hours"
            hint={`Each hour after ${floor.shiftHours} is ${formatRupees(floor.extraHour)}`}
            min={1}
            max={24}
            defaultValue={floor.shiftHours}
          />
          <TextField label="Preferred date" name="date" type="date" required />
        </div>

        <div className="col-span-4 space-y-6 md:col-span-6 md:pl-6">
          <h3 className="display-3">Other states</h3>
          <ChoiceField
            label="What will you use The Floor for?"
            name="use-error"
            options={floorOptions}
            error="Please choose one."
            required
          />
          <TextField
            label="Not available"
            name="disabled"
            defaultValue="This field is switched off"
            disabled
            required
          />
          <FormMessage
            kind="sent"
            title={`Thanks, [name]. We have your message and will call you on [number].`}
          />
          <FormMessage kind="failed" title="Your message did not go through.">
            Everything you typed is still here. Try again, or call{" "}
            <a href={site.phone.href} className="font-semibold underline">
              {site.phone.display}
            </a>
            .
          </FormMessage>
        </div>
      </div>
    </Section>
  );
}

/* ---------- Page ---------- */

export default function ComponentsPage() {
  if (!available) notFound();

  const shownBrands = visibleFacts(brands);
  const shownEvents = visibleFacts(events);

  return (
    <>
      <div className="wrap pb-14 pt-12 md:pb-20 md:pt-20">
        <h1 className="display-1">
          The parts we
          <br />
          build with
        </h1>
        <GraphiteLine pencil className="mr-20 mt-14 md:mr-36 md:mt-10" />
        <div className="grid-page mt-8 gap-y-8">
          <p className="lead col-span-4 md:col-span-6">
            Every page of the {site.name} site is put together from the pieces
            below. This page is for the team and is not part of the public site.
          </p>
          <nav
            aria-label="On this page"
            className="col-span-4 md:col-span-5 md:col-start-8"
          >
            <ul className="flex flex-wrap gap-x-6 gap-y-1">
              {sections.map(([id, title]) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    className="inline-block py-1.5 font-semibold underline decoration-rule decoration-2 underline-offset-4 hover:decoration-ink"
                  >
                    {title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>

      <Section
        id="logo"
        note="Dark red and black on paper. All white on dark. Never shorter than 50 pixels, so DESIGNS can still be read."
      >
        <div className="grid-page gap-y-4">
          <div className="col-span-4 grid min-h-72 place-items-center rounded-cut border border-rule p-8 md:col-span-7">
            <Logo height={190} />
          </div>
          <div
            data-surface="slate"
            className="col-span-4 grid min-h-72 place-items-center rounded-cut p-8 md:col-span-5"
          >
            <Logo tone="white" height={190} />
          </div>
          <div className="col-span-4 flex items-end gap-10 pt-4 md:col-span-12">
            <figure>
              <Logo height={50} />
              <figcaption className="small mt-3 text-graphite">
                Smallest size, 50px
              </figcaption>
            </figure>
            <figure>
              <Logo height={54} />
              <figcaption className="small mt-3 text-graphite">
                In the header, 54px
              </figcaption>
            </figure>
          </div>
        </div>
      </Section>

      <ColourSection />

      <Section
        id="type"
        note="Anybody for headings, set wide. Anek Latin for reading. Anek Bangla for Bengali words. Sentence case everywhere."
      >
        <p className="display-1">Every brand starts with a mark.</p>
        <p className="display-2 mt-10 max-w-[22ch]">
          On the desk, on the shelf, in the hand.
        </p>
        <p className="display-3 mt-10">We design it, print it and put it up.</p>
        <div className="grid-page mt-10 gap-y-8">
          <p className="lead col-span-4 md:col-span-7">
            {site.name} has been an advertising and design agency in Kolkata
            since {site.established}. We help small businesses make a strong
            first impression, and larger ones run campaigns from concept to
            delivery.
          </p>
          <div className="col-span-4 md:col-span-5">
            <p>
              This is body text. It is never smaller than 16 pixels on a phone,
              and no line runs past 65 characters.
            </p>
            <p lang="bn" className="mt-4 text-3xl font-semibold leading-snug">
              কলকাতা, ভবানীপুর
            </p>
          </div>
        </div>
        <div className="mt-14 overflow-hidden border-t border-rule pt-8">
          <p className="display-2 widen">{site.tagline}</p>
          <p className="mt-3 text-graphite">
            Short headings can widen as they scroll into view. They stay still
            if the visitor has asked for less motion.
          </p>
        </div>
      </Section>

      <Section
        id="buttons"
        note="One main button for each screen. White on dark red when it sits on paper, ink on yellow when it sits on dark."
      >
        <div className="grid-page gap-y-6">
          {(["paper", "slate"] as const).map((surface) => (
            <div
              key={surface}
              data-surface={surface}
              className={`col-span-4 rounded-cut p-6 md:col-span-6 md:p-9 ${
                surface === "paper" ? "border border-rule" : ""
              }`}
            >
              <h3 className="display-3">On {surface}</h3>
              <div className="mt-6 flex flex-wrap gap-3">
                <ButtonLink href={enquiryHref} arrow>
                  Start a project
                </ButtonLink>
                <ButtonLink href="/work" look="secondary">
                  See our work
                </ButtonLink>
                <ButtonLink href={site.phone.href} icon="phone">
                  Call {site.phone.display}
                </ButtonLink>
                <ButtonLink
                  href={site.whatsapp.href}
                  icon="whatsapp"
                  look="secondary"
                >
                  Send on WhatsApp
                </ButtonLink>
                <Button busy>Sending…</Button>
                <Button disabled>Not available</Button>
              </div>
              <p className="mt-8">
                <TextLink href="/services/branding-print" arrow>
                  See branding and print
                </TextLink>
              </p>
              <p className="mt-4 text-fg-soft">
                Links inside a sentence{" "}
                <TextLink href="/the-floor" className="text-fg">
                  look like this
                </TextLink>{" "}
                and redraw when you point at them.
              </p>
            </div>
          ))}
        </div>
      </Section>

      <FieldsSection />

      <Section
        id="navigation"
        note="The live header, menu, footer and bottom bar are on this page too. On a phone, tap Menu at the top. The full navigation takes over at 896 pixels."
      >
        <h3 className="display-3 mb-4">Header on dark, for the landing page</h3>
        <div data-surface="slate" className="rounded-cut">
          <HeaderBar tone="white" />
        </div>
        <h3 className="display-3 mb-4 mt-12">Bottom bar on a phone</h3>
        <div className="max-w-96">
          <BottomBarButtons />
        </div>
      </Section>

      <Section
        id="line"
        note="The line stretches to any width. The pencil stays pinned to the point where it ends."
      >
        <div className="space-y-24 pt-16">
          <GraphiteLine pencil className="mr-20 md:mr-36" />
          <GraphiteLine pencil className="max-w-44" />
        </div>
        <div className="mt-16 flex items-end gap-6 rounded-cut bg-wood p-6 md:gap-10 md:p-8">
          <Pencil className="h-40 w-auto flex-none md:h-64" />
          <p className="max-w-[28ch]">
            The brochure pencil, redrawn. It is the site&rsquo;s hero, not part
            of the logo.
          </p>
        </div>
      </Section>

      <Section
        id="images"
        note="Each placeholder has the right shape and says what goes there. In production, empty ones disappear and the layout closes up. The full list is in ASSETS.md."
      >
        <div className="grid-page items-start gap-y-4 md:gap-y-6">
          <div className="col-span-4 md:col-span-8">
            <SiteImage image={images.workOutdoor} />
          </div>
          <div className="col-span-2 md:col-span-4">
            <SiteImage image={images.workPrint} />
          </div>
          <div className="col-span-2 md:col-span-3">
            <SiteImage image={images.portrait} />
          </div>
          <div className="col-span-4 md:col-span-9">
            <SiteImage image={images.floorWide} />
          </div>
        </div>
      </Section>

      <Section
        id="facts"
        note="Anything the client has not confirmed carries a badge here. In production it is left out completely. The full list is in CONFIRM.md."
      >
        <div className="grid-page gap-y-12">
          <div className="col-span-4 md:col-span-5">
            <h3 className="display-3">Confirmed</h3>
            <dl className="mt-4 divide-y divide-rule border-y border-rule">
              {[
                ["Office", addressLine(site.office)],
                ["Phone and WhatsApp", site.phone.display],
                ["Email", site.email.display],
                ["Since", String(site.established)],
                [floor.name, addressLine(floor.address)],
                ...floor.rates.map((rate) => [
                  rate.use,
                  `${formatRupees(rate.perShift)} for ${floor.shiftHours} hours`,
                ]),
                ["Each extra hour", formatRupees(floor.extraHour)],
              ].map(([term, detail]) => (
                <div key={term} className="py-3">
                  <dt className="small text-graphite">{term}</dt>
                  <dd className="break-words font-semibold leading-snug">
                    {detail}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          {shownBrands.length > 0 ? (
            <div className="col-span-4 md:col-span-6 md:col-start-7">
              <h3 className="display-3">Not confirmed yet</h3>
              <ul className="mt-4 divide-y divide-rule border-y border-rule">
                {Object.entries(openFacts).map(([key, fact]) => (
                  <FactValue key={key} fact={fact}>
                    {(value, badge) => (
                      <li className="py-3">
                        {value}
                        {badge}
                      </li>
                    )}
                  </FactValue>
                ))}
                {shownEvents.map((fact) => (
                  <FactValue key={fact.value} fact={fact}>
                    {(value, badge) => (
                      <li className="py-3">
                        Event: {value}
                        {badge}
                      </li>
                    )}
                  </FactValue>
                ))}
              </ul>
              <p className="mt-6">
                {shownBrands.length} brand names from the brochure:
              </p>
              <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-graphite">
                {shownBrands.map(({ value }) => (
                  <li key={value.name} lang={value.lang}>
                    {value.name}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </Section>
    </>
  );
}
