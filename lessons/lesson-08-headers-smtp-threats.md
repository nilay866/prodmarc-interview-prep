# Lesson 8: Reading Email Headers, Bounce Errors & Real Threats

> **Big Idea in 1 Line:** Raw email headers are like **passport stamps**—read them from **bottom to top** to find the true sender, why a mail bounced, or if a hacker is impersonating your brand.

---

## 1. How to Read Raw Email Headers (Bottom to Top!)

Every time an email passes through a server, that server stamps a **`Received:`** line at the **TOP** of the file.
So:
- **TOP `Received:`** = Last server (Your inbox, most trusted!).
- **BOTTOM `Received:`** = First server (Where the email actually started!).

```text
Authentication-Results: mx.google.com;
       spf=fail (sender IP is 185.220.101.44) smtp.mailfrom=ceo@acme.in;
       dkim=none;
       dmarc=fail (p=NONE) header.from=acme.in
Received: from gw.acme.in by mx.google.com ...        <-- TOP (Last hop)
Received: from [185.220.101.44] by gw.acme.in ...     <-- BOTTOM (True attacker IP!)
From: "Rajesh CEO" <ceo@acme.in>
Reply-To: "Rajesh CEO" <rajesh.exec@gmail.com>        <-- TRAP! Replies go to Gmail!
Message-ID: <9928174@unknownhost.ru>                  <-- Domain reveals real sender!
```

### 4 Header Fields You Always Check:
1. **`Received:` (Bottom -> Top):** Finds the real originating IP.
2. **`Authentication-Results:`** Shows Gmail/Outlook's final verdict (`spf=`, `dkim=`, `dmarc=`, `arc=`).
3. **`Reply-To:`** Does clicking "Reply" send money/data to a weird `@gmail.com` address?
4. **`Message-ID:`** Unique ID stamped by the sending server—often exposes a sketchy domain like `@unknownhost.ru`.

---

## 2. Bounce Codes (`4xx` vs `5xx`) & Firewall NAT/VIPs

When email fails, the server returns a 3-digit **SMTP bounce code**:
- **`4xx` (e.g., `421 4.7.0`) = Temporary Delay ("Try again later"):**
  - Often caused by rate-limiting, **greylisting** (temporarily rejecting unknown servers to see if they retry properly), or a temporary DNS glitch (`TempError`).
- **`5xx` (e.g., `550 5.7.1`) = Permanent Block ("Never coming through"):**
  - Blocked by DMARC `p=reject`, missing reverse DNS (`PTR`), or IP listed on a **Blacklist/RBL** (like Spamhaus).

### Firewall Tip (`NAT` / `SNAT` vs Non-SNAT VIP):
- If a firewall runs **SNAT** (*Source NAT*) on email traffic, it replaces the sender's real IP with the firewall's own IP—hiding the true source in `Received:` headers and breaking SPF checks!
- Using a **non-SNAT VIP** preserves the real source IP so logs, ACLs, and SPF stay accurate.

---

## 3. Threats DMARC Stops vs Threats DMARC Cannot Stop

| Attack Type | Example | Does DMARC `p=reject` Stop It? | How We Catch It |
|---|---|---|---|
| **Direct Domain Spoofing** | `From: ceo@acme.in` from hacker IP | **YES** | DMARC `p=reject` blocks it |
| **BEC Display-Name Spoof** | `From: "CEO Name" <evil@gmail.com>` | **NO** (`gmail.com` passes its own DMARC!) | Email gateway impersonation rules + `Reply-To` check |
| **Lookalike / Cousin Domain** | `From: ceo@acrne.in` (`rn` looks like `m`) | **NO** (`acrne.in` passes its own DMARC!) | **ASM** (Attack Surface Monitoring) + takedowns |

### Dangling DNS (Huge ASM Risk!)
Suppose `promo.acme.in` has a **`CNAME`** pointing to an old Azure site `acme-promo.azurewebsites.net`.
Later, the team deletes the Azure site, **but forgets to delete the CNAME in DNS!**
Now `dig` returns **`NXDOMAIN`** on that target.
A hacker can register `acme-promo.azurewebsites.net` on Azure and **take over `promo.acme.in`** to host phishing pages!
- **Fix:** Delete orphaned CNAMEs returning `NXDOMAIN` immediately.

---

## 4. Checking TLS Certificate Errors with `openssl`

If an email server uses a self-signed or **internal Root CA** certificate (instead of a public CA like Let's Encrypt/DigiCert), external servers won't trust it—breaking **MTA-STS**.
Run this command to inspect the certificate chain, expiry, and hostname (`SAN`):
```bash
openssl s_client -starttls smtp -connect mail.acme.in:25 -servername mail.acme.in -showcerts
```
Look at `Verify return code: 0 (ok)` at the bottom. If it says `19 (self-signed certificate in certificate chain)` or expired, replace it with a publicly trusted CA cert!

---

## Watch / Search on YouTube
- `"How to Read Email Headers for Phishing"`
- `"Subdomain Takeover Dangling DNS Explained"`

## Quick Check (Tap to Reveal Answer)

A company has `p=reject` on `acme.in`, yet their CFO received a phishing email saying `From: "CEO Rajesh" <rajesh.ceo.199@gmail.com>`. Why didn't DMARC stop it?

<details>
<summary>Reveal Answer</summary>

Because DMARC only checks the **domain after `@`** (`gmail.com`). Since the email genuinely came from `gmail.com`, it passed Gmail's own SPF, DKIM, and DMARC! This is **Display-Name BEC**, which must be stopped by gateway anti-impersonation policies and user alerts.

</details>
