import type { Metadata } from "next";
import { PortalList } from "./portal-list";

export const metadata: Metadata = { title: "Your requests" };

export default function Page() {
  return <PortalList />;
}
