import type { Metadata } from "next";
import Link from "next/link";
import { LegalDoc, Section } from "@/components/legal";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function Page() {
  return (
    <LegalDoc
      title="Privacy Policy"
      summary={
        <>
          <p>
            This policy explains how {LEGAL.company} (“we”) handles personal data in the hosted Ultrivly service. Our role
            depends on the data:
          </p>
          <ul className="mt-2 list-disc pl-5">
            <li>For <strong>account data</strong> (who you are, how you sign in), we decide how it is used.</li>
            <li>For <strong>Customer Data</strong> (cases, messages, contacts and other helpdesk content), the organization that uses Ultrivly decides. We handle it only on its behalf.</li>
            <li>Data on the hosted service is stored and processed in {LEGAL.dataRegion}. Outgoing email is sent through a provider in the United States.</li>
          </ul>
          <p className="mt-2">We don’t sell personal data, we don’t use it for advertising, and we don’t use it to train AI models.</p>
        </>
      }
    >
      <Section id="roles" title="1. Who is responsible for your data">
        <ul>
          <li>
            <strong>We are the controller</strong> for data about people who sign up for or sign in to Ultrivly: their
            account, security settings and sessions. We are also the controller for data about our business contacts.
          </li>
          <li>
            <strong>Our Customers are the controllers</strong> of Customer Data. This includes data about Requesters, the
            people who contact a Customer by email, chat, portal or API. We process it as the Customer’s processor (or
            “service provider”), only on its instructions. If you contacted an organization through Ultrivly, its privacy
            notice applies to your request. Please send privacy requests to that organization. If you send them to us, we
            will pass them on where we can.
          </li>
          <li>
            <strong>Self-hosted installs.</strong> If an organization runs Ultrivly on its own servers, we don’t receive or
            process the data in that install. Its operator is responsible for it.
          </li>
        </ul>
      </Section>

      <Section id="collect" title="2. What we collect">
        <h3>Account data</h3>
        <ul>
          <li>Name, email address and profile details you provide.</li>
          <li>Sign-in data: a one-way hash of your password (never the password itself), two-step verification settings, recovery code hashes, passkey public keys, and the identity your Google or single sign-on provider shares with us when you use it.</li>
          <li>Your organization memberships, roles and invitations.</li>
        </ul>
        <h3>Security and technical data</h3>
        <ul>
          <li>Session records, including the IP address and browser user agent used to sign in, so you can see and end your sessions.</li>
          <li>Audit log entries for security-relevant actions, including the actor, the action, the time, the IP address and the user agent.</li>
          <li>Service logs and aggregate metrics used to keep the service running. Logs avoid message content.</li>
        </ul>
        <h3 id="customer-data">Customer Data (processed for our Customers)</h3>
        <ul>
          <li>Cases, messages, internal notes, attachments, contacts and their identities (such as email addresses), knowledge base articles, custom fields and settings.</li>
          <li>Chat conversations started through a Customer’s chat widget, and email sent to a Customer’s support address.</li>
        </ul>
        <p>We don’t use third-party analytics, advertising trackers or tracking pixels in the app.</p>
      </Section>

      <Section id="use" title="3. How we use it, and our legal bases">
        <ul>
          <li><strong>To provide the service</strong>: create and secure your account, sign you in, deliver emails and run the features you use (to perform our contract with you or your organization).</li>
          <li><strong>To keep it secure</strong>: detect and prevent abuse, rate-limit requests, keep audit trails and investigate incidents (our legitimate interest in a secure service, and our Customers’ interests).</li>
          <li><strong>To communicate</strong> about your account, security events, and changes to the service or these policies (contract and legitimate interests).</li>
          <li><strong>To meet legal obligations</strong>, such as responding to lawful requests and keeping required records.</li>
        </ul>
        <p>
          We process Customer Data only to provide the service to the Customer, following its instructions and settings,
          and never for our own purposes such as profiling, advertising or AI training.
        </p>
      </Section>

      <Section id="ai" title="4. AI features">
        <p>
          Ultrivly has optional AI assist features (case summaries and reply drafts). They are <strong>off by default</strong>{" "}
          and run only if a Customer’s admin turns them on. When they are on:
        </p>
        <ul>
          <li>An agent must ask for each suggestion. When they do, the case subject, description and the messages that agent can see are sent to the AI provider the Customer chose, using the Customer’s own API key. Internal notes are included only if the Customer turned that on. Attachments and requesters’ email addresses are not sent.</li>
          <li>That provider acts for the Customer under the Customer’s agreement with it, not as our subprocessor. Its retention and training policies apply to what it receives.</li>
          <li>We don’t store the prompts or the suggestions. We record in the Customer’s audit log that a suggestion was generated (by whom, for which case, with which provider and model), but not its content.</li>
          <li>We don’t use any of this data to train or improve AI models.</li>
          <li>No decisions with legal or similarly significant effects are made about anyone by automated means. A person reviews every suggestion before anything is sent.</li>
        </ul>
        <p>The <Link href="/legal/ai">AI Use Policy</Link> has the full details.</p>
      </Section>

      <Section id="sharing" title="5. Who we share it with">
        <ul>
          <li><strong>Infrastructure providers</strong> we use to run the service: hosting, database, file storage and email delivery. They process data only on our instructions, under written agreements. They are listed on our <Link href="/legal/subprocessors">Subprocessors</Link> page, and we give Customers {LEGAL.changeNoticeDays} days’ notice before adding or replacing one.</li>
          <li><strong>Services a Customer connects</strong>, such as its single sign-on provider, webhook endpoints, plugins, Slack or an AI provider. Data goes to them because the Customer told us to send it.</li>
          <li><strong>Within an organization.</strong> Admins and members of an organization can see data in it according to their roles. Admins can see the audit log and export the organization’s data.</li>
          <li><strong>When the law requires it</strong>, or to protect the rights, safety and security of people or the service. Where allowed, we tell the affected Customer first.</li>
          <li><strong>In a business transfer</strong>, such as a merger or acquisition, under this policy’s protections.</li>
        </ul>
        <p>We do not sell or rent personal data, and we do not share it for cross-context behavioral advertising.</p>
      </Section>

      <Section id="retention" title="6. How long we keep it">
        <ul>
          <li>Account data: while your account exists. Deleting your account removes it, but messages you wrote in an organization stay there, attributed to you, as part of that organization’s records.</li>
          <li>Customer Data: until the Customer deletes it. Deleted organizations, workspaces, cases and attachments can be restored for 7 days and are then permanently deleted, including their files.</li>
          <li>Sessions: up to 30 days, plus 7 days after they end. Data exports: 7 days. Webhook delivery logs: 30 days. Workflow run history: 90 days.</li>
          <li>Audit log: for the life of the organization.</li>
          <li>Backups: deleted data can remain in backups until they expire. Backups are protected and are used only for recovery.</li>
        </ul>
      </Section>

      <Section id="security" title="7. Security">
        <p>
          We use measures that include encryption in transit (TLS), encryption of stored secrets such as SSO, webhook and
          AI credentials (AES-256-GCM), password hashing (Argon2id), hashed session and API tokens, two-step verification
          and passkeys, role-based access control, strict separation between organizations, rate limiting and audit logs.
          No system is perfectly secure. If a breach affects Customer Data, we will notify the affected Customers without
          undue delay, so they can meet their own legal deadlines. If a breach affects account data we control, we will
          notify you and the relevant authorities as the law requires.
        </p>
      </Section>

      <Section id="rights" title="8. Your rights">
        <p>
          Depending on where you live, you may have the right to access, correct, delete or export your personal data, to
          object to or restrict some processing, and to withdraw consent. You also have the right to complain to your data
          protection authority. You can update most account data in your account settings. For anything else, email{" "}
          <a href={`mailto:${LEGAL.privacyEmail}`}>{LEGAL.privacyEmail}</a>. We will answer within the time the law
          requires, and won’t treat you differently for using your rights.
        </p>
        <p>
          For data that a Customer controls (for example, a support request you sent to a company), contact that Customer.
          Its admins can export or delete a contact’s data with Ultrivly’s tools, and we will help them respond.
        </p>
      </Section>

      <Section id="transfers" title="9. International transfers">
        <p>
          The hosted service stores and processes Customer Data and account data in {LEGAL.dataRegion}. The United
          Kingdom is outside the European Union, but the European Commission has recognized it as giving adequate
          protection, so personal data from the European Economic Area can be stored there without further safeguards.
        </p>
        <p>
          Outgoing email, such as replies to requesters and account notifications, is sent through our email provider in
          the United States (see <Link href="/legal/subprocessors">Subprocessors</Link>). The email’s recipients,
          content and sender pass through that provider. We protect this transfer with Standard Contractual Clauses and
          the UK International Data Transfer Addendum in our agreement with the provider. If we ever need to transfer
          personal data anywhere else outside the United Kingdom and the European Economic Area, we will first tell
          Customers under the subprocessor notice above and use a safeguard the law recognizes, such as an adequacy
          decision or Standard Contractual Clauses.
        </p>
        <p>
          Services that a Customer or user chooses to connect can be located elsewhere. Examples are an AI provider, a
          webhook endpoint, Slack, or Google sign-in. Data sent to them may leave the United Kingdom and the European Union under the Customer’s
          or user’s own arrangements with that service.
        </p>
      </Section>

      <Section id="children" title="10. Children">
        <p>
          Ultrivly is a business tool. You must be at least {LEGAL.minimumAge} to create an account, and we don’t knowingly
          create accounts for anyone younger. If you think someone under {LEGAL.minimumAge} has an account, contact us and we
          will delete it. Organizations decide who can send them support requests, and are responsible for how they handle
          requests from minors.
        </p>
      </Section>

      <Section id="cookies" title="11. Cookies and browser storage">
        <p>
          We use only the cookies and browser storage needed to sign you in and keep the service working. The{" "}
          <Link href="/legal/cookies">Cookie & Storage Notice</Link> lists them.
        </p>
      </Section>

      <Section id="changes" title="12. Changes to this policy">
        <p>
          We will post changes here and update the effective date. For material changes, we will tell account holders by
          email or in the app at least {LEGAL.changeNoticeDays} days before the changes take effect.
        </p>
      </Section>

      <Section id="contact" title="13. Contact">
        <p>
          {LEGAL.company}. Privacy questions and requests:{" "}
          <a href={`mailto:${LEGAL.privacyEmail}`}>{LEGAL.privacyEmail}</a>.
        </p>
      </Section>
    </LegalDoc>
  );
}
