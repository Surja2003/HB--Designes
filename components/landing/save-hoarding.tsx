"use client";

import { useState } from "react";
import { saveHoardingPicture, useStoryView } from "./story-store";

/**
 * Saves a picture of the street with the visitor's own drawing on the
 * hoarding. It is made in the browser and goes straight to their device.
 * Only offered while the 3D story is running, since the still page has no
 * street to take a picture of.
 */
export function SaveHoarding() {
  const { running } = useStoryView();
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  if (!running) return null;

  async function save() {
    setState("busy");
    try {
      const blob = await saveHoardingPicture();
      if (!blob) throw new Error("No picture");
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "my-hb-designs-hoarding.png";
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      setState("idle");
    } catch {
      setState("failed");
    }
  }

  return (
    <button
      type="button"
      onClick={save}
      disabled={state === "busy"}
      className="font-semibold underline decoration-pencil-yellow decoration-2 underline-offset-4 disabled:opacity-60"
    >
      {state === "busy" ? "Saving…" : state === "failed" ? "Could not save. Try again" : "Save my hoarding"}
    </button>
  );
}
