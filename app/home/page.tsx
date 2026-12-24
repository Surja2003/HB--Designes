import type { Metadata } from "next";
import { HomeSections } from "@/components/sections/home-sections";
import { home } from "@/content/pages";

export const metadata: Metadata = {
  title: home.title,
  description: home.description,
};

export default function HomePage() {
  return <HomeSections />;
}
