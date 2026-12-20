# ProDMARC Cyber Security Consultant — 2-Round Mock Interview Script & Scoring Rubric

**Format:** Two realistic F2F rounds matching Progist Solutions LLP's Thane interview structure (Technical Triage + Customer Success / Escalation), aligned with `progist.net`.

---

## Quick Company & Suite Snapshot (`progist.net`)

- **Company:** Progist Solutions LLP (founded May 2017, NASSCOM EMERGE 50 winner, 60+ security professionals, 750+ enterprise brands—banks, stock exchanges, insurers, regulators, conglomerates, IITs/IISc).
- **ProDMARC Scale:** 150B+ emails monitored, 250M+ suspicious emails blocked, 11,000+ domains protected.
- **ProDMARC 7-Stage Journey:** `01 Discover` → `02 Analyze` (`RUA`/`RUF`) → `03 Align` (SPF Flattening/Macros, Single-Click Diagnostics) → `04 Enforce` (`p=none` → `quarantine` → `reject`) → `05 Defend` (Geo-Analytics, Threat Alerts, **Record Change Timeline**) → `06 Reputation` (**DNSBL Monitoring & Sender Risk Score**) → `07 Extend` (**Dangling DNS**, **ASM Check**, **TLS-RPT**).
- **Adjacent Progist Suite (Know How They Connect to ProDMARC):**
  - **ProBIMI:** Converts logos to `SVG Tiny PS`, supports VMC procurement, hosts assets on Azure.
  - **ProDISCOVER:** Detects lookalike/cousin domains across 14+ categories (typosquats, homoglyphs, bitsquats, combosquats, TLD swaps) with WHOIS + screenshots for takedown.
  - **ProPATROL:** One-click Outlook/Gmail phishing reporting add-in + automated header/URL analysis + inbox-wide deletion.
  - **ProPHISH / ProLMS / WarRoom / GRCAssist / ConsentNexus / CompAssist:** Phishing sims (email/SMS/WhatsApp/AI voice), awareness LMS, crisis tabletops, GRC, DPDP consent.
- **Free Tools (`progist.net/free-tools`):** DMARC Lookup, BIMI Lookup, DKIM Lookup, SPF Lookup, DMARC Generator, Domain Health Lookup, Header Analyzer.

---

## Round 1: Technical & Live Triage (30 Minutes)

### Part A — Resume & Real-Ops Deep Dive (10 mins)
**Interviewer Prompt 1:**
> "I see on your CV you built a Dockerized Postfix + OpenDKIM relay behind non-SNAT FortiGate VIPs at Integrated Infosec. Walk me through that architecture and why non-SNAT mattered."

> **Nilay's Spoken Answer:** "At Integrated Infosec, we had 4 distributed Wazuh SIEMs and an internal LibreNMS cluster monitoring 54 WAN links. I consolidated all outbound alerting into a Dockerized Postfix relay paired with OpenDKIM signing using RSA-256 (`rsa-sha256`), feeding automated tickets into Frappe Helpdesk. Placing the relay behind **non-SNAT FortiGate VIPs** ensured the firewall preserved the original sender IP instead of masking it with the firewall's internal interface IP—keeping relay ACLs, `Received` headers, audit trails, and SPF checks accurate."

- **Checklist (Key Points to Hit):**
  - Consolidated 4 Wazuh SIEMs + LibreNMS (54 WAN links) → Dockerized Postfix + OpenDKIM (RSA-256) → Frappe Helpdesk.
  - **Non-SNAT FortiGate VIPs** preserve original source IP for ACLs, audit logs, and SPF/header diagnostics.

**Follow-Up Probe:** *"If OpenDKIM signed an email on Postfix, what could still cause `dkim=fail` at Gmail?"*

> **Nilay's Spoken Answer:** "First, a downstream security gateway or disclaimer tool modifying the message body or headers after signing—which breaks the `bh=` body hash, especially under `simple` canonicalization. Second, a DNS-side mistake on `<selector>._domainkey.<domain>`—like a wrong selector, missing or improperly split 2048-bit TXT record, or Cloudflare orange-cloud proxy enabled on a DKIM CNAME. Third, a key mismatch or revoked empty `p=` tag."

- **Checklist (Key Points to Hit):** Downstream footer/MIME edit (`bh=` break), wrong selector/truncated >255-char DNS TXT/Cloudflare proxy, key mismatch.

### Part B — Protocol & DNS Troubleshooting (12 mins)
**Interviewer Prompt 2:**
> "A ProDMARC customer has `v=DMARC1; p=reject; rua=mailto:dmarc@prodmarc.in` and says their SaaS CRM emails are failing DMARC even though SPF passes. Why?"

