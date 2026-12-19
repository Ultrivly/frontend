import type { Metadata } from "next";
import Link from "next/link";
import { LegalDoc, Section } from "@/components/legal";
import { Table } from "@/components/ui";
import { LEGAL, SUBPROCESSORS } from "@/lib/legal";

export const metadata: Metadata = { title: "Subprocessors" };

export default function Page() {
  return (
    <LegalDoc
      title="Subprocessors"
      summary={
        <p>
          These are the third-party providers that {LEGAL.company} uses to run the hosted Ultrivly service and that may
          process Customer Data. Customer Data is stored and processed in {LEGAL.dataRegion}. Outgoing email is sent
          through our email provider in the United States. We give Customers{" "}
          {LEGAL.changeNoticeDays} days’ notice before adding or replacing one.
        </p>
      }
    >
      <Section id="list" title="1. Current subprocessors">
        <Table headers={["Provider", "Purpose", "Location"]}>
          {SUBPROCESSORS.map((s) => (
            <tr key={s.name}>
              <td className="align-top font-medium">{s.name}</td>
              <td className="align-top">{s.purpose}</td>
              <td className="align-top">{s.location}</td>
            </tr>
          ))}
        </Table>
      </Section>

      <Section id="not-subprocessors" title="2. Services Customers choose">
        <p>
          Customers can connect services of their own choosing. These include AI providers for{" "}
          <Link href="/legal/ai">AI assist</Link>, single sign-on and Google sign-in, webhook endpoints, plugins and
          Slack. These services work for the Customer, under the Customer’s own agreements with them. They are not our
          subprocessors and are not listed here. Data sent to them may be processed outside {LEGAL.dataRegion}.
        </p>
      </Section>

      <Section id="changes" title="3. Changes and objections">
        <p>
          Before a new subprocessor starts processing Customer Data, we update this page and email the account owners of
          every Customer organization at least {LEGAL.changeNoticeDays} days in advance. A Customer may object on reasonable
          data-protection grounds within that period by emailing{" "}
          <a href={`mailto:${LEGAL.privacyEmail}`}>{LEGAL.privacyEmail}</a>. We will try in good faith to address it. If we can’t, the
          Customer may end the affected service and receive a refund of prepaid fees for the unused period.
        </p>
        <p>
          In an emergency, such as replacing a provider that has failed or become insecure, we may make a change with
          shorter notice. We will then tell Customers as soon as possible, and the right to object still applies.
        </p>
      </Section>

      <Section id="contact" title="4. Contact">
        <p>
          Questions: <a href={`mailto:${LEGAL.privacyEmail}`}>{LEGAL.privacyEmail}</a>.
        </p>
      </Section>
    </LegalDoc>
  );
}
