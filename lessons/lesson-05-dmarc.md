# Lesson 5: DMARC — The Security Guard Who Connects Everything

> **Big Idea in 1 Line:** **DMARC** is the security guard who makes sure the **visible `From:`** address you see actually matches **SPF** or **DKIM**—and tells Gmail what to do with fakes!

---

## 1. The Gap Before DMARC (Why We Needed It)

Suppose a hacker owns `evil.ru`:
- Hacker sets up **SPF** for `evil.ru` -> **SPF PASS!**
- Hacker signs with **DKIM** for `evil.ru` -> **DKIM PASS!**
- Inside the letter, hacker writes: **`From: ceo@hdfcbank.com`**!

Before DMARC, Gmail said *"Oh, SPF and DKIM both passed!"* and delivered the fake HDFC Bank email!

**DMARC fixes this with ONE rule called Alignment.**

---

## 2. Alignment (Matching the Visible `From:`)

DMARC looks at the **visible `From:`** (`RFC 5322.From`) that humans see on screen, and asks:
> *"Does this `From:` domain match **EITHER** the SPF `Return-Path` domain **OR** the DKIM `d=` domain?"*

```text
                [Visible From: @acme.in]  <--- What the human sees!
                       /          \
         Matches?     /            \     Matches?
                     v              v
          [SPF Return-Path]  OR  [DKIM d= Domain]
          (e.g. @acme.in)        (e.g. d=acme.in)

   If EITHER side passes AND matches From:  --->  DMARC PASS!
   If NEITHER matches                       --->  DMARC FAIL!
```

*(Why **OR** instead of AND? Because forwarding often breaks SPF while DKIM still passes! So DMARC only needs one aligned pass.)*

### Relaxed vs Strict Alignment
- **Relaxed (`aspf=r; adkim=r`, Default):** Same main company domain is enough!
  - `From: billing@acme.in` + `d=mail.acme.in` -> **PASS!**
- **Strict (`aspf=s; adkim=s`):** Must be an **exact** word-for-word match.
  - `From: billing@acme.in` + `d=mail.acme.in` -> **FAIL!**

---

## 3. Reading a Real DMARC DNS Record (`_dmarc.acme.in`)

```text
v=DMARC1; p=quarantine; pct=50; rua=mailto:dmarc@prodmarc.in; ruf=mailto:forensic@prodmarc.in; aspf=r; adkim=r
```

| Tag | Plain Meaning |
|---|---|
| `v=DMARC1` | Protocol version (must come first) |
| **`p=none`** | **Watch only:** Do not block anything, just send reports. |
| **`p=quarantine`** | **Spam folder:** Send failing emails to Spam/Junk. |
| **`p=reject`** | **Block at door:** Completely refuse failing emails (`550 5.7.x` bounce). |
| **`pct=50`** | Apply strict rule to 50% of failing emails (safe gradual rollout!). *(Careful: `p=reject; pct=10` quarantines the other 90%!)* |
| **`rua=`** | Where to send daily **summary reports** |
| **`ruf=`** | Where to send individual **failure samples** |

---

## 4. `rua` vs `ruf` Reports (Very Important for ProDMARC!)

1. **`rua` (Aggregate Reports):**
   - Daily **XML** attendance sheet sent by Gmail/Outlook to ProDMARC.
   - Shows: *"IP `1.2.3.4` sent 5,000 emails as your domain—4,990 passed, 10 failed."*
   - Contains **NO private email text**. This is the **backbone of ProDMARC dashboards**!

2. **`ruf` (Forensic Reports):**
   - Sent immediately when one email fails, including headers/body snippets.
   - Because of privacy laws (**GDPR**), big companies like **Gmail and Microsoft do NOT send `ruf` reports**.

---

## Watch / Search on YouTube
- `"DMARC Explained Simply with Analogy"`
- `"DMARC Alignment Relaxed vs Strict"`

## Quick Check (Tap to Reveal Answer)

A company sets `p=none; rua=mailto:dmarc@prodmarc.in`. A hacker sends a fake email pretending to be their CEO. Will Gmail block it?

<details>
<summary>Reveal Answer</summary>

**No!** `p=none` is **monitor-only** mode. Gmail logs the failure in the daily `rua` report to ProDMARC, but still delivers the email. You only stop spoofing once you move to **`p=quarantine`** or **`p=reject`**.

</details>
