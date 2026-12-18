# Lesson 9: Customer Support, CFO Pitches & Engineering Escalations

> **Big Idea in 1 Line:** As a **ProDMARC Consultant**, half your job is technical triage—and the other half is **keeping calm, explaining simply to executives, and protecting live business emails!**

---

## 1. Explaining DMARC to a Non-Technical CFO (Zero Jargon!)

Never talk about `RFC 5321`, `bh=`, or `TXT` records to a CFO! Use the **Passport Control Analogy**:

> *"Think of our spam filter as the security guard checking **incoming** mail to our employees. **DMARC** protects **outgoing** mail with our company name—like passport control for our brand.*  
> - *Right now (`p=none`), we are just logging who uses our name.*  
> - *Moving to `p=reject` tells Gmail and Outlook to block fraudsters pretending to be our finance team.*  
> - *`MTA-STS` puts our emails in an armored encrypted truck, and `BIMI` puts our verified brand logo right in the customer's inbox."*

---

## 2. Emergency Playbook: "We Turned On DMARC and Invoices Are Bouncing!"

Suppose an angry bank client calls on Monday morning saying customer OTPs or invoices are going to Spam/bouncing.

### Step-by-Step Calm Response:
1. **Acknowledge & Grab 1 Sample:**
   - *"I understand this impacts live customer emails—let's restore delivery right away. Please send me one bounced email header or the sender domain."*
2. **Protect Delivery First (Safe Rollback):**
   - If revenue/OTP mail is actively dropping and cannot be fixed in 10 minutes, immediately step the DMARC record back from **`p=reject` / `p=quarantine` -> `p=none`** (or lower `pct=10`), **keeping `rua=` active**.
   - Delivery recovers as soon as DNS TTL expires!
3. **Find & Fix the Root Cause:**
   - Check ProDMARC **`rua` reports** and run `dig` to see *why* the invoice server failed:
     - Did they forget to add the billing vendor's **DKIM** or **SPF**?
     - Did they cross **10 SPF DNS lookups** (`PermError`)?
     - Did they hit a DNS panel typo (Cloudflare proxy / doubled domain)?
4. **Verify & Re-Enforce:**
   - Confirm passes in `rua` reports, then step back up safely: `p=none` -> `p=quarantine (pct=10..100)` -> `p=reject`.

---

## 3. Writing a Clean Engineering / Product Escalation Packet

Never send Engineering a vague ticket like *"Customer says ProDMARC is broken."*
Always attach this **5-point Escalation Packet**:

```text
1. Tenant / Domain + Exact UTC Time:
   acme.in | 2026-12-22 04:15 UTC

2. Sample Evidence:
   Full raw headers (.eml) showing Authentication-Results & DKIM (d=, s=)

3. Live CLI Proof (dig & openssl):
   - dig +short TXT _dmarc.acme.in
   - dig +short TXT s1._domainkey.acme.in
   - openssl s_client output (if TLS/MTA-STS issue)

4. ProDMARC Data:
   UI screenshot + matching `rua` XML snippet

5. What I Already Ruled Out:
   Confirmed DNS propagated, SPF <= 10 lookups, no Cloudflare proxy on DKIM CNAME.
```

---

## Watch / Search on YouTube
- `"How to Explain DMARC to Executives"`
- `"Customer Escalation Management IT Support Tips"`

## Quick Check (Tap to Reveal Answer)

A client switched to `p=reject` an hour ago, and now their payroll/invoice emails from a 3rd-party app are bouncing. What is your **first priority** on the call?

<details>
<summary>Reveal Answer</summary>

**Restore business mail delivery immediately** by advising a temporary rollback to **`p=none`** (while keeping `rua=` reports enabled) and collecting one sample header/bounce—then fix the 3rd-party app's SPF/DKIM alignment before re-enforcing.

</details>
