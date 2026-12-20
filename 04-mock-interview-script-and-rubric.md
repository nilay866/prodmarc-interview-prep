# 2-Round Mock Interview Script (Simple Point-by-Point)

**Format:** Two F2F rounds at Progist Solutions LLP (Thane), aligned with `progist.net`.  
**How to practice:** Read the interviewer prompt, then speak the numbered points clearly.

---

## Quick Company Cheat-Sheet (`progist.net`)

- **Company:** Founded May **2017**, NASSCOM EMERGE 50 winner, **60+ security pros**, **750+ enterprise brands** (banks, stock exchanges, insurers, regulators, conglomerates, IITs/IISc).
- **ProDMARC Scale:** **150B+** emails monitored, **250M+** suspicious emails blocked, **11,000+** domains protected.
- **ProDMARC 7 Stages:**
  1. **Discover** (find all senders under `p=none`)
  2. **Analyze** (parse `RUA`/`RUF` reports)
  3. **Align** (**SPF Flattening/Macros**, **Single-Click Diagnostics**)
  4. **Enforce** (`p=none` → `quarantine` → `reject`)
  5. **Defend** (threat alerts, geo-analytics, **Record Change Timeline**)
  6. **Reputation** (**DNSBL Monitoring** & **Sender Risk Score**)
  7. **Extend** (**Dangling DNS**, **ASM Check**, **TLS-RPT**)
- **Other Progist Email/Brand Tools:**
  - **ProBIMI:** `SVG Tiny PS` logo + VMC support + Azure hosting.
  - **ProDISCOVER:** Finds lookalike/cousin domains across **14+ categories** (typosquats, homoglyphs, bitsquats, combosquats, TLD swaps) with WHOIS + screenshots for takedown.
  - **ProPATROL:** One-click Outlook/Gmail phishing report button + auto header/URL check + inbox-wide deletion.
  - **Free Tools (`progist.net/free-tools`):** DMARC/SPF/DKIM/BIMI Lookup, DMARC Generator, Domain Health Lookup, Header Analyzer.

---

## Round 1: Technical & Live Triage (30 Mins)

### Prompt 1: Your Postfix + OpenDKIM + Non-SNAT VIP Setup
**Interviewer:** *"Walk me through the Dockerized Postfix + OpenDKIM relay behind non-SNAT FortiGate VIPs on your CV, and why non-SNAT mattered."*

**Say this point by point:**
1. **The problem:** We had 4 distributed Wazuh SIEMs and LibreNMS (54 WAN links) sending alerts separately.
2. **What I built:** Consolidated them into one Dockerized **Postfix + OpenDKIM (RSA-256)** relay feeding tickets into **Frappe Helpdesk**.
3. **Why non-SNAT VIPs mattered:** Normal SNAT hides the sender's IP behind the firewall's IP. Non-SNAT kept the **real source IP** visible for relay ACLs, logs, `Received` headers, and SPF accuracy.

**Follow-up:** *"If OpenDKIM signed it, what could still cause `dkim=fail` at Gmail?"*
**Say this point by point:**
1. **Body changed in transit:** A downstream gateway added a legal footer, breaking the **`bh=`** body hash (especially with `c=simple`).
2. **DNS record error:** Wrong selector, unsplit >255-char 2048-bit TXT key, or **Cloudflare orange-cloud proxy** on a DKIM CNAME.
3. **Key issue:** Mismatched or revoked (empty `p=`) public key.

---

### Prompt 2: SaaS CRM Passes SPF, Fails DMARC
**Interviewer:** *"A ProDMARC client has `p=reject`. Their SaaS CRM emails pass SPF—why are they still failing DMARC?"*

**Say this point by point:**
1. **Root cause — SPF Alignment fail:** The CRM sends with its own `Return-Path` (`bounces@crm-vendor.com`), not the client's `From:` domain.
2. **DMARC rule:** SPF (or DKIM) must **both pass AND align** with the visible `From:` domain.
3. **How to fix:** Enable custom DKIM signing (`d=client.com`) on the CRM, or set up a custom branded `Return-Path` CNAME pointing to the CRM.

---

### Prompt 3: Auditing MTA-STS, TLS-RPT & Dangling DNS via CLI
**Interviewer:** *"How do you check MTA-STS, TLS-RPT, and Dangling DNS from the terminal?"*

**Say this point by point:**
1. **MTA-STS DNS:** `dig +short TXT _mta-sts.<domain>` (check `v=STSv1`).
2. **MTA-STS Policy:** `curl https://mta-sts.<domain>/.well-known/mta-sts.txt` (check `mode` and `mx:`).
3. **TLS Certs:** Run `openssl s_client` on port `443` (`mta-sts.<domain>`) and port `25 -starttls smtp` (MX server) to confirm a valid public CA cert and SAN.
4. **TLS-RPT:** `dig +short TXT _smtp._tls.<domain>` (check `v=TLSRPTv1; rua=...`).
5. **Dangling DNS:** `dig sub.<domain> CNAME +noall +answer +comments` — if it points to a deleted cloud target returning **`NXDOMAIN`**, it's a subdomain takeover risk.

---

### Prompt 4: CEO Phishing Email Despite `p=reject`
**Interviewer:** *"Why did a customer still receive a CEO wire-transfer phish with `p=reject` on ProDMARC?"*

