import type { Metadata } from "next";
import Link from "next/link";
import { LegalDoc, Section } from "@/components/legal";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Terms of Service" };

export default function Page() {
  return (
    <LegalDoc
      title="Terms of Service"
      summary={
        <p>
          These Terms are the agreement between you and {LEGAL.company} for using the hosted Ultrivly helpdesk service.
          They include the <Link href="/legal/acceptable-use">Acceptable Use Policy</Link> and
          the <Link href="/legal/ai">AI Use Policy</Link>. The <Link href="/legal/privacy">Privacy Policy</Link> explains
          how we handle personal data. Please read them. By creating an account or using the service, you agree to them.
        </p>
      }
    >
      <Section id="definitions" title="1. Definitions">
        <ul>
          <li><strong>“Service”</strong> means the hosted Ultrivly helpdesk: its web app, APIs, help centers, requester portal, chat widget and related features.</li>
          <li><strong>“Customer”</strong> means the organization that creates an Ultrivly organization account, and <strong>“you”</strong> means the Customer and anyone using the Service on its behalf.</li>
          <li><strong>“Users”</strong> are people the Customer lets into its organization, such as agents and admins. <strong>“Requesters”</strong> are people who contact a Customer through the Service.</li>
          <li><strong>“Customer Data”</strong> means everything submitted to the Service by or for a Customer, its Users and its Requesters: cases, messages, contacts, attachments, knowledge articles, settings and similar content.</li>
          <li><strong>“AI Features”</strong> means the optional AI assist features described in the <Link href="/legal/ai">AI Use Policy</Link>.</li>
        </ul>
      </Section>

      <Section id="scope" title="2. Who these Terms apply to">
        <p>
          These Terms cover the hosted Service that we operate. Ultrivly can also be run on a Customer’s own servers
          (“self-hosted”). On a self-hosted install, the organization running it controls the install and the data in it,
          and the terms it sets for its users apply in place of these Terms.
        </p>
        <p>
          If you accept these Terms on behalf of an organization, you confirm that you have authority to bind it. You must
          be at least {LEGAL.minimumAge} years old and able to form a binding contract.
        </p>
      </Section>

      <Section id="accounts" title="3. Accounts and security">
        <ul>
          <li>Give accurate information when you sign up, and keep it up to date.</li>
          <li>Keep your password, recovery codes, passkeys and API keys secret. You are responsible for what happens under your account and your organization’s API keys.</li>
          <li>Customers are responsible for who they invite, the roles and permissions they give them, and turning on protections such as two-step verification or single sign-on where appropriate.</li>
          <li>Tell us straight away at <a href={`mailto:${LEGAL.abuseEmail}`}>{LEGAL.abuseEmail}</a> if you think an account or key has been compromised.</li>
        </ul>
      </Section>

      <Section id="use" title="4. Using the Service">
        <p>
          While these Terms are in force, we give the Customer a non-exclusive, non-transferable right to use the Service
          for its internal business purposes, including supporting its own customers and employees. You must follow
          the <Link href="/legal/acceptable-use">Acceptable Use Policy</Link>. You may not resell the Service, copy it, or try
          to get its source code, except where the law or an open-source license that applies to part of it allows that.
        </p>
      </Section>

      <Section id="customer-data" title="5. Customer Data">
        <ul>
          <li><strong>Ownership.</strong> The Customer owns its Customer Data. We claim no ownership of it.</li>
          <li><strong>Our use.</strong> We use Customer Data only to provide, secure, support and fix the Service, as the Customer instructs through its use and settings, and as the law requires. We do not sell it, use it for advertising, or use it to train AI models.</li>
          <li><strong>Customer responsibilities.</strong> The Customer is responsible for its Customer Data: that it has the rights and lawful basis to collect it and put it in the Service, that it gives Requesters and Users the notices the law requires, and that its content follows these Terms.</li>
          <li><strong>Data protection.</strong> Where Customer Data includes personal data, we process it for the Customer as its processor (or service provider). Where data-protection law requires a data processing agreement, we will enter into one with the Customer on request.</li>
          <li><strong>Where data is stored.</strong> We store and process Customer Data in {LEGAL.dataRegion}. The providers we use to do so are listed on our <Link href="/legal/subprocessors">Subprocessors</Link> page.</li>
          <li><strong>Security incidents.</strong> If we become aware of a breach affecting Customer Data, we will notify the Customer without undue delay, with the information it needs to meet its own legal obligations.</li>
          <li><strong>Export and deletion.</strong> Customers can export their data and delete cases, workspaces or their whole organization at any time, as described in the Service and the <Link href="/legal/privacy#retention">Privacy Policy</Link>.</li>
        </ul>
      </Section>

      <Section id="ai" title="6. AI Features">
        <ul>
          <li><strong>Optional and off by default.</strong> AI Features are off until a Customer admin turns them on, and can be turned off at any time. The Service works fully without them.</li>
          <li><strong>Customer-chosen provider.</strong> When AI Features are on, the Customer chooses the AI provider and supplies its own API key. The Customer instructs us to send the case content described in the <Link href="/legal/ai#data">AI Use Policy</Link> to that provider whenever a User asks for a suggestion. The provider is a third-party service that the Customer chose (see section 7). It is not our subprocessor, and the Customer’s agreement with it governs how it handles that data.</li>
          <li><strong>Suggestions only.</strong> AI Features produce suggestions for a User to review. They don’t send messages or take actions by themselves. The Customer and its Users are responsible for reviewing output, for anything they send or rely on, and for telling recipients about AI involvement where the law requires it.</li>
          <li><strong>No guarantee of accuracy.</strong> AI output may be wrong, incomplete or inappropriate. It is provided “as is” under section 12, and we are not responsible for decisions or messages based on it.</li>
          <li><strong>Output.</strong> As between you and us, the Customer owns AI output generated for it, to the extent the law allows anyone to own it. Similar output may be generated for others.</li>
          <li><strong>No training.</strong> We do not use Customer Data, prompts or AI output to train or improve AI models.</li>
          <li><strong>Restrictions.</strong> AI Features must not be used for the purposes the <Link href="/legal/acceptable-use#ai">Acceptable Use Policy</Link> forbids. We may suspend AI Features for the whole Service or for one Customer to deal with security problems, abuse, provider failures or legal requirements.</li>
        </ul>
      </Section>

      <Section id="third-party" title="7. Third-party services">
        <p>
          The Customer can connect the Service to third-party services, such as identity providers, webhooks, plugins,
          Slack and AI providers. When it does, it instructs us to exchange the data those connections need. Third-party
          services are governed by their own terms. We are not responsible for them, for their availability, or for what
          they do with data the Customer chose to send them.
        </p>
      </Section>

      <Section id="fees" title="8. Fees">
        <p>
          If the Customer’s plan has fees, they are set out in its order or on the pricing shown when it subscribes, and are
          payable as described there. Fees don’t include taxes unless stated. We will give at least {LEGAL.changeNoticeDays}{" "}
          days’ notice of any price change, which applies from the next billing period. Charges from third-party services the
          Customer connects, including AI providers, are the Customer’s responsibility.
        </p>
      </Section>

      <Section id="availability" title="9. Availability, changes and support">
        <p>
          We work to keep the Service available and secure, but we don’t promise that it will be uninterrupted or
          error-free unless a separate written agreement says so. We may improve and change the Service. If a change
          removes a feature the Customer materially relies on, we will give reasonable notice where we can.
        </p>
      </Section>

      <Section id="ip" title="10. Our intellectual property and feedback">
        <p>
          We and our licensors own the Service, including its software, design and documentation. These Terms don’t give
          you any rights in it beyond the right to use it. If you send us feedback, we may use it without any obligation to you.
        </p>
      </Section>

      <Section id="suspension" title="11. Suspension and termination">
        <ul>
          <li>The Customer may stop using the Service and delete its organization at any time.</li>
          <li>We may suspend access, in whole or in part, if needed to prevent harm to the Service or others, if these Terms or the Acceptable Use Policy are seriously broken, if fees are significantly overdue, or if the law requires it. Where reasonable, we will give notice first and lift the suspension once the problem is fixed.</li>
          <li>Either party may end these Terms if the other seriously breaks them and doesn’t fix the breach within 30 days of notice.</li>
          <li>When the Terms end, the Customer may export its data for {LEGAL.exportDaysAfterTermination} days, unless the law prevents this. After that, we delete Customer Data as described in the <Link href="/legal/privacy#retention">Privacy Policy</Link>. Sections that by their nature should survive, such as 5, 10, 12, 13, 14 and 16, continue after the Terms end.</li>
        </ul>
      </Section>

      <Section id="disclaimers" title="12. Disclaimers">
        <p>
          Except as expressly stated in these Terms, and to the fullest extent the law allows, the Service, including AI
          Features and their output, is provided “as is” and “as available”. We disclaim all implied warranties, including
          merchantability, fitness for a particular purpose, title and non-infringement. We do not warrant that AI output
          will be accurate, complete, appropriate or lawful for any use. Some places don’t allow these exclusions, so some
          may not apply to you.
        </p>
      </Section>

      <Section id="liability" title="13. Limitation of liability">
        <p>
          To the fullest extent the law allows, neither party is liable for indirect, incidental, special, consequential
          or punitive damages, or for lost profits, revenue or data, even if told they might happen. Each party’s total
          liability arising from these Terms is limited to the amounts the Customer paid us for the Service in the 12 months
          before the event that caused the claim (or, for free use, 100 US dollars). These limits don’t apply to the
          Customer’s payment obligations, to a party’s indemnity obligations, or to liability the law doesn’t allow to be limited,
          such as liability for fraud, gross negligence or wilful misconduct.
        </p>
      </Section>

      <Section id="indemnity" title="14. Indemnity">
        <p>
          The Customer will defend us against third-party claims arising from its Customer Data, its use of the Service
          in breach of these Terms or the law, or messages it sends (including messages written with AI Features). It will
          pay any resulting damages and reasonable costs. We will defend the Customer against third-party claims that the
          Service, as we provide it, infringes their intellectual property, and pay any resulting damages and reasonable costs.
          This does not cover infringement caused by Customer Data, AI output, third-party services, or changes not made by us.
          The party asking for protection must promptly tell the other about the claim, let it control the defense, and
          cooperate reasonably.
        </p>
      </Section>

      <Section id="changes" title="15. Changes to these Terms">
        <p>
          We may update these Terms. For material changes, we will notify Customers at least {LEGAL.changeNoticeDays} days
          before the changes take effect, by email or in the Service. If you keep using the Service after that, you accept
          the new Terms. If you don’t agree, you may stop using the Service and delete your organization before they take effect.
        </p>
      </Section>

      <Section id="general" title="16. General">
        <ul>
          <li><strong>Governing law.</strong> These Terms are governed by the laws of {LEGAL.governingLaw}, without regard to its conflict-of-laws rules. The {LEGAL.venue} have exclusive jurisdiction, except that either party may seek urgent relief in any court that has jurisdiction. This does not take away rights a consumer has under the mandatory laws of their home country.</li>
          <li><strong>Entire agreement.</strong> These Terms, the policies they mention and any order or data processing agreement signed by both parties are the whole agreement. If a signed agreement conflicts with these Terms, the signed agreement applies.</li>
          <li><strong>Assignment.</strong> Neither party may transfer these Terms without the other’s consent, except to a successor in a merger, acquisition or sale of substantially all of its relevant business.</li>
          <li><strong>Force majeure.</strong> Neither party is liable for delays caused by events beyond its reasonable control, including outages of third-party providers.</li>
          <li><strong>Other terms.</strong> If a provision can’t be enforced, the rest still applies. Not enforcing a right doesn’t waive it. The parties are independent contractors.</li>
          <li><strong>Notices.</strong> We send notices to the email address on the Customer’s account. Send notices to us at <a href={`mailto:${LEGAL.legalEmail}`}>{LEGAL.legalEmail}</a>.</li>
        </ul>
      </Section>
    </LegalDoc>
  );
}
