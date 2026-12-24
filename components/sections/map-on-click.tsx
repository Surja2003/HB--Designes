"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

/** Google's map, and its cookies, only arrive if the visitor asks for them. */
export function MapOnClick({ src, title }: { src: string; title: string }) {
  const [shown, setShown] = useState(false);

  return shown ? (
    <iframe
      src={src}
      title={title}
      referrerPolicy="no-referrer-when-downgrade"
      className="aspect-4/3 w-full rounded-cut border border-rule"
    />
  ) : (
    <div className="grid aspect-4/3 place-content-center justify-items-center gap-3 rounded-cut border border-dashed border-graphite p-5 text-center">
      <Button look="secondary" onClick={() => setShown(true)}>
        Show the map here
      </Button>
      <p className="small text-graphite">This loads a map from Google.</p>
    </div>
  );
}