**Say this point by point:**
1. **Direct spoofing is blocked:** `p=reject` stops attackers from using `@client.com`.
2. **Two bypass tricks:**
   - **Display-name BEC:** `"CEO Name" <evil@gmail.com>` (passes Gmail's own DMARC!).
   - **Lookalike domain:** `acrne.com` or `acme-login.com` (passes attacker's own DMARC!).
3. **Full defense:** Gateway impersonation + `Reply-To` rules, **ProDISCOVER** (14+ lookalike categories + takedowns), and **ProPATROL** (one-click reporting + inbox cleanup).

---

### Prompt 5: 13 SPF Lookups & ProDMARC Extend/Reputation
**Interviewer:** *"How does ProDMARC fix 13 SPF lookups, and what do Reputation and Extend do?"*

**Say this point by point:**
1. **Align stage (13 → <10 lookups):** Uses **SPF Flattening** or **SPF Macros** to drop under the 10-lookup limit (e.g., 13 → 6), plus **Single-Click Diagnostics** to test with one email.
2. **Reputation stage:** Checks sending IPs against **DNSBL blacklists** and scores risk before real mail bounces.
3. **Extend stage:** Runs **ProDMARC Dangling DNS**, **ASM Check** (subdomain risk score), and **TLS-RPT** (failed/downgraded TLS sessions).

---

## Round 2: Customer Success (CSM) & Escalations (25 Mins)

### Scenario A: Angry Banking Client — OTPs & Invoices Bouncing
**Interviewer (VP of IT):** *"We switched to `p=quarantine` this morning and now payment OTPs and invoices are going to spam! Fix it or we roll back!"*

**Say this point by point:**
1. **Calm & collect proof:** *"I understand how critical OTPs and invoices are. Please share 1 sample header while I check your last 24h `rua` reports."*
2. **Protect delivery first:** If we can't fix alignment in 10–15 mins, temporarily step back to **`p=none`** (keep `rua=` on!) so real mail flows immediately.
3. **Fix root cause:** Spot the unaligned OTP vendor or SPF `PermError` (>10 lookups) in `rua`, fix DNS (watch for auto-append / Cloudflare proxy), and verify with `dig`.
4. **Re-enforce safely:** Ramp `p=quarantine` (`pct=25` → `100`) → `p=reject`.

---

### Scenario B: Non-Technical CFO Pitch
**Interviewer (CFO):** *"Why pay for ProDMARC, ProBIMI, and ProDISCOVER? Isn't our spam filter enough?"*

**Say this point by point (zero jargon):**
1. **Spam filter vs ProDMARC:** Spam filters guard **incoming** mail to staff; **ProDMARC** is passport control for **outgoing** brand emails so scammers can't impersonate you to clients.
2. **MTA-STS:** Locks emails inside an encrypted armored truck in transit.
3. **ProBIMI:** Turns protection into your **verified logo** inside customer inboxes.
4. **ProDISCOVER + ProPATROL:** Catches fake lookalike websites outside your domain and gives staff a 1-click report button.

---

### Scenario C: Escalating a "DKIM Fail" Ticket to Engineering
**Interviewer (Engineering Lead):** *"Customer says ProDMARC shows DKIM fail, but claims their DNS is right. What do you send us?"*

**Send this 4-point packet:**
1. **Tenant & Time:** Tenant ID, domain, and exact UTC timestamp.
2. **Email & Report Proof:** Full raw `.eml` / headers (`Authentication-Results`, DKIM `d=` & `s=`), matching `rua` XML snippet, and UI screenshot.
3. **Live DNS Proof:** `dig +short TXT <sel>._domainkey.<domain>` + `CNAME` output + **Record Change Timeline** check (proving propagation, 255-char splits, and DNS-only mode).
4. **Ruled-Out Checks:** Confirmed no downstream footer edit and no empty/revoked `p=` key.

---

## Scoring Rubric (1–5 Scale per Skill)

| Skill | 1–2 (Needs Work) | 3 (Okay) | 4–5 (Strong Hire) |
|---|---|---|---|
| **1. Protocols** | Mixes up SPF/DKIM/DMARC | Explains basics | Explains alignment, 10-lookup limit, `~all`, ARC, MTA-STS clearly |
| **2. Header & DNS Triage** | Guesses without `dig` | Checks `Authentication-Results` | Traces `Received` bottom-up, spots `bh=` vs `PermError`, uses `openssl` |
| **3. Threats & ASM** | Thinks DMARC stops all phish | Knows DMARC misses lookalikes | Separates direct spoof, display-name BEC, lookalikes & Dangling `NXDOMAIN` |
| **4. Real-Ops Proof** | Only textbook theory | Mentions coursework | Ties in Postfix/OpenDKIM, non-SNAT VIPs, SEPM 200+, Kanishka SLAs |
| **5. Customer Comm** | Heavy jargon with CFO | Polite & clear | Uses simple analogies, protects delivery first under SLA pressure |
| **6. Escalations** | "Customer says it's broken" | Sends domain + screenshot | Sends full packet: headers, `rua` XML, `dig`/`openssl`, ruled-out checks |

**Goal:** Score **4+ in all 6 areas (24+/30)**. Never guess DNS syntax—say *"I would verify that live with `dig` before advising a DNS edit."*
