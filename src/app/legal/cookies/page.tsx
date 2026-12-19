import type { Metadata } from "next";
import Link from "next/link";
import { LegalDoc, Section } from "@/components/legal";
import { Table } from "@/components/ui";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Cookie & Storage Notice" };

const COOKIES: [string, string, string][] = [
  ["ultrivly_session (__Host-ultrivly_session on HTTPS)", "Keeps you signed in. HTTP-only and not readable by scripts.", "Until you sign out, or up to 30 days"],
  ["ultrivly_mfa (__Host-ultrivly_mfa)", "Remembers that you’re partway through two-step sign-in.", "Minutes"],
  ["ultrivly_oidc (__Host-ultrivly_oidc)", "Protects sign-in with Google or OpenID Connect from forgery.", "Minutes"],
  ["ultrivly_saml (__Host-ultrivly_saml)", "Protects SAML single sign-on from forgery.", "Minutes"],
];

const STORAGE: [string, string, string][] = [
  ["Last organization (local storage)", "Opens the organization you last worked in.", "Until you clear it"],
  ["Invitation link (session storage)", "Keeps an invitation while you sign in to accept it.", "Until the tab closes or the invitation is accepted"],
  ["Chat conversation (local storage, on sites with an Ultrivly chat widget)", "Lets you continue a chat conversation after reloading the page.", "29 days, or until the conversation ends"],
];

export default function Page() {
  return (
    <LegalDoc
      title="Cookie & Storage Notice"
      summary={
        <p>
          Ultrivly uses only cookies and browser storage that are strictly necessary to sign you in, keep you secure and
          make features work. We don’t use advertising, analytics or cross-site tracking cookies, so there is nothing to
          opt in to or out of.
        </p>
      }
    >
      <Section id="cookies" title="1. Cookies">
        <Table headers={["Name", "Purpose", "Lasts"]}>
          {COOKIES.map(([name, purpose, lasts]) => (
            <tr key={name}>
              <td className="px-3 py-2 align-top font-mono text-xs">{name}</td>
              <td className="px-3 py-2 align-top">{purpose}</td>
              <td className="px-3 py-2 align-top">{lasts}</td>
            </tr>
          ))}
        </Table>
        <p>All of these are first-party cookies, set only by the Ultrivly site you are using.</p>
      </Section>

      <Section id="storage" title="2. Browser storage">
        <Table headers={["Item", "Purpose", "Lasts"]}>
          {STORAGE.map(([name, purpose, lasts]) => (
            <tr key={name}>
              <td className="px-3 py-2 align-top">{name}</td>
              <td className="px-3 py-2 align-top">{purpose}</td>
              <td className="px-3 py-2 align-top">{lasts}</td>
            </tr>
          ))}
        </Table>
      </Section>

      <Section id="control" title="3. Your choices">
        <p>
          You can block or delete cookies and storage in your browser settings. If you block the cookies above, you won’t
          be able to sign in. AI assist sets no cookies and no storage of its own.
        </p>
        <p>
          More about how we handle personal data: <Link href="/legal/privacy">Privacy Policy</Link>. Questions:{" "}
          <a href={`mailto:${LEGAL.privacyEmail}`}>{LEGAL.privacyEmail}</a>.
        </p>
      </Section>
    </LegalDoc>
  );
}
