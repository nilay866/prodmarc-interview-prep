# ProDMARC Cyber Security Consultant — 20-Question Rapid-Fire Q&A Bank

**Target Role:** Cyber Security Consultant – ProDMARC Support (Progist Solutions LLP, Thane)  
**Format:** 30-second spoken answers (~65–85 words each). Crisp, empirical, grounded in Nilay's real Postfix/OpenDKIM, non-SNAT FortiGate VIP, SEPM/Wazuh runbook, and enterprise support experience.

---

## 1. Email Authentication Protocols (SPF, DKIM, DMARC, BIMI, MTA-STS, TLS-RPT)

### Q1. Walk me through how SPF, DKIM, and DMARC work together.
> **30s Answer:** "SPF validates whether the sending server's IP is authorized in the domain's DNS TXT record against the `Return-Path` (RFC 5321.MailFrom). DKIM uses asymmetric cryptography—the sender signs headers and body with a private key, and the receiver verifies it via the selector's public key in DNS. DMARC ties both to the visible `From` header (RFC 5322.From) through alignment—requiring either SPF or DKIM to pass *and* align—and tells the receiver what to do on failure (`none`, `quarantine`, `reject`) while sending `rua`/`ruf` reports."

### Q2. What is the SPF 10-DNS-lookup limit, and what happens if a domain exceeds it?
> **30s Answer:** "Per RFC 7208, evaluating an SPF record allows at most 10 mechanisms that trigger DNS lookups—`include`, `a`, `mx`, `ptr`, `exists`, and `redirect`—including nested lookups inside `include`s. Mechanisms like `ip4`, `ip6`, and `all` cost zero lookups. Exceeding 10 causes an `SPF PermError`, which receivers treat as an SPF failure. In ProDMARC's **Align** stage, we resolve this by removing unused vendors, replacing `a`/`mx` with `ip4` CIDRs, using **SPF Flattening** or **SPF Macros**, or isolating senders on subdomains."

### Q3. Why is `~all` (SoftFail) often preferred over `-all` (Fail) once DMARC is enforced?
> **30s Answer:** "With `-all`, some legacy gateways reject on SPF failure alone before even checking DKIM or DMARC. If a legitimate email is forwarded, forwarding breaks SPF because the forwarder's IP isn't in the original sender's SPF record—even though DKIM still passes. Using `~all` lets DMARC make the final policy decision based on DKIM alignment, preventing false-positive drops on forwarded mail while DMARC `p=reject` still blocks unaligned spoofing."

### Q4. Explain DKIM signing, selectors, and canonicalization.
> **30s Answer:** "In my production Dockerized Postfix + OpenDKIM setup, we signed outbound alerts using RSA-256 (`rsa-sha256`). A selector (like `s1._domainkey.domain.com`) lets a domain host multiple active public keys for different senders or zero-downtime key rotation. Canonicalization (`relaxed/relaxed` vs `simple/simple`) defines how whitespace and header folding are normalized before hashing—`relaxed/relaxed` tolerates minor transit whitespace changes so intermediate MTAs don't break the `bh=` body hash."

### Q5. What is DMARC alignment (Relaxed vs Strict) for both SPF and DKIM?
> **30s Answer:** "Alignment compares the visible `From:` domain against the `Return-Path` domain (for SPF) and the `d=` domain in `DKIM-Signature` (for DKIM). In relaxed mode (`aspf=r; adkim=r`, the default), organizational domains must match—so `mail.company.com` aligns with `company.com`. In strict mode (`aspf=s; adkim=s`), they must match exactly. We typically keep relaxed alignment during onboarding so subdomains for marketing or ticketing don't break DMARC."

### Q6. How do you safely move a customer from `p=none` to `p=reject`?
> **30s Answer:** "I follow ProDMARC's guided lifecycle—**Discover → Analyze → Align → Enforce**—just like a structured production migration (similar to my 200+ endpoint SEPM 14.3 migration runbook). First, deploy `p=none` with `rua=` to **Discover** every legitimate and unknown sender. Second, **Analyze** RUA/RUF reports and **Align** SPF/DKIM using automated fix recommendations, SPF flattening, and single-click diagnostics. Third, **Enforce** gradually (`p=quarantine; pct=25` → `pct=100`) while checking Record Change Timeline and DNSBL **Reputation**, then cut over to `p=reject`."

