import type { Metadata } from "next";
import { ExploreFeed } from "@/components/ExploreFeed";

export const metadata: Metadata = {
  title: "Search Nearby",
};

export default function SearchPage() {
  return <ExploreFeed mode="search" />;
}
