# ProDMARC Cyber Security Consultant — 2-Round Mock Interview Script & Scoring Rubric

**Format:** Two realistic F2F rounds matching Progist Solutions LLP's Thane interview structure (Technical Triage + Customer Success / Escalation).

---

## Round 1: Technical & Live Triage (30 Minutes)

### Part A — Resume & Real-Ops Deep Dive (10 mins)
**Interviewer Prompt 1:**
> "I see on your CV you built a Dockerized Postfix + OpenDKIM relay behind non-SNAT FortiGate VIPs at Integrated Infosec. Walk me through that architecture and why non-SNAT mattered."

- **What Good Looks Like (Nilay's Target Answer):**
  - Explain the consolidation of 4 distributed Wazuh SIEMs and LibreNMS (54 WAN links) into a centralized Postfix + OpenDKIM (RSA-256) relay feeding Frappe Helpdesk.
  - Explain **non-SNAT FortiGate VIPs**: preserving the original source IP instead of translating it to the firewall's internal interface IP, which is critical for accurate relay ACLs, audit trails, and SPF/header diagnostics.
- **Follow-Up Probe:** *"If OpenDKIM signed an email on Postfix, what could still cause `dkim=fail` at Gmail?"*
  - **Expected Answer:** Downstream gateway modifying headers/body (e.g., legal disclaimer) breaking `bh=`, wrong selector or missing/truncated 2048-bit TXT record in DNS, or clock skew/key mismatch.

### Part B — Protocol & DNS Troubleshooting (12 mins)
**Interviewer Prompt 2:**
> "A ProDMARC customer has `v=DMARC1; p=reject; rua=mailto:dmarc@prodmarc.in` and says their SaaS CRM emails are failing DMARC even though SPF passes. Why?"

- **Expected Answer:** **SPF Alignment failure.** The SaaS CRM sends with its own `Return-Path` (`bounces@crm-vendor.com`), so SPF passes for `crm-vendor.com`, NOT the customer's `From:` domain. Under DMARC, SPF must both *pass* and *align*. Fix: configure DKIM signing with the customer's own domain (`d=customer.com`) or a custom `Return-Path` subdomain (`CNAME` to vendor) so alignment succeeds.

**Interviewer Prompt 3:**
> "How do you audit a domain's MTA-STS, TLS-RPT, and check for Dangling DNS from the terminal?"

- **Expected Answer:**
  - `dig +short TXT _mta-sts.<domain>` and `curl https://mta-sts.<domain>/.well-known/mta-sts.txt` + `openssl s_client -connect mta-sts.<domain>:443` to verify SAN/chain.
  - `dig +short TXT _smtp._tls.<domain>` for TLS-RPT (`v=TLSRPTv1; rua=...`).
  - `dig sub.<domain> CNAME +noall +answer +comments` — if it points to an external cloud/SaaS host returning `NXDOMAIN`, that's a Dangling DNS takeover risk (ASM finding).

### Part C — Threat & Header Triage (8 mins)
**Interviewer Prompt 4:**
> "Why did a customer receive a CEO wire-transfer phishing email even with `p=reject`?"

- **Expected Answer:** Distinguish **direct domain spoofing** (stopped by `p=reject`) from **display-name spoofing** (`"CEO" <attacker@gmail.com>`) and **lookalike/cousin domains** (`companny.com`), where the attacker's own domain passes SPF/DKIM/DMARC. Mitigation: gateway impersonation rules, `Reply-To` checks, and ASM lookalike domain monitoring.

---

## Round 2: Customer Success Manager (CSM) & Escalation Simulation (25 Minutes)

### Scenario A — Angry Customer / Production Delivery Drop (10 mins)
**Interviewer (Roleplaying VP of IT at a Banking Client):**
> "We followed your ProDMARC onboarding guide and switched to `p=quarantine` this morning. Now our payment OTPs and invoices are going to customer spam folders! Fix this right now or we're rolling everything back."

- **Expected Flow:**
  1. **De-escalate & Triage Fast:** Acknowledge urgency; ask for 1 sample `.eml`/header or check ProDMARC `rua` failure spikes for the last 24h.
  2. **Protect Business Continuity:** If revenue/OTP mail is actively impacted and alignment isn't fixed in 15 mins, advise an immediate temporary step-back (`p=none` or `pct=10`) while keeping `rua=` active.
  3. **Root-Cause & Permanent Fix:** Identify the unaligned IP/vendor in `rua` (or SPF >10 lookup `PermError`), coordinate DNS TXT/CNAME fix on their DNS panel (watching for Cloudflare proxy / auto-append gotchas), verify via `dig`, then resume `p=quarantine` → `p=reject`.

### Scenario B — Executive / Non-Technical Stakeholder Briefing (8 mins)
**Interviewer (Roleplaying Non-Technical CFO):**
> "Why are we paying for BIMI, MTA-STS, and DMARC? Isn't our spam filter enough?"

- **Expected Flow:**
  - **No jargon:** Spam filters protect *inbound* mail to employees; DMARC protects *outbound* brand identity so scammers can't impersonate your domain to customers/vendors.
  - **MTA-STS + TLS-RPT:** Encrypts email in transit like HTTPS for email, preventing eavesdropping/downgrade.
  - **BIMI:** Turns `p=reject` compliance into visible brand trust (verified logo in inbox).

### Scenario C — Engineering / Product Escalation (7 mins)
**Interviewer (ProDMARC Engineering Lead):**
> "A customer says ProDMARC dashboard shows `DKIM fail` for a sender, but the customer insists their DNS is right. What do you send us before escalating?"

- **Expected Escalation Packet:**
  1. Tenant ID, domain, and UTC timestamp.
  2. Raw email headers (`Authentication-Results`, `DKIM-Signature` `d=` and `s=`) + `rua` XML snippet.
  3. Live `dig +short TXT <selector>._domainkey.<domain>` and `dig CNAME` output (proving whether DNS propagation/Cloudflare proxy/255-char split is clean).
  4. Confirmation of what was already ruled out (no intermediate footer modification, no expired/revoked key).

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
