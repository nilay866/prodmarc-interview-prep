# ProDMARC Interview — 40 Simple Point-by-Point Q&A

**Role:** Cyber Security Consultant – ProDMARC Support (Progist Solutions LLP, Thane)  
**How to read:** Every answer is broken into **short, simple points** you can glance at on your iPhone and speak naturally in 30 seconds.

---

## 1. Email Security Basics (SPF, DKIM, DMARC, BIMI, MTA-STS, TLS-RPT)

### Q1. How do SPF, DKIM, and DMARC work together?
- **SPF:** Checks if the **sending server's IP** is on the domain's DNS guest list (`Return-Path`).
- **DKIM:** Uses a **Private Key** to stamp a digital wax seal (`DKIM-Signature`) and a **Public Key** in DNS to verify the message wasn't edited.
- **DMARC:** Checks **Alignment**—making sure the visible **`From:`** address matches **SPF** or **DKIM**—and tells Gmail/Outlook what to do if both fail (`none`, `quarantine`, `reject`).

### Q2. What is the SPF 10-DNS-lookup limit, and what happens if you cross it?
- **Rule (RFC 7208):** Max **10 DNS lookups** per SPF check (including nested lookups inside `include:`).
- **Costs lookups:** `include`, `a`, `mx`, `ptr`, `exists`, `redirect`.
- **Free (0 lookups):** `ip4`, `ip6`, `all`.
- **At lookup #11:** Receivers throw **`SPF PermError`** and treat SPF as **FAIL**.
- **Fix (ProDMARC Align stage):** Remove old vendors, swap `a`/`mx` for `ip4`, use subdomains, or use **SPF Flattening / SPF Macros**.

### Q3. Why is `~all` (SoftFail) better than `-all` (HardFail) once DMARC is on?
- **Problem with `-all`:** Old mail servers reject immediately on SPF fail—before checking DKIM or DMARC.
- **Forwarding issue:** Forwarding breaks SPF because the forwarder's IP isn't in the sender's SPF list.
- **Why `~all` wins:** It flags SPF as SoftFail and lets **DMARC** pass the email if **DKIM** is still valid.

### Q4. Explain DKIM signing, selectors, and canonicalization.
- **My real setup:** Dockerized **Postfix + OpenDKIM** signing alerts with **RSA-256** (`rsa-sha256`).
- **Selector (`s=`):** Label like `s1._domainkey.domain.com` pointing to the right Public Key in DNS—great for multiple vendors or zero-downtime key rotation.
- **Canonicalization (`c=`):** Cleans spacing before hashing.
  - `simple/simple`: Strict—1 extra space breaks DKIM.
  - `relaxed/relaxed`: Recommended—ignores harmless transit spacing/folding so `bh=` doesn't break.

