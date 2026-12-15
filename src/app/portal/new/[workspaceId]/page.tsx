import type { Metadata } from "next";
import { PortalSubmit } from "./portal-submit";

export const metadata: Metadata = { title: "Contact support" };

export default function Page() {
  return <PortalSubmit />;
}
