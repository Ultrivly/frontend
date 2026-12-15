import type { Metadata } from "next";
import { HelpHome } from "./help-home";

export const metadata: Metadata = { title: "Help center" };

export default function Page() {
  return <HelpHome />;
}
