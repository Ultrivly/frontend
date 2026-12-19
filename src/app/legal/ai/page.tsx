import type { Metadata } from "next";
import Link from "next/link";
import { LegalDoc, Section } from "@/components/legal";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "AI Use Policy" };

export default function Page() {
  return (
    <LegalDoc
      title="AI Use Policy"
      summary={
        <>
          <p className="font-medium">In short</p>
          <ul className="mt-2 list-disc pl-5">
            <li>AI assist is optional and <strong>off by default</strong>. It only runs if your organization’s admin turns it on.</li>
            <li>Your organization chooses the AI provider and supplies its own API key. Case content goes only to that provider.</li>
            <li>AI only writes suggestions (case summaries and reply drafts) for an agent to review. It never sends messages or changes cases by itself.</li>
            <li>We don’t use your data to train AI models, and we don’t keep the prompts or the suggestions.</li>
          </ul>
        </>
      }
    >
      <Section id="scope" title="1. What this policy covers">
        <p>
          This policy explains how the AI features of the hosted Ultrivly service (“AI assist”) work, what data they use and
          who is responsible for what. It is part of the <Link href="/legal/terms">Terms of Service</Link> and adds to
          the <Link href="/legal/privacy">Privacy Policy</Link>. Where this policy and those documents differ on AI, this
          policy applies.
        </p>
        <p>
          In this policy, “we” means {LEGAL.company}, the operator of the hosted service. “Customer” means the organization
          that holds an Ultrivly account, and “agents” are its members who answer support cases. “Requesters” are the
          customers, employees or other people who contact a Customer through Ultrivly.
        </p>
      </Section>

      <Section id="features" title="2. What AI assist does">
        <p>AI assist currently offers two features. An agent must click a button on a case to use either one:</p>
        <ul>
          <li><strong>Case summary.</strong> A short summary of a case’s conversation, shown to the agent who asked for it.</li>
          <li><strong>Reply draft.</strong> A suggested reply, placed in the agent’s reply box for them to read, edit, send or throw away.</li>
        </ul>
        <p>AI assist does <strong>not</strong>:</p>
        <ul>
          <li>send any message to a requester, or post anything, without an agent choosing to send it;</li>
          <li>change, assign, close or delete cases, run workflows, or act through integrations;</li>
          <li>run in the background or on cases nobody asked about;</li>
          <li>make decisions about people, such as decisions about eligibility, employment, credit or access to services.</li>
        </ul>
        <p>
          We will not add AI features that act on their own, or that use more data than described here, without updating
          this policy first. Any new AI feature will be off until a Customer’s admin turns it on.
        </p>
      </Section>

      <Section id="control" title="3. Who controls AI assist">
        <ul>
          <li><strong>Off by default.</strong> A new organization has AI assist turned off. It stays off until an admin with permission to manage the organization turns it on.</li>
          <li><strong>Feature by feature.</strong> Admins choose which features (summaries, reply drafts, or both) agents can use, and can turn AI assist off again at any time. Turning it off takes effect straight away.</li>
          <li><strong>Internal notes.</strong> Internal notes are excluded from AI requests unless an admin turns on “Include internal notes”.</li>
          <li><strong>Service-wide switch.</strong> We may switch AI assist off for the whole service, for example during an incident, a provider problem or a legal requirement. Ultrivly keeps working without it.</li>
          <li><strong>Self-hosted installs.</strong> On a self-hosted install, the organization that runs it decides whether AI assist is available at all.</li>
        </ul>
      </Section>

      <Section id="providers" title="4. AI providers and API keys">
        <p>
          Ultrivly doesn’t provide an AI model of its own, and we don’t choose one for you. When an admin turns on AI
          assist, they pick the provider:
        </p>
        <ul>
          <li><strong>OpenAI</strong>, using an API key that belongs to the Customer; or</li>
          <li><strong>An OpenAI-compatible service</strong> of the Customer’s choice, such as another vendor or a model the Customer hosts itself.</li>
        </ul>
        <p>
          The provider is chosen by the Customer and works for the Customer under the Customer’s own agreement with it. It
          is not our subprocessor. Ultrivly stores data in {LEGAL.dataRegion}, but the provider may process requests
          elsewhere. For example, OpenAI may process data in the United States unless the Customer’s agreement with it
          says otherwise. Customers who need data to stay in the UK or the EU should pick a provider or self-hosted model that keeps
          it there. The provider’s terms, data-retention rules and training policies apply to the data it
          receives. Customers should check those before turning AI assist on, and should have a data processing agreement
          with the provider where the law requires one.
        </p>
        <p>
          API keys are encrypted at rest (AES-256-GCM) and are never shown again after they are saved, not even to admins.
          They are used only to make the AI requests described in this policy. For OpenAI, Ultrivly asks the provider not
          to store the request (<code>store: false</code>). The provider may still keep data under its own policies, for
          example for abuse monitoring.
        </p>
      </Section>

      <Section id="data" title="5. What data is sent to the provider">
        <p>When an agent asks for a summary or a reply draft, Ultrivly sends the provider one request containing:</p>
        <ul>
          <li>the case subject and description;</li>
          <li>the case messages the agent can see, oldest first, with each author’s display name, whether they are a requester or an agent, the message’s visibility and its time;</li>
          <li>internal notes, only if the Customer has turned that on;</li>
          <li>fixed instructions from Ultrivly that describe the task.</li>
        </ul>
        <p>
          Attachments and requesters’ email addresses are <strong>not</strong> sent. Neither is anything from other cases.
          If a conversation is very long, the oldest messages are left out. Messages can contain whatever requesters and
          agents typed, including personal data, so Customers should treat everything in a case as potentially being sent.
        </p>
      </Section>

      <Section id="storage" title="6. What we keep">
        <ul>
          <li><strong>Prompts and suggestions:</strong> we don’t store them. A suggestion goes back to the agent’s browser only. It becomes part of the case only if the agent sends it or saves it as a message, like any other text they write.</li>
          <li><strong>Audit log:</strong> each request adds an entry to the Customer’s audit log. It records who asked, which case, the feature, the provider, the model and how many messages were included. It does not record the case text or the suggestion.</li>
          <li><strong>Operational data:</strong> we count AI requests by feature and outcome to run the service. These counts contain no case content and no organization or personal identifiers. When a provider request fails, we log the failure without the case content.</li>
        </ul>
      </Section>

      <Section id="training" title="7. No training on your data">
        <p>
          We do not use Customer data, case content, prompts or AI suggestions to train, fine-tune or improve any AI model,
          and we don’t share them with anyone to do so. We don’t send Customer data to any AI provider other than the one the
          Customer chose. What the chosen provider does with the data is governed by the Customer’s agreement with that
          provider.
        </p>
      </Section>

      <Section id="safeguards" title="8. Safeguards">
        <ul>
          <li><strong>Same permissions as the agent.</strong> AI requests go through the same access checks as everything else. An agent can only ask about cases they can open, and only the messages they can see are sent.</li>
          <li><strong>Prompt injection.</strong> Ultrivly tells the model to treat case text as data, not instructions, and to ignore attempts to change its behavior. No model can be fully protected against this, so agents must still review what it writes.</li>
          <li><strong>Human review.</strong> Every suggestion is shown only to the agent who asked. Nothing reaches a requester unless an agent sends it.</li>
          <li><strong>Network limits.</strong> On the hosted service, AI requests can’t be pointed at private or internal network addresses.</li>
          <li><strong>Rate limits.</strong> Each organization can make a limited number of AI requests per hour (currently 300).</li>
          <li><strong>No dependence on AI.</strong> If the provider is slow, down or returns nothing usable, agents see an error and carry on working without it.</li>
        </ul>
      </Section>

      <Section id="limitations" title="9. Limitations of AI output">
        <p>
          AI output can be wrong, incomplete, out of date, biased or inappropriate, even when it sounds confident. A
          summary can miss important details. A draft can state facts or make promises that aren’t true. Suggestions are
          provided “as is”, as described in the <Link href="/legal/terms#disclaimers">disclaimers in our Terms</Link>. We
          don’t guarantee that a suggestion is accurate or fit for any purpose, and the AI provider’s model is not ours.
        </p>
        <p>
          Agents are responsible for any message they send, whether or not AI helped write it. Read every draft before
          sending it, and don’t rely on a summary in place of the conversation for anything important.
        </p>
      </Section>

      <Section id="customer-responsibilities" title="10. Customer responsibilities">
        <p>A Customer that turns on AI assist is responsible for:</p>
        <ul>
          <li>having a lawful basis to send case content, including personal data, to its chosen provider, and having a data processing agreement with that provider where the law requires one;</li>
          <li>telling its requesters and agents, in its own privacy notices, that their messages may be processed by an AI provider, and naming that provider where the law requires it;</li>
          <li>deciding whether to include internal notes, and keeping sensitive data (such as health, financial or government ID data) out of AI requests where its obligations require that;</li>
          <li>making sure agents review AI suggestions before sending them, and disclosing AI involvement to recipients where the law or its own policies require it;</li>
          <li>following its provider’s terms and usage policies, and paying that provider’s charges;</li>
          <li>not using AI assist for the purposes forbidden in our <Link href="/legal/acceptable-use#ai">Acceptable Use Policy</Link>.</li>
        </ul>
      </Section>

      <Section id="requesters" title="11. If you contacted an organization through Ultrivly">
        <p>
          If you sent a request to an organization that uses Ultrivly, that organization decides whether AI assist is
          used on its cases and which provider it uses. Your messages may be included when one of its agents asks for a
          summary or a draft reply. A person at that organization reviews any reply before it is sent to you. To ask
          about this, or to object to it, contact the organization directly. We will pass on requests sent to us where we can.
        </p>
      </Section>

      <Section id="changes" title="12. Changes to this policy">
        <p>
          We will update this policy before we change what data AI assist uses, add AI features, or change how it works.
          For material changes, we will tell Customers at least {LEGAL.changeNoticeDays} days in advance. New AI features
          will always start turned off.
        </p>
      </Section>

      <Section id="contact" title="13. Contact">
        <p>
          Questions about AI in Ultrivly: <a href={`mailto:${LEGAL.privacyEmail}`}>{LEGAL.privacyEmail}</a>. To report
          harmful AI output or misuse: <a href={`mailto:${LEGAL.abuseEmail}`}>{LEGAL.abuseEmail}</a>.
        </p>
      </Section>
    </LegalDoc>
  );
}
