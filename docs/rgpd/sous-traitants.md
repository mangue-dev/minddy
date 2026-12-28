# Subcontractors and transfers outside the EU — minddy

*Article 28 of the GDPR. Internal document, to be presented in the event of an inspection.*

Each service provider who processes personal data on behalf of minddy
is a subcontractor within the meaning of article 28. For each person, you need: a contract
of subcontracting (DPA) accepted, a valid transfer basis if it deals outside
of the European Union, and the guarantee that it only acts on instruction.

**Last reviewed: August 6, 2026.** The hosting entries (OVHcloud, Cloudflare,
Supabase, Vercel) were updated on December 24, 2026, when production moved to its
own server. To be repeated each time a service provider is added,
and at least once a year.

> **⚠️ “DPA” column to be confirmed.** The table below lists the DPAs that
> each service provider publishes, **not**, the status of their acceptance on the accounts
>mindy. Most are accepted at the time of subscription or from a
> dedicated dashboard screen (OVHcloud and Cloudflare: legal documents of the
> account, Supabase → Organization → Legal Documents,
> Vercel → Team Settings → Legal, Stripe → Settings → Legal, PostHog → Settings
> → Organization, Resend → Settings → Legal). **Go to each account, sign
> what is not, then replace “to be confirmed” with the date
> acceptance.** An unsigned DPA is the point that a control notes in
> first, and this is the only line in this file that cannot be filled
> from the code.

---

## Summary table