### Q7. What is the difference between `rua` and `ruf` DMARC reports, and why do many providers restrict `ruf`?
> **30s Answer:** "`rua` (Aggregate) reports are daily XML summaries of IP volumes, SPF/DKIM pass/fail counts, and alignment—they contain no email content and are the backbone of ProDMARC dashboards. `ruf` (Forensic) reports are real-time failure samples containing message headers and sometimes body snippets. Major mailbox providers like Gmail and Microsoft rarely send `ruf` due to PII and privacy regulations (GDPR), so we rely on `rua` for trend analysis and `ruf` only where supported."

### Q8. What is BIMI, and what are its exact prerequisites?
> **30s Answer:** "BIMI displays a verified brand logo next to emails in Gmail and Apple Mail, and Progist supports it end-to-end via **ProBIMI**. It has four requirements: first, DMARC enforcement at `p=quarantine; pct=100` or `p=reject` (`p=none` is ineligible); second, a square, solid-background logo converted to **SVG Tiny PS** (≤32 KB, no scripts); third, a **VMC** (Verified Mark Certificate) or **CMC** proving trademark ownership; and fourth, publishing `default._bimi.<domain>` TXT pointing to the HTTPS-hosted SVG and `.pem` certificate (which **ProBIMI** hosts on Microsoft Azure)."

### Q9. How do MTA-STS and TLS-RPT complement DMARC?
> **30s Answer:** "DMARC authenticates the sender, whereas MTA-STS enforces encryption in transit against SMTP downgrade and MITM attacks. The domain publishes `_mta-sts.<domain>` in DNS and a policy file at `https://mta-sts.<domain>/.well-known/mta-sts.txt` (`testing` or `enforce`) listing valid MX hostnames. TLS-RPT (`_smtp._tls.<domain>`) instructs sending MTAs to send daily JSON reports of TLS negotiation successes and failures—giving visibility before flipping MTA-STS to `enforce`."

---

## 2. Email Architecture, Headers, SMTP & Deliverability Triage

### Q10. When triaging a raw email header, what is the exact order of checks you run?
> **30s Answer:** "First, I read `Received:` headers bottom-to-top to trace the true originating IP and check for unexpected hops or relay delays. Second, I inspect `Authentication-Results` for SPF, DKIM, and DMARC verdicts and check if `ARC` headers exist for forwarded mail. Third, I compare `From:`, `Return-Path`, `Reply-To`, and `Message-ID` domains for spoofing or BEC indicators. Finally, I verify the live DNS records with `dig` to confirm whether the failure is DNS-side or server-side."

### Q11. Tell me about a real SMTP/relay issue you solved and how it applies to ProDMARC support.
> **30s Answer:** "At Integrated Infosec, I consolidated 4 distributed Wazuh SIEMs and LibreNMS into a Dockerized Postfix + OpenDKIM (RSA-256) relay feeding Frappe Helpdesk. A key design detail was placing the relay behind **non-SNAT FortiGate VIPs** so the real source IPs were preserved for access control and audit logs rather than masked by the firewall's interface IP. That taught me directly how NAT/VIP misconfigurations skew SPF checks and `Received` headers."

### Q12. A customer's legitimate email bounced with `550 5.7.1` or `421 4.7.0`. How do you triage 4xx vs 5xx?
> **30s Answer:** "4xx codes (like `421 4.7.0`) are temporary deferrals—often rate-limiting, greylisting, or transient DNS/TLS issues; the MTA retries. 5xx codes (like `550 5.7.1`) are permanent rejections—policy blocks, DMARC `p=reject`, missing PTR/FCrDNS, or RBL/DNSBL blacklisting. In ProDMARC's **Reputation** module we also watch **DNSBL Monitoring & Sender Risk Score** proactively, and during live triage I inspect the DSN diagnostic text, test PTR/FCrDNS, check Spamhaus/Barracuda, and verify `HELO` and TLS."

