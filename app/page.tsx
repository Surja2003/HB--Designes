import { redirect } from "next/navigation";

/** Phase 1 only. The landing page replaces this. */
export default function LandingPlaceholder() {
  redirect("/components");
}
