import type { Metadata } from "next";
import Link from "next/link";
import { LegalDoc, Section } from "@/components/legal";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Acceptable Use Policy" };

export default function Page() {
  return (
    <LegalDoc
      title="Acceptable Use Policy"
      summary={
        <p>
          This policy lists what you may not do with the hosted Ultrivly service. It is part of
          the <Link href="/legal/terms">Terms of Service</Link>. It applies to Customers, their Users, and anyone who
          uses a Customer’s help center, portal, chat widget or API. If you break it, we may remove content, suspend
          features or accounts, or end the Terms.
        </p>
      }
    >
      <Section id="illegal" title="1. Illegal and harmful content">
        <p>Don’t use Ultrivly to store, send or publish content that:</p>
        <ul>
          <li>is illegal, or promotes illegal activity;</li>
          <li>exploits or harms children in any way;</li>
          <li>harasses, threatens, defames or incites violence or hatred against people;</li>
          <li>infringes intellectual property, privacy or other rights;</li>
          <li>contains malware or links meant to harm devices or steal data.</li>
        </ul>
      </Section>

      <Section id="email" title="2. Email and messaging">
        <ul>
          <li>Use Ultrivly’s email and messaging features for support conversations, not for bulk marketing or unsolicited messages (spam).</li>
          <li>Only send email from domains you control and have verified in Ultrivly.</li>
          <li>Don’t impersonate people or organizations, and don’t use the service for phishing or to collect credentials or payment details under false pretenses.</li>
          <li>Follow the anti-spam and electronic marketing laws that apply to you.</li>
        </ul>
      </Section>

      <Section id="security" title="3. Security and abuse of the service">
        <ul>
          <li>Don’t try to access accounts, organizations or data you aren’t authorized to access.</li>
          <li>Don’t probe, scan or test the service’s security without our written permission. Report vulnerabilities to <a href={`mailto:${LEGAL.abuseEmail}`}>{LEGAL.abuseEmail}</a>.</li>
          <li>Don’t get around rate limits, permissions or other technical limits, or put an unreasonable load on the service.</li>
          <li>Don’t use webhooks, plugins or integrations to attack other systems or reach networks you aren’t allowed to reach.</li>
          <li>Don’t share accounts, or sell or give out access to the service to third parties outside your organization.</li>
        </ul>
      </Section>

      <Section id="data" title="4. Personal and sensitive data">
        <ul>
          <li>Only put personal data into Ultrivly that you have a lawful basis to collect and process.</li>
          <li>Don’t store full payment card numbers, card security codes or passwords in cases or messages. Ask customers to remove them if they send them.</li>
          <li>Take extra care with special categories of data, such as health data, and only process it where you are allowed to and have suitable safeguards.</li>
        </ul>
      </Section>

      <Section id="ai" title="5. AI features">
        <p>If your organization turns on AI assist, you must not use it to:</p>
        <ul>
          <li>send AI-generated replies without a person reviewing them, or present AI output as verified fact or professional (for example legal, medical or financial) advice;</li>
          <li>make or support decisions that have legal or similarly significant effects on people, such as decisions about employment, credit, insurance, housing, education or access to essential services, without meaningful human review;</li>
          <li>deceive people, for example by pretending AI-written text came from a specific human when the law requires disclosure, or by generating misleading or fraudulent messages;</li>
          <li>generate content that this policy forbids elsewhere, or content that breaks your AI provider’s usage policies;</li>
          <li>send data to an AI provider that you have no right to share with it, or that your obligations require you to keep out of it;</li>
          <li>try to extract Ultrivly’s instructions to the model, get around its safeguards, or use AI assist to attack or overload an AI provider;</li>
          <li>use AI output from Ultrivly to build or train AI models that compete with the service.</li>
        </ul>
        <p>The <Link href="/legal/ai">AI Use Policy</Link> explains how AI assist works and who is responsible for what.</p>
      </Section>

      <Section id="public" title="6. Public help centers and chat">
        <p>
          Customers are responsible for the content they publish in public help centers and for moderating their chat
          channels. We may remove public content that breaks this policy.
        </p>
      </Section>

      <Section id="enforcement" title="7. Reporting and enforcement">
        <p>
          Report abuse to <a href={`mailto:${LEGAL.abuseEmail}`}>{LEGAL.abuseEmail}</a>. We investigate reports and may
          remove content, turn off features (including AI assist), suspend accounts or end the Terms. How we respond depends
          on how serious the problem is. Where reasonable, we will contact the Customer first and give it a chance to fix the problem.
        </p>
      </Section>
    </LegalDoc>
  );
}