### Q13. How does email forwarding break SPF, and how does ARC help?
> **30s Answer:** "When Mailbox A forwards a message to Mailbox B without rewriting `Return-Path` (SRS), Mailbox B sees Mailbox A's IP instead of the original sender's IP, so SPF fails. If Mailbox A preserves the body and headers, DKIM still passes and saves DMARC. If Mailbox A modifies the subject or footer (like a mailing list), DKIM breaks too. **ARC (Authenticated Received Chain)** lets the forwarder cryptographically sign the original `Authentication-Results` so Mailbox B can trust the prior pass."

---

## 3. DNS Management, Threats (BEC/Spoofing), Dangling DNS & ASM

### Q14. What common DNS panel mistakes do customers make when configuring SPF/DKIM/DMARC?
> **30s Answer:** "Four classic mistakes: first, publishing two separate `v=spf1` TXT records instead of merging them—which causes an immediate `SPF PermError`. Second, entering `_dmarc.example.com` in a panel that auto-appends `.example.com`, creating `_dmarc.example.com.example.com`. Third, enabling Cloudflare's orange-cloud proxy on CNAMEs used for DKIM delegation or `mta-sts` when DNS-only is required. Fourth, pasting a 2048-bit DKIM key without splitting >255-character strings properly."

### Q15. How do you distinguish BEC / Display-Name Spoofing from direct domain spoofing?
> **30s Answer:** "Direct domain spoofing fakes the actual `From:` domain (`ceo@company.com`), which **ProDMARC** stops at `p=reject`. BEC often uses **display-name spoofing** (`"CEO Name" <attacker@gmail.com>`) or **lookalike/cousin domains** (`acrne.com`, homoglyphs, typosquats, combosquats like `acme-login.com`), where the attacker's own domain passes DMARC! To catch those, Progist pairs **ProDMARC** with **ProDISCOVER** (monitoring 14+ lookalike categories globally with WHOIS/screenshots) and **ProPATROL** (one-click Outlook/Gmail reporting + automated header/URL analysis)."

### Q16. What is Dangling DNS, and why is it part of Attack Surface Monitoring (ASM)?
> **30s Answer:** "Dangling DNS happens when an active DNS record—usually a `CNAME` like `promo.acme.com` pointing to a deleted cloud app or SaaS endpoint—returns `NXDOMAIN` on the target, allowing an attacker to claim that endpoint and hijack the customer's subdomain. In ProDMARC's **Extend** stage, **ProDMARC Dangling DNS** and **ASM Check** continuously scan subdomains and assign a domain risk score so orphaned records are removed before subdomain takeover occurs."

### Q17. A customer's internal Root CA or custom TLS certificate is causing SMTP/MTA-STS failures. How do you check it?
> **30s Answer:** "Public MTAs only trust publicly trusted CAs—not internal Root CAs. Using `openssl s_client -starttls smtp -connect mail.domain.com:25 -showcerts` for SMTP, or `openssl s_client -connect mta-sts.domain.com:443 -servername mta-sts.domain.com` for MTA-STS, I inspect the full chain, SANs, and expiry. Having deployed internal Root CAs and debugged Squid SSL-Bump/Caddy TLS at Integrated Infosec, I immediately spot missing intermediates, hostname mismatches, or self-signed certs."

---

## 4. Customer Support, Executive Communication & Engineering Escalations

### Q18. How do you explain DMARC `p=reject` to a non-technical CFO or Marketing Director?
> **30s Answer:** "I avoid RFC jargon and use a passport analogy: 'Think of DMARC as passport control for your company's brand. Right now (`p=none`), we're only logging who enters using your name. Moving to `p=reject` tells Gmail and Outlook to turn away anyone without a verified cryptographic passport—blocking fraudsters from impersonating your finance team or invoicing your clients, without affecting legitimate mail once our vendor checklist is complete.'"

