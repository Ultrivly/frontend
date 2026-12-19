/**
 * Facts the legal pages depend on. Fill these in (and have counsel review
 * every page under /legal) before the pages go live. Values in [brackets]
 * are placeholders and are shown as-is until replaced.
 */
export const LEGAL = {
  /** Registered name of the company that operates the hosted Ultrivly service. */
  company: "Purrquinox",
  /** General legal contact. */
  legalEmail: "legal@purrquinox.com",
  /** Privacy and data-protection requests. */
  privacyEmail: "privacy@purrquinox.com",
  /** Abuse and security reports. */
  abuseEmail: "abuse@purrquinox.com",
  /** Law that governs the Terms, for example "the State of Delaware, USA". */
  governingLaw: "the Commonwealth of Kentucky, USA",
  /** Courts with jurisdiction over disputes. */
  venue: "state and federal courts located in Kentucky",
  /** Date the current versions take effect, for example "January 1, 2027". */
  effectiveDate: "January 1, 2027",
  /** Notice given before material changes take effect. */
  changeNoticeDays: 30,
  /** Minimum age to hold an account. */
  minimumAge: 18,
  /** Where the hosted service stores and processes Customer Data. */
  dataRegion: "the United Kingdom",
  /** Days a Customer has to export its data after the Terms end. */
  exportDaysAfterTermination: 30,
};

/**
 * Subprocessors of the hosted service. Replace the placeholders with the real
 * providers before launch, and give Customers notice before adding one.
 */
export const SUBPROCESSORS: { name: string; purpose: string; location: string }[] = [
  { name: "Nodebyte LTD", purpose: "Website, application servers, database and file storage (attachments and data exports)", location: "United Kingdom" },
  { name: "Zoho Mail", purpose: "Delivery of outgoing email", location: "United States" },
];

export const LEGAL_PAGES = [
  { href: "/legal/terms", title: "Terms of Service", summary: "The agreement for using the hosted Ultrivly service." },
  { href: "/legal/privacy", title: "Privacy Policy", summary: "What personal data we handle, why, and your rights." },
  { href: "/legal/ai", title: "AI Use Policy", summary: "How Ultrivly’s optional AI assist works and what data it uses." },
  { href: "/legal/acceptable-use", title: "Acceptable Use Policy", summary: "What you may not do with Ultrivly, including with AI features." },
  { href: "/legal/subprocessors", title: "Subprocessors", summary: "The providers that help us run the hosted service, and where." },
  { href: "/legal/cookies", title: "Cookie & Storage Notice", summary: "The cookies and browser storage Ultrivly uses." },
] as const;
