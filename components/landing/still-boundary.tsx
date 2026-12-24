"use client";

import { Component, type ReactNode } from "react";

/** If anything in the 3D fails, the still landing page takes its place. */
export class StillBoundary extends Component<
  { onFail: () => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error("HB Designs: the 3D story stopped, so the still page is shown.", error);
    this.props.onFail();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