### Q19. An enterprise client escalates angrily: "We turned on DMARC and our invoices are bouncing!" What do you do?
> **30s Answer:** "First, acknowledge the business impact and ask for one sample bounce/header immediately. Second, check ProDMARC `rua` data and run `dig` to see if it's an unaligned billing vendor, an SPF >10 lookup `PermError`, or a broken DKIM key. Third, if revenue-critical mail is actively dropping, recommend an immediate temporary rollback from `p=reject`/`quarantine` to `p=none` (or lowering `pct`) to restore delivery, then fix alignment and re-enforce."

### Q20. What do you include when escalating a bug or platform issue to ProDMARC Engineering/Product?
> **30s Answer:** "At Kanishka Software and Integrated Infosec, I learned engineers hate vague tickets. My escalation packet always includes: tenant/domain name, exact UTC timestamp, raw `.eml` or full headers, `dig` + `openssl` outputs proving live DNS/TLS state, the ProDMARC UI/API screenshot, **Record Change Timeline** check, `rua` XML snippet, steps to reproduce, and what I already ruled out (e.g., DNS propagation, SPF PermError, or Cloudflare proxy)."

---

## 5. Progist.net & ProDMARC Platform Alignment (Q21–Q25)

### Q21. What do you know about Progist Solutions and why do you want to join the ProDMARC team?
> **30s Answer:** "Progist was founded in 2017 by security practitioners and has grown into a 60+ person team protecting 750+ enterprise brands—including major Indian banks, stock exchanges, insurers, and regulators—with 11,000+ domains on ProDMARC. Having built production Postfix + OpenDKIM relays and supported banking clients like SBI and JPMorgan Chase at Kanishka Software, ProDMARC Support lets me combine my Linux/DNS/SMTP troubleshooting skills with direct enterprise Customer Success."

### Q22. Walk me through ProDMARC's end-to-end customer journey from onboarding to full value.
> **30s Answer:** "On `progist.net`, ProDMARC follows a 7-stage lifecycle: **Discover** all sending IPs under `p=none`; **Analyze** RUA/RUF reports; **Align** SPF and DKIM using automated fix recommendations, SPF flattening/macros, and single-click diagnostics; **Enforce** safely from `p=quarantine` (`pct` ramp) to `p=reject`; **Defend** with threat alerts, geo-analytics, and Record Change Timeline; monitor **Reputation** via DNSBL checks; and **Extend** with Dangling DNS, ASM Check, TLS-RPT, and **ProBIMI**."

### Q23. A customer is already at DMARC `p=reject` on ProDMARC—what should we position or check next?
> **30s Answer:** "First, verify **TLS-RPT**, **ProDMARC Dangling DNS**, and **ASM Check** in the Extend stage so subdomains and encryption in transit are covered. Second, position **ProBIMI** (SVG Tiny PS + VMC hosted on Azure) to turn `p=reject` into a visible brand logo in customer inboxes. Third, for threats DMARC can't block—like lookalike domains or employee clicks—highlight **ProDISCOVER** (14+ lookalike categories), **ProPHISH** (simulations), and **ProPATROL** (one-click reporting)."

### Q24. What are Progist's free diagnostic tools, and how do you use them alongside CLI checks?
> **30s Answer:** "On `progist.net/free-tools`, Progist provides **DMARC Lookup**, **SPF Lookup**, **DKIM Lookup**, **BIMI Lookup**, **DMARC Generator**, **Domain Health Lookup**, and **Header Analyzer**. During live customer calls, these browser tools let me visually walk a non-technical stakeholder through syntax errors or header hops on screen, while I cross-verify live authoritative propagation, DNSBL status, and STARTTLS chains using `dig` and `openssl s_client`."

### Q25. Why are Indian BFSI clients (banks, exchanges, insurers) especially sensitive during DMARC onboarding?
> **30s Answer:** "From supporting banking environments at Kanishka Software and auditing compliance at Integrated Infosec, I know BFSI clients send high-volume transactional OTPs, statements, and trade alerts across multiple third-party gateways—so any false-positive drop hits customer trust and regulatory SLAs immediately. That's why we strictly inventory every source in ProDMARC's **Discover/Analyze** stage under `p=none`, keep **DNSBL Reputation** clean, and ramp `pct=` carefully before `p=reject`."