> **Nilay's Spoken Answer:** "That's a classic **DMARC Alignment failure**. The SaaS CRM is sending with its own `Return-Path` domain—for example `bounces@crm-vendor.com`—so SPF passes for the CRM vendor's domain, NOT the customer's visible `From:` domain. Under DMARC, either SPF or DKIM must both *pass* and *align* with `RFC 5322.From`. To fix it, we enable custom DKIM signing on the CRM using the customer's own domain (`d=customer.com`), or configure a branded `Return-Path` subdomain (`CNAME` to the vendor) so alignment passes."

- **Checklist (Key Points to Hit):** SPF passes on vendor `Return-Path`, not customer `From:`; DMARC requires pass + alignment; fix via custom DKIM (`d=customer.com`) or custom `Return-Path` CNAME.

**Interviewer Prompt 3:**
> "How do you audit a domain's MTA-STS, TLS-RPT, and check for Dangling DNS from the terminal?"

> **Nilay's Spoken Answer:** "For **MTA-STS**, I run `dig +short TXT _mta-sts.<domain>` to verify `v=STSv1`, fetch `https://mta-sts.<domain>/.well-known/mta-sts.txt` with `curl` to check `mode` and `mx:` lines, and run `openssl s_client -connect mta-sts.<domain>:443 -servername mta-sts.<domain>`—plus `-starttls smtp` on port 25—to verify a valid public CA chain and SANs. For **TLS-RPT**, I run `dig +short TXT _smtp._tls.<domain>` to confirm `v=TLSRPTv1; rua=...`. And for **Dangling DNS**, I query `dig <sub.domain> CNAME +noall +answer +comments`—if an active CNAME points to a cloud/SaaS host returning `NXDOMAIN`, that's a subdomain takeover risk we flag in ASM."

- **Checklist (Key Points to Hit):** `dig _mta-sts`, `curl mta-sts.txt`, `openssl s_client` (HTTPS + port 25 STARTTLS), `dig _smtp._tls`, `dig CNAME` checking `NXDOMAIN`.

### Part C — Threat & Header Triage (8 mins)
**Interviewer Prompt 4:**
> "Why did a customer receive a CEO wire-transfer phishing email even with `p=reject` on ProDMARC?"

> **Nilay's Spoken Answer:** "Because DMARC `p=reject` stops **direct domain spoofing**—where the attacker uses `@customer.com`—but BEC attackers bypass it in two ways. First, **display-name spoofing** (`"CEO Name" <attacker@gmail.com>`), which passes Gmail's own DMARC. Second, **lookalike or cousin domains** (like `acrne.com` or `acme-login.com`), where the attacker owns the domain and passes their own SPF, DKIM, and DMARC. To stop those, we use email gateway anti-impersonation and `Reply-To` checks, **ProDISCOVER** to detect lookalikes across 14+ categories for takedown, and **ProPATROL** for one-click employee reporting and inbox-wide removal."

**Interviewer Prompt 5 (Progist-Specific):**
> "How does ProDMARC handle a domain with 13 SPF lookups, and what else is in ProDMARC's Extend / Reputation modules?"

> **Nilay's Spoken Answer:** "In ProDMARC's **Align** stage, we compress SPF records using **SPF Flattening** or **SPF Macros** to drop lookups safely under the RFC 7208 limit of 10—for instance 13 down to 6—and validate using **Single-Click Diagnostics**. Beyond alignment, the **Reputation** module runs **DNSBL monitoring and Sender Risk Scoring** so we catch a blocklisted IP before real emails bounce, while the **Extend** module adds **ProDMARC Dangling DNS** detection, **ASM Check** domain risk scoring, and **TLS-RPT** visibility."

---

## Round 2: Customer Success Manager (CSM) & Escalation Simulation (25 Minutes)

### Scenario A — Angry Customer / Production Delivery Drop (10 mins)
**Interviewer (Roleplaying VP of IT at a Banking Client):**
> "We followed your ProDMARC onboarding guide and switched to `p=quarantine` this morning. Now our payment OTPs and invoices are going to customer spam folders! Fix this right now or we're rolling everything back."

> **Nilay's Spoken Answer:** "I completely understand how critical payment OTPs and invoices are—our first priority is restoring delivery immediately. Please share one bounced or spammed sample header while I check your last 24 hours of ProDMARC `rua` reports right now. If an unaligned OTP gateway or an SPF `PermError` over 10 lookups can't be patched in the next 10–15 minutes, let's immediately step your `_dmarc` TXT record back to `p=none` (keeping `rua=` active) so customer emails land cleanly as soon as TTL expires. Then we'll fix that sender's DKIM/SPF alignment, verify live with `dig`, and ramp back up safely via `pct=`."