| Subcontractor | Role | Data processed | Accommodation | Outside the EU | Transfer base | DPA |
| --- | --- | --- | --- | --- | --- | --- |
| **OVHcloud** | Servers for the application, database, authentication and files | All application data; request logs | France (Roubaix) | No | — | To be confirmed |
| **Cloudflare** | DNS, proxy and cache of `www.minddy.app`, encrypted backups, desktop downloads | Data in transit, including the IP address; encrypted backups of all application data | Global network; backups in the European Union | Yes | CCT | To be confirmed |
| **Supabase** | Former database host, frozen on December 24, 2026 and kept until about January 7, 2027 | Copy of the application data as of that date | EU — Ireland (`eu-west-1`) | No | — | [DPA](https://supabase.com/legal/dpa) — to be confirmed |
| **Vercel** | Downloads and updates of desktop apps installed before 0.60.0 | IP address and technical data of the download | Global points of presence; storage region to be confirmed | Yes | CCT + DPF | [DPA](https://vercel.com/legal/dpa) — to be confirmed |
| **Stripe** | Payment and subscriptions | Email, customer and subscription IDs, payment data (at Stripe only) | Ireland (EU entity) + United States | Yes | Intra-group CCT | [DPA](https://stripe.com/legal/dpa) — to be confirmed |
| **OpenRouter** | Routing calls to language models | Content transmitted to the models (tickets, code, messages, **feedback posted on a public board and audio of their dictation**) | United States | Yes | CCT | [Policy](https://openrouter.ai/privacy) — TBC |
| **PostHog** | Audience measurement | Usage events, measurement identifier | EU — Germany (`eu.posthog.com`) | No | — | [DPA](https://posthog.com/dpa) — to be confirmed |
| **Resend** | Transactional Emails | Destination address, message content | United States | Yes | CCT | [DPA](https://resend.com/legal/dpa) — to be confirmed |
| **GitHub** | Connection to agent repositories, *pull requests* | Account identifier, content of linked deposit | United States | Yes | CCT (Microsoft) | [DPA](https://github.com/customer-terms/github-data-protection-agreement) — to be confirmed |
| **GitLab** | Connecting to agent repositories, *merge requests* | Account identifier, content of linked deposit | United States or customer self-hosted instance | Yes | CCT | [DPA](https://about.gitlab.com/handbook/legal/data-processing-agreement/) — to be confirmed |

**CCT**: standard contractual clauses of the European Commission (decision
2021/914). **DPF**: *EU–US Data Privacy Framework* (adequacy decision of
July 10, 2023).

---

## Detail by subcontractor

### OVHcloud

*OVH SAS — server rented in Roubaix, France.*

The main subcontractor: its server runs the application, PostgreSQL,
authentication and file storage. All application data resides there. minddy
administers the server itself; OVHcloud provides the machine and the network.

- **Data outside the EU**: none on this server.
- **Security**: administration by SSH key only, `Row Level Security` on
  application tables, application-level encryption of protected content
  ([inventory](../security/encryption/README.md)).
- **At the end of the contract**: erasure of the server, then its return.

### Cloudflare

*Cloudflare, Inc. — network in front of the site, and storage of backups.*

- **Traffic**: requests to `www.minddy.app` pass through Cloudflare, which
  decrypts them to filter them. It caches public pages and static files, never
  the signed-in app. Requests to `auth.minddy.app` go straight to the server.
- **Backups**: they are encrypted on the server before they are sent to
  Cloudflare R2, and Cloudflare does not hold the key. The bucket is in the
  European Union.
- **Desktop downloads**: `downloads.minddy.app` serves the application's files.
- **Transfer outside the EU**: yes, for traffic — CCT.

### Supabase

*Supabase Inc. — former host of production, European Union (Ireland).*

Supabase hosted the database, authentication and files until December 24, 2026.
The project has been frozen since then: the application neither reads nor writes
it. It is kept until about January 7, 2027 to allow a return, so Supabase remains
a subcontractor until it is deleted. minddy now runs Supabase's open-source
software on its own server, which gives the company no access to the data.

- **Data outside the EU**: none, the project is in `eu-west-1`.
- **Subprocessors**: AWS (Irish region infrastructure).
- **At the end of the contract**: deletion of the project and its backups, then
  removal of this entry.

### Vercel

*Vercel Inc. — file storage for the desktop app.*

Vercel ran the application until December 24, 2026, and the sandboxes of the code
agent until that agent was removed (MIN-721). It no longer processes application
data. Vercel Blob still serves the update files to desktop apps installed before
0.60.0; the entry goes away when that storage closes.

- **Transfer outside the EU**: yes — CCT and adherence to the *Data Privacy
  Framework*.

### Stripe

*Stripe Payments Europe Ltd (Ireland), with Stripe Inc. as subcontractor
later.*

- **Seller of the paid plans**: subscriptions are sold through Stripe Managed
  Payments. Stripe, under its Link brand, is the merchant of record: it
  collects and remits the tax, sends receipts and handles refund requests and
  disputes. For the purchase itself it acts as an independent controller, not
  only as minddy's processor.
- **No banking data passes through minddy**: the entry is made on
  pages hosted by Stripe (Checkout, customer portal). minddy only keeps
  opaque identifiers (`cus_…`, `sub_…`) and subscription status.
- **Transfer outside the EU**: yes, intra-group, supervised by CCT.
- **Certification**: PCI-DSS level 1.

### OpenRouter and template providers

*OpenRouter, Inc. — single gateway to model providers.*

The content transmitted to the models (ticket text, comments, extracts from
code read by the agent) leaves the European perimeter at this location. This is the
most sensitive transfer of the service and it must be announced as such in the
privacy policy.

**Including feedback from public boards** (processing #6), and this is the case
which requires the most attention: the people concerned are not
minddy's clients but those of her client, they did not accept any conditions
of use, and the text they write goes to the model BEFORE any review —
so before anything could spot that it contains data
personal. Three calls maximum per return: the review (moderation,
categorization, deduplication, translation), the calculation of embedding, and for a
dictated the transcription of the audio and then formatted the form. None of
these calls do not bear the identity of the author.

- **Transfer outside the EU**: yes — CCT.
- **Retention with the supplier: variable, and beyond the control of minddy.**
  OpenRouter routes the call to the provider of the selected model, which applies its
  own policy — some journal the prompts, some keep them,
  some use it to improve their models. The model being chosen by
  the user, **no guarantee of retention can be given**, and
  you should not write one: a promise of confidentiality that cannot be kept
  not is another failure, not a precaution.
- **Sub-processors**: model providers routed by
  OpenRouter. Their list depends on the models open in the catalog.
- **Keys provided by the user (BYOK)**: when the user configures his
  own key, the call goes to *its* provider, under *its* responsibility
  contractual. minddy only stores the encrypted key.

### PostHog

*PostHog, Inc. — European instance `eu.posthog.com` (Germany hosting).*

- **Transfer outside the EU**: none, the European body is used.
- **Browser measurement**: PostHog measures pages, Web Vitals and catalog events.
  Before the choice, analytics identifiers are not persisted on the device. An
  operator may enable server-hashed anonymous measurement; otherwise identity
  lasts only for the current page load. Account/person/group context is applied
  only after acceptance. Refusal disables cookieless mode and browser capture;
  consent changes are synchronized across open tabs. See `docs/analytics.md`.
- **Server events**: technical facts necessary to measure the
  service (creation via MCP, webhook, cron) can be issued without depending on the
  banner, under legitimate interest. They do not read or write the terminal.
- **Minimization**: client and server go through a closed catalog and through
  `lib/analytics-sanitize.ts` ; no personal data in free text, no
  IP address retained, autocapture and session recording disabled.
- **Error tracking (explicit opt-in, MIN-542)**: only when the operator sets
  `MINDDY_PUBLIC_ERROR_TRACKING=1` (OFF by default, self-hosted included),
  unhandled browser and server exceptions, plus handled Numo preference read
  failures, are sent to the same PostHog project: stack traces, route templates,
  structural database failure kinds, validated error codes and HTTP statuses,
  browser identity when the cookie
  consent allows the measurement, without concrete URL, console output, DOM,
  or free text. A cookie refusal silences browser exceptions like any other
  event (`opt_out_capturing()`). See `docs/error-tracking.md`.

### Resend

*Resend, Inc. — sending transactional emails (invitations, notifications,
public board verification codes).*

- **Transfer outside the EU**: yes — CCT.
- **Data**: destination address and message content. No email
  commercial is not sent, therefore no mailing list is created.

### GitHub and GitLab

*Requested only upon explicit action by the user, when he links a
deposit to a project.*

- **Data**: account identifier, authorized deposits, content of the deposit read and
  written by the agent.
- **Access tokens**: encrypted at rest in base, scope limited to deposits
  explicitly linked, revocable from account settings.
- **Transfer outside the EU**: yes — CCT.

---

## What is not subcontracting

- **The user who invites someone to his project** is not a
  subcontractor: he acts as data controller for the content he
  creates, minddy being in this regard *its* subcontractor (see the section “Role of
  subcontractor” of the privacy policy).
- **Third-party connection providers (Google, GitHub)** used to
  authenticate are autonomous data controllers for their own
  service; minddy only receives from them the minimal identity necessary for
  creation of the account.

---

## Procedure for adding a subcontractor

1. Check that it offers a DPA that complies with article 28 and accept it.
2. Determine the actual hosting of the data and, if outside the EU, the basis of
   transfer (adequacy, CCT, DPF).
3. Add a row to the table above and a detail section.
4. Add the processing concerned to the internal register.
5. Update the list of subcontractors in the privacy policy
   public (key `transfersProcessors` of namespaces `Privacy`, in French and
   in English) — this list is **nominative**, a service provider not mentioned cannot
not be considered as brought to the attention of individuals.
6. Update `lastModified` of key `privacy` in `lib/public-routes.ts`.

**Special case of model suppliers.** Privacy policy
also names them (key `aiProvidersGateway`: DeepSeek, Anthropic, OpenAI,
Google, Perplexity). This listing follows the actual catalog — `lib/agent-models.ts` for
agent models, `lib/ai-model-config.ts` for background tasks, dictation
and embeddings. **Opening a model from an unnamed supplier means adding a
undeclared recipient**: the i18n key moves in the same commit as the
catalog.
