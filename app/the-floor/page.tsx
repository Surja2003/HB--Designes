import type { Metadata } from "next";
import { BookingForm } from "@/components/forms/booking-form";
import { FloorModel } from "@/components/sections/floor-model";
import { FloorPlan, FloorWalls } from "@/components/sections/floor-plan";
import { ButtonLink } from "@/components/ui/button";
import { SiteImage } from "@/components/ui/site-image";
import { TextLink } from "@/components/ui/text-link";
import { floor, formatRupees } from "@/content/floor";
import { hasImage, images } from "@/content/images";
import { site } from "@/content/site";
import { addressLine, mapSearchUrl } from "@/lib/address";

export const metadata: Metadata = {
  title: `${floor.name}, studio for rent in New Alipore`,
  description: floor.description,
};

export default function FloorPage() {
  const [main, side] = floor.rooms;

  return (
    <>
      <div className="wrap grid-page items-end gap-y-8 pb-12 pt-10 md:pb-16 md:pt-20">
        <h1 className="display-1 col-span-4 md:col-span-8">{floor.headline}</h1>
        <div className="col-span-4 md:col-span-4">
          <p className="lead">{floor.intro}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink href="/the-floor#booking">Ask for a date</ButtonLink>
            <ButtonLink href={site.phone.href} icon="phone" look="secondary">
              Call us
            </ButtonLink>
          </div>
        </div>
      </div>

      {hasImage(images.floorWide) ? (
        <div className="wrap">
          <SiteImage image={images.floorWide} />
        </div>
      ) : null}

      <section className="wrap grid-page gap-y-12 py-14 md:py-20">
        <div className="col-span-4 md:col-span-5">
          <h2 className="display-2">What you get</h2>
          <ul className="mt-5 border-b border-rule">
            <li className="border-t border-rule py-3">
              Main floor {main.size}
            </li>
            {floor.features.map((feature) => (
              <li key={feature} className="border-t border-rule py-3">
                {feature}
              </li>
            ))}
          </ul>
        </div>
        <div className="col-span-4 md:col-span-6 md:col-start-7">
          <h2 className="display-2">Rates</h2>
          <table className="mt-5 w-full border-b border-rule text-left">
            <thead>
              <tr>
                <th scope="col" className="small pb-2 font-normal text-graphite">
                  Use
                </th>
                <th
                  scope="col"
                  className="small pb-2 text-right font-normal text-graphite"
                >
                  For an {floor.shiftHours}-hour shift
                </th>
              </tr>
            </thead>
            <tbody>
              {[
                ...floor.rates.map(
                  ({ use, perShift }) => [use, perShift] as const,
                ),
                ["Each extra hour", floor.extraHour] as const,
              ].map(([label, amount]) => (
                <tr key={label} className="border-t border-rule">
                  <th scope="row" className="py-4 pr-4 font-semibold leading-snug">
                    {label}
                  </th>
                  <td className="display-2 whitespace-nowrap py-4 text-right tabular-nums">
                    {formatRupees(amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-4 text-graphite">
            Shorter bookings still pay for the full shift.
          </p>
        </div>
      </section>

      <section
        id="booking"
        aria-labelledby="booking-title"
        className="border-y border-rule bg-white py-14 md:py-20"
      >
        <div className="wrap">
          <h2 id="booking-title" className="display-2 mb-10">
            Estimate and booking request
          </h2>
          <BookingForm
            rates={floor.rates}
            extraHour={floor.extraHour}
            shiftHours={floor.shiftHours}
            estimateNote={floor.estimateNote}
            bookingNote={floor.bookingNote}
            phone={site.phone}
            whatsapp={site.whatsapp.href}
          />
        </div>
      </section>

      <section className="wrap grid-page items-center gap-y-8 py-14 md:py-20">
        <div className="col-span-4 md:col-span-8">
          <FloorModel
            flat={
              <FloorPlan
                title={`Plan of ${floor.name}. ${floor.planDescription}`}
                floorSize={main.size}
                sideRoomSize={side.size}
              />
            }
            walls={<FloorWalls />}
          />
        </div>
        <div className="col-span-4 md:col-span-4">
          <h2 className="display-2">The plan</h2>
          <p className="mt-4">{floor.planDescription}</p>
          <dl className="mt-6 border-b border-rule">
            {floor.rooms.map((room) => (
              <div
                key={room.name}
                className="flex justify-between gap-4 border-t border-rule py-2"
              >
                <dt>{room.name}</dt>
                <dd className={room.size ? "font-semibold" : "text-graphite"}>
                  {room.size ?? "Not to scale"}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {hasImage(images.floorMakeup) || hasImage(images.floorTerrace) ? (
        <div className="wrap grid gap-4 pb-14 sm:grid-cols-2 md:gap-6 md:pb-20">
          <SiteImage image={images.floorMakeup} sizes="(width >= 40rem) 50vw, 100vw" />
          <SiteImage image={images.floorTerrace} sizes="(width >= 40rem) 50vw, 100vw" />
        </div>
      ) : null}

      <section data-surface="ink" className="py-14 md:py-20">
        <div className="wrap grid-page items-end gap-y-8">
          <div className="col-span-4 md:col-span-7">
            <h2 className="display-2">Find {floor.name}</h2>
            <address className="lead mt-5 not-italic">
              {addressLine(floor.address)}
            </address>
          </div>
          <div className="col-span-4 flex flex-wrap items-center gap-x-8 gap-y-5 md:col-span-5">
            <ButtonLink href={site.phone.href} icon="phone">
              Call {site.phone.display}
            </ButtonLink>
            <TextLink href={mapSearchUrl(floor.address)}>
              Open in Google Maps
            </TextLink>
          </div>
        </div>
      </section>
    </>
  );
}