- **Checklist (Expected Flow):**
  1. De-escalate + ask for 1 sample `.eml`/header + check ProDMARC `rua` spikes.
  2. Protect business continuity first (`p=none` or `pct=10` rollback while keeping `rua=`).
  3. Fix alignment/SPF lookups/panel gotchas, verify with `dig`, then resume `p=quarantine` → `p=reject`.

### Scenario B — Executive / Non-Technical Stakeholder Briefing (8 mins)
**Interviewer (Roleplaying Non-Technical CFO at an Indian Bank/Enterprise):**
> "Why are we paying for ProDMARC, ProBIMI, and ProDISCOVER? Isn't our spam filter enough?"

> **Nilay's Spoken Answer:** "Great question—a spam filter is like the security guard checking **incoming** mail to your employees, whereas **ProDMARC** acts like passport control for your **outgoing** brand so fraudsters can't email your customers or vendors pretending to be your finance team. Alongside it, **MTA-STS** encrypts mail in transit like an armored truck, **ProBIMI** turns enforcement into your verified brand logo right inside customer inboxes, and **ProDISCOVER** plus **ProPATROL** catch lookalike fake domains outside your perimeter and let employees report suspicious mail in one click."

- **Checklist (Expected Flow):** Zero RFC jargon; clear inbound vs outbound distinction; ProDMARC (brand protection) + MTA-STS (transit encryption) + ProBIMI (verified logo) + ProDISCOVER/ProPATROL (lookalikes & human reporting).

### Scenario C — Engineering / Product Escalation (7 mins)
**Interviewer (ProDMARC Engineering Lead):**
> "A customer says ProDMARC dashboard shows `DKIM fail` for a sender, but the customer insists their DNS is right. What do you send us before escalating?"

> **Nilay's Spoken Answer:** "Before escalating to Engineering, I package a complete reproducible ticket so you never have to chase basic info: first, the tenant ID, domain, and exact UTC timestamp; second, the full raw `.eml` or headers showing `Authentication-Results` and `DKIM-Signature` `d=` and `s=` tags, plus the matching `rua` XML snippet and ProDMARC UI screenshot; third, live `dig +short TXT <selector>._domainkey.<domain>` and `CNAME` outputs plus a **Record Change Timeline** check proving DNS propagation, 255-char splits, and grey-cloud DNS status; and fourth, confirmation that I already ruled out downstream body/footer modification or a revoked `p=` key."

- **Checklist (Expected Escalation Packet):** Tenant + UTC timestamp, raw headers + `rua` XML + UI screenshot, live `dig` + Record Change Timeline proof, and ruled-out checks.

---

## Scoring Rubric (1–5 Scale per Dimension)

| Dimension | 1–2 (Needs Work) | 3 (Acceptable) | 4–5 (Strong Hire) |
|---|---|---|---|
| **1. Protocol Depth (SPF/DKIM/DMARC/BIMI/MTA-STS)** | Confuses SPF vs DKIM or forgets alignment | Explains protocols accurately | Explains alignment, 10-lookup limit, `~all` vs `-all`, ARC, MTA-STS/TLS-RPT cleanly |
| **2. Live Header & DNS Triage** | Guesses without checking headers/`dig` | Checks `Authentication-Results` and `dig` | Traces `Received` bottom-up, spots `bh=` vs SPF `PermError`, uses `openssl s_client` |
| **3. Threat & ASM Awareness** | Thinks DMARC stops all phishing | Knows DMARC doesn't stop lookalikes | Clearly separates direct spoof vs BEC display-name vs cousin domain vs Dangling `NXDOMAIN` CNAME |
| **4. Real-World Ops Grounding** | Purely textbook answers | Mentions lab/coursework | Naturally ties in Postfix/OpenDKIM, non-SNAT FortiGate VIPs, SEPM 200+ runbook, Wazuh/Kanishka SLA support |
| **5. Customer & Exec Communication** | Uses heavy RFC jargon with CFO | Polite and structured | Uses clear analogies, de-escalates SLA pressure, protects delivery first |
| **6. Escalation Hygiene** | "Customer says it's broken" | Sends domain + screenshot | Sends full reproducible packet: headers, `rua` XML, `dig`/`openssl` outputs, ruled-out checks |

**Go / No-Go Target:** Aim for **4+ in all 6 dimensions** (24+/30 total). Zero red flags (never guess DNS syntax; if unsure, say *"I would verify that live with `dig` before advising a DNS change"*).