### Q5. What is DMARC Alignment (Relaxed vs Strict)?
- **Alignment:** Checks if the visible **`From:`** domain matches `Return-Path` (SPF) or `d=` (DKIM).
- **Relaxed (`aspf=r; adkim=r` — Default):** Main domain must match (`mail.acme.in` aligns with `acme.in`).
- **Strict (`aspf=s; adkim=s`):** Must match **word-for-word** (subdomains won't align).
- **Best practice:** Keep Relaxed during onboarding so marketing/CRM subdomains don't break.

### Q6. How do you safely move a client from `p=none` to `p=reject`?
- **Step 1 — Discover (`p=none` + `rua=`):** Log all real and fake senders in ProDMARC (like a migration checklist—similar to my **200+ endpoint SEPM 14.3 runbook**).
- **Step 2 — Analyze & Align:** Fix SPF/DKIM alignment for valid vendors and test with **Single-Click Diagnostics**.
- **Step 3 — Enforce Gradually:** Move to `p=quarantine; pct=25` → `pct=100` while watching DNSBL **Reputation**.
- **Step 4 — Reject:** Cut over to **`p=reject; pct=100`**.

### Q7. What is the difference between `rua` and `ruf` DMARC reports?
- **`rua` (Aggregate):**
  - Daily **XML** summary (IPs, volume, SPF/DKIM/DMARC pass/fail counts).
  - **No private email text**—this powers ProDMARC dashboards.
- **`ruf` (Forensic):**
  - Real-time sample of a failed email (headers/snippets).
  - **Gmail & Microsoft rarely send `ruf`** due to privacy/GDPR rules.

### Q8. What is BIMI, and what are its 4 requirements?
- **What it does:** Shows your verified company logo next to emails in Gmail/Apple Mail (**ProBIMI** manages this end-to-end).
- **4 Requirements:**
  1. DMARC enforced at **`p=quarantine; pct=100`** or **`p=reject`** (`p=none` won't work).
  2. Square logo in **`SVG Tiny PS`** format (≤32 KB, solid background, no scripts).
  3. **VMC** (Verified Mark Certificate) or **CMC** proving trademark ownership.
  4. **`default._bimi.<domain>`** TXT record pointing to the HTTPS SVG and `.pem` cert (**ProBIMI** hosts these on Azure).

### Q9. How do MTA-STS and TLS-RPT work with DMARC?
- **DMARC:** Checks *who* sent the email.
- **MTA-STS:** Forces *encrypted TLS* in transit so hackers can't downgrade SMTP to plain text.
  - Needs `_mta-sts.<domain>` TXT + HTTPS file at `https://mta-sts.<domain>/.well-known/mta-sts.txt`.
- **TLS-RPT:** `_smtp._tls.<domain>` TXT sends daily JSON alerts if any server hits a bad cert.
- **Safe rollout:** Run `TLS-RPT` + `MTA-STS (mode: testing)` first, then switch to `mode: enforce`.

---

## 2. Headers, SMTP & Deliverability Triage

### Q10. In what order do you check a raw email header?
- **1. `Received:` (Bottom → Top):** Bottom line shows the true starting IP; top line is the last hop.
- **2. `Authentication-Results`:** Check `spf=`, `dkim=`, `dmarc=`, and `arc=` verdicts.
- **3. Sender Mismatches:** Compare `From:`, `Return-Path`, `Reply-To`, and `Message-ID` for spoofing/BEC.
- **4. Live DNS Check:** Run `dig` / `openssl` to confirm whether DNS or the mail server caused the fail.

### Q11. Tell me about a real SMTP/relay issue you solved.
- **What I built:** Consolidated 4 Wazuh SIEMs + LibreNMS (54 WAN links) into a Dockerized **Postfix + OpenDKIM (RSA-256)** relay feeding Frappe Helpdesk.
- **Firewall design:** Put the relay behind **non-SNAT FortiGate VIPs**.
- **Why it mattered:** Non-SNAT kept the **real sender IP** instead of hiding it behind the firewall IP—keeping ACLs, logs, `Received` headers, and SPF checks accurate.

### Q12. How do you triage `4xx` vs `5xx` SMTP bounce codes?
- **`4xx` (e.g., `421 4.7.0`) = Temporary Deferral:** Rate-limiting, greylisting, or temporary DNS error (sender retries automatically).
- **`5xx` (e.g., `550 5.7.1`) = Permanent Block:** DMARC `p=reject`, missing PTR/FCrDNS, or IP on a blacklist (**DNSBL**).
- **My checks:** Read the bounce text, check ProDMARC **Reputation (DNSBL)** / Spamhaus, verify `PTR` + `FCrDNS`, and test `STARTTLS` via `openssl`.

### Q13. How does forwarding break SPF, and how does ARC fix it?
- **Why SPF breaks:** Partner auto-forwards mail without rewriting `Return-Path` (`SRS`), so Gmail sees Partner's IP instead of the original sender's IP.
- **What about DKIM?** Plain forwards keep DKIM intact; mailing lists that add footers/`[Subject]` tags break DKIM too.
- **How ARC helps:** Forwarder stamps a signed notary chain (`ARC-Authentication-Results`, `ARC-Message-Signature`, `ARC-Seal`) proving SPF/DKIM passed *before* forwarding.

---

## 3. DNS Mistakes, Threats (BEC/Spoofing) & Dangling DNS

### Q14. What are the 4 most common DNS panel mistakes?
- **Two SPF records:** Publishing two `v=spf1` TXT lines → instant **`SPF PermError`** (always merge into one).
- **Doubled domain (Auto-append):** Typing `_dmarc.acme.in` in GoDaddy/cPanel creates `_dmarc.acme.in.acme.in` (type only `_dmarc`).
- **Cloudflare Orange Cloud:** Proxy breaks DKIM CNAMEs and `mta-sts` (must be **Grey Cloud / DNS-Only**).
- **>255-char DKIM key:** Not splitting 2048-bit keys into quoted chunks `"part1" "part2"`.

### Q15. How is BEC / Lookalike spoofing different from direct spoofing?
- **Direct spoofing:** Fakes `@company.com` → **ProDMARC `p=reject` stops it**.
- **Display-name BEC:** `"CEO Name" <attacker@gmail.com>` → passes Gmail's own DMARC!
- **Lookalike/cousin domains:** `acrne.com` or `acme-login.com` → passes attacker's own DMARC!
- **How we stop BEC/lookalikes:** Gateway impersonation + `Reply-To` rules, **ProDISCOVER** (monitors 14+ typo/homoglyph categories for takedowns), and **ProPATROL** (one-click Outlook/Gmail reporting + inbox cleanup).

### Q16. What is Dangling DNS, and why is it in ASM?
- **What happens:** A subdomain like `promo.acme.com` has a `CNAME` pointing to a deleted cloud resource (Azure/Heroku/S3).
- **The danger:** `dig` returns **`NXDOMAIN`** on that target—so a hacker can re-register that exact cloud name and **hijack `promo.acme.com`** for phishing.
- **ProDMARC fix:** **ProDMARC Dangling DNS** + **ASM Check** continuously scan subdomains and score risk so orphaned CNAMEs are deleted fast.

### Q17. How do you debug an internal Root CA or bad TLS cert on SMTP/MTA-STS?
- **Rule:** Public mail servers only trust **public CAs**—never internal Root CAs.
- **SMTP check:** `openssl s_client -starttls smtp -connect mail.domain.com:25 -showcerts`
- **MTA-STS check:** `openssl s_client -connect mta-sts.domain.com:443 -servername mta-sts.domain.com`
- **My background:** From deploying internal Root CAs and debugging Squid SSL-Bump/Caddy TLS, I quickly spot self-signed certs, missing intermediates, expiry, or wrong SANs.

---

## 4. Customer Support & Engineering Escalations

### Q18. How do you explain DMARC `p=reject` to a non-technical CFO?
- **Skip RFC jargon** and use the **Passport Control** story:
  - *"Spam filters check **incoming** mail to staff. DMARC is **passport control** for **outgoing** mail using our brand name."*
  - *"`p=none` only logs who uses our name."*
  - *"`p=reject` tells Gmail and Outlook to block anyone without a verified passport—stopping scammers from impersonating our finance team."*

### Q19. A client says: "We turned on DMARC and our invoices are bouncing!" What do you do?
- **1. Calm & collect evidence:** Acknowledge business impact and ask for **1 sample bounced header**.
- **2. Restore mail first:** If revenue/OTP emails are actively dropping, temporarily roll back from `p=reject`/`quarantine` to **`p=none`** (keep `rua=` on!).
- **3. Find root cause:** Check ProDMARC `rua` + `dig` for unaligned billing vendor, SPF >10 lookup `PermError`, or DNS typo.
- **4. Fix & re-enforce:** Fix alignment, verify passes, then step back to `p=quarantine` → `p=reject`.

### Q20. What do you put in a clean Engineering escalation ticket?
- **1. Who & When:** Tenant/domain name + exact UTC timestamp.
- **2. Email Proof:** Full `.eml` / headers (`Authentication-Results`, DKIM `d=` & `s=`) + `rua` XML snippet + UI screenshot.
- **3. Live CLI Proof:** `dig` + `openssl` outputs + **Record Change Timeline** check.
- **4. Already Ruled Out:** Confirmed DNS propagation, SPF ≤10 lookups, no Cloudflare proxy, no body footer edit.

---

## 5. Progist.net & ProDMARC Product Alignment (Q21–Q25)

### Q21. What do you know about Progist Solutions?
- **Founded:** May **2017** by security practitioners; **NASSCOM EMERGE 50** winner.
- **Scale:** **60+ security professionals** protecting **750+ enterprise brands** (top Indian banks, stock exchanges, insurers, regulators, conglomerates, IITs/IISc).
- **ProDMARC impact:** **150B+ emails monitored**, **250M+ suspicious emails blocked**, **11,000+ domains protected**.

### Q22. Walk through ProDMARC's 7-stage customer lifecycle.
1. **01 Discover:** Find all sending IPs/services under `p=none`.
2. **02 Analyze:** Parse `RUA`/`RUF` reports into clear pass/fail views.
3. **03 Align:** Fix SPF/DKIM using automated recommendations, **SPF Flattening/Macros**, and **Single-Click Diagnostics**.
4. **04 Enforce:** Ramp `p=none` → `p=quarantine` (`pct=`) → `p=reject`.
5. **05 Defend:** Threat alerts, geo-analytics, and **Record Change Timeline**.
6. **06 Reputation:** **DNSBL monitoring** & **Sender Risk Score** before mail bounces.
7. **07 Extend:** **Dangling DNS**, **ASM Check**, **TLS-RPT**, and **ProBIMI**.

### Q23. Once a customer reaches `p=reject`, what comes next?
- **1. Extend coverage:** Enable **TLS-RPT**, **ProDMARC Dangling DNS**, and **ASM Check**.
- **2. Brand trust:** Deploy **ProBIMI** (`SVG Tiny PS` + VMC hosted on Azure) for inbox logos.
- **3. Beyond DMARC:** Position **ProDISCOVER** (lookalike domains), **ProPHISH** (simulations), and **ProPATROL** (one-click reporting add-in).

### Q24. How do you use Progist's Free Tools (`progist.net/free-tools`)?
- **Available tools:** DMARC Lookup, SPF Lookup, DKIM Lookup, BIMI Lookup, DMARC Generator, Domain Health Lookup, Header Analyzer.
- **On client calls:** Share screen with browser tools so non-technical clients *see* the issue visually.
- **Behind the scenes:** Double-check live propagation, PTR/RBLs, and TLS certs via `dig` and `openssl`.

### Q25. Why are Indian BFSI clients extra sensitive during DMARC rollout?
- **High stakes:** Banks, exchanges, and insurers send time-critical OTPs, statements, and trade alerts across many vendors.
- **My background:** From supporting **SBI & JPMorgan Chase** baselines at Kanishka Software, I know SLA drops hit trust immediately.
- **Our approach:** Strict **Discover/Analyze** inventory on `p=none`, clean **DNSBL Reputation**, and gradual `pct=` rollout before `p=reject`.

---

## 6. Your CV & Experience Deep-Dive (Q26–Q33)

### Q26. Walk me through your resume (45-second pitch).
- **Education:** Diploma (SIOT Kharghar) → B.E. Computer Engineering (CSMIT Panvel, 7.75 CGPA) → **M.Tech CSE (Cybersecurity) track**.
- **Cinépolis India (Apr–Aug 2025):** IT & Platform Support—Windows AD, DNS, DHCP, edge firewalls, VLANs.
- **Kanishka Software (Feb–May 2026):** Enterprise/banking SLA support (**JPMorgan Chase, General Mills, SBI**) using Event Viewer/system logs.
- **Integrated Infosec (May 2026–Present, Intern → Cyber Security Analyst):** Wazuh/OpenSearch SIEM, VAPT validations, FortiGate/SD-WAN, SEPM 14.3 runbook, and Dockerized **Postfix + OpenDKIM (RSA-256)** relay behind **non-SNAT FortiGate VIPs**.
- **Goal:** Bring my hands-on SMTP, DNS, TLS, and enterprise SLA skills to Progist's **ProDMARC Support** team.

### Q27. Explain your Postfix + OpenDKIM + Frappe Helpdesk project.
- **Problem:** 4 client Wazuh SIEMs + LibreNMS (54 WAN links) needed reliable centralized alerting.
- **Solution:** Built a Dockerized **Postfix + OpenDKIM (RSA-256)** relay feeding automated tickets into **Frappe Helpdesk**.
- **Key detail:** Used **non-SNAT FortiGate VIPs** so real source IPs stayed visible for ACLs, logs, and SPF/header checks.

### Q28. How did Kanishka Software prepare you for ProDMARC Support?
- Supported strict-SLA banking/enterprise clients (**JPMorgan Chase, General Mills, SBI**).
- Triaged OS, app, and network issues from **Event Viewer & system logs**.
- Wrote structured incident reports and escalated clean defect packets to engineering—the exact CSM/Support workflow at Progist.

### Q29. How do your internal Root CA, Squid SSL-Bump & Caddy skills help here?
- Taught me X.509 certificate chains, intermediates, SANs, and trust stores hands-on.
- Directly helps debug **SMTP STARTTLS** and **MTA-STS** cert errors using `openssl s_client` (like spotting an internal Root CA exposed on a public MX).

### Q30. How do VAPT validation and your SEPM 14.3 (200+ endpoints) runbook apply?
- **VAPT validation:** Checking exposed ports and live firewall rules mirrors verifying **Dangling DNS / ASM** exposures.
- **SEPM 14.3 migration (200+ endpoints):** Planning zero-downtime rollouts with pre-checks and rollback steps mirrors moving a client safely from `p=none` to `p=reject`.

### Q31. What did Wazuh/OpenSearch tuning and Wazuh SOC Copilot teach you?
- **Tuning:** Grew OpenSearch heap (4 GB → 8 GB, 3 → 1 shard/day across 631 shards) and built noise-suppression XML rules—just like separating real spoofing from noisy unaligned senders in DMARC `rua`.
- **Automation:** Built Python 3.12 / FastAPI **Wazuh SOC Copilot** (`pytest`-tested), keeping my scripting and API debugging sharp.

### Q32. How does Active Directory DNS & FortiGate networking help with DMARC?
- Managed internal AD DNS/DHCP, VLANs, and BGP/SD-WAN routing.
- Helps catch **split-horizon DNS** traps fast—when a client edits SPF/DMARC on *internal* AD DNS instead of *public* Cloudflare/GoDaddy DNS.

### Q33. Why shift from a broad Cyber Security Analyst role to ProDMARC Support?
- I want deep ownership in **email & brand security**—still the #1 phishing/BEC entry point.
- My Postfix, OpenDKIM, DNS, TLS, and banking-support experience aligns 100% with ProDMARC from day one.

---

## 7. Personal, Behavioral & HR Questions (Q34–Q40)

### Q34. Why Progist Solutions LLP?
- Practitioner-built cybersecurity product leader since **2017** (**750+ enterprise/BFSI brands**).
- Full ecosystem (**ProDMARC, ProBIMI, ProDISCOVER, ProPATROL**) where Support solves real security problems.
- Thane location fits my Navi Mumbai commute for a long-term on-site role.

### Q35. Why did you have 3 roles across 2025–2026? Will you stay long-term?
- **Intentional upward steps into cybersecurity:**
  1. **Cinépolis (Apr–Aug 2025):** First IT/AD/firewall role right as I finished B.E. (Jun 2025).
  2. **Kanishka Software (Feb–May 2026):** Moved into enterprise/banking SLA support.
  3. **Integrated Infosec (May 2026–Present):** Pivoted into core cybersecurity (Intern → full-time Analyst).
- **Now:** Ready for a **long-term product-company career home** at Progist.

### Q36. Will your M.Tech CSE (Cybersecurity) track clash with a General Day Shift?
- **No conflict:** Study and coursework stay strictly on evenings/weekends.
- **Benefit:** Weekday **General Day Shift** and client SLAs come first, while M.Tech keeps my security fundamentals sharp.

### Q37. What are your main strengths and one area you're improving?
- **Strength:** Calm root-cause debugging across Linux, DNS, firewalls, and logs + clear SOPs/MIS reporting.
- **Improving:** Early on I gave overly technical explanations to non-technical users—now I lead with **business impact and simple analogies** (honestly practiced through Kanishka client calls and executive MIS decks).

### Q38. Describe a high-pressure SLA situation you handled well.
- At **Kanishka Software**, a banking/enterprise connectivity + app issue risked an SLA breach.
- **Action:** Acknowledged urgency first, pulled Event Viewer/system logs to isolate the failing dependency, restored service fast, and documented a repeatable fix for the team.

### Q39. Are you okay with Thane WFO (General Day Shift) and what is your salary expectation?
- **Commute:** Living in **Navi Mumbai/Panvel**, Lodha iThink Techno Campus in Thane is a convenient daily commute for General Day Shift.
- **Compensation:** Open and aligned with Progist's standard range for a 1–2 yr Cyber Security Consultant with hands-on Postfix/SOC/banking support experience.

### Q40. Do you have any questions for the interviewer? (Pick 2)
1. *"When onboarding a large BFSI client with many 3rd-party senders, what DNS or alignment issue comes up most often?"*
2. *"How does ProDMARC Support work with Engineering on ProDISCOVER, Dangling DNS, and product feedback?"*
3. *"What makes a Cyber Security Consultant stand out in their first 90 days on your team?"*
