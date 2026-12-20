# 3 Email Header & DNS Troubleshooting Labs (Point-by-Point)

Practice these 3 real support tickets step by step: **Read Headers → Run `dig`/`openssl` → Find Root Cause → Fix**.

---

## Lab 1: Invoices Failing DMARC (`SPF PermError` + `DKIM Body Hash Fail`)

### Problem
- Client `acme-fin.in` moved to **`p=quarantine; pct=100`** yesterday.
- Today, automated invoices from their billing relay are going to **Spam**.

### Key Header Clues
```text
Authentication-Results: mx.google.com;
  dkim=neutral (body hash did not verify) header.i=@acme-fin.in header.s=dkim2026;
  spf=permerror (too many DNS lookups) smtp.mailfrom=bounces@billing.acme-fin.in;
  dmarc=fail (p=QUARANTINE) header.from=acme-fin.in
Received: from gw-out02.sec-gateway.in [203.0.113.45] by mx.google.com ...
Received: from relay-01.acme-fin.in (10.20.4.18) by gw-out02.sec-gateway.in ...
DKIM-Signature: v=1; a=rsa-sha256; c=relaxed/simple; d=acme-fin.in; s=dkim2026; ...
From: "Acme Billing" <billing@acme-fin.in>
Return-Path: <bounces@billing.acme-fin.in>
```

### Terminal Checks
```bash
# 1. Check DMARC & SPF
dig +short TXT _dmarc.acme-fin.in
dig +short TXT billing.acme-fin.in

# 2. Check DKIM key & outbound server PTR/TLS
dig +short TXT dkim2026._domainkey.acme-fin.in
dig +short -x 203.0.113.45
openssl s_client -starttls smtp -connect gw-out02.sec-gateway.in:25 -servername gw-out02.sec-gateway.in </dev/null 2>/dev/null | openssl x509 -noout -subject -dates
```

### Root Cause (3 Points)
1. **SPF `PermError`:** `billing.acme-fin.in` has too many `include:` records (**>10 DNS lookups**).
2. **DKIM `bh=` mismatch:** `relay-01` signed with `c=relaxed/simple`, then `gw-out02` added a legal footer—changing the body!
3. **DMARC Fail:** Both SPF and DKIM failed, triggering `p=quarantine`.

### How to Fix (Step by Step)
1. **Restore mail fast (if needed):** Temporarily set DMARC back to `p=none` while fixing.
2. **Fix SPF:** Remove unused `include:`s, isolate billing to `ip4:203.0.113.45` (0 lookups), or use **ProDMARC SPF Flattening**.
3. **Fix DKIM:** Sign on the **final** hop (`gw-out02`) *after* adding footers, and use **`c=relaxed/relaxed`**.
4. **VIP/NAT Check:** Confirm no SNAT rule hides `203.0.113.45`.

---

## Lab 2: CEO Phish Under `p=none` vs Valid Forwarded Mail (`ARC`)

### Problem
- **Email A:** Fake CEO email (`ceo@acme-fin.in`) reached the CFO's inbox asking for a wire transfer.
- **Email B:** Real vendor email auto-forwarded by `partner.co.in` shows `spf=softfail`—did it deliver?

### Key Header Clues
```text
--- EMAIL A (SPOOF + BEC) ---
Authentication-Results: outlook.com;
  spf=fail (sender IP is 185.220.101.44); dkim=none; dmarc=fail action=none
Received: from mail-ru-44.unknownhost.ru ([185.220.101.44]) by outlook.com ...
From: "Rajesh Mehta" <ceo@acme-fin.in>
Reply-To: "Rajesh Mehta" <rajesh.mehta.exec@gmail.com>   <-- TRAP!
Message-ID: <9928174@unknownhost.ru>

--- EMAIL B (FORWARDED + ARC) ---
Authentication-Results: mx.google.com;
  arc=pass (i=1 spf=pass dkim=pass dmarc=pass);
  dkim=pass header.i=@vendor.com; spf=softfail; dmarc=pass (p=REJECT)
```

### Terminal Checks
```bash
dig +short TXT _dmarc.acme-fin.in
dig +short -x 185.220.101.44
dig +short 44.101.220.185.zen.spamhaus.org
```

### Root Cause (2 Points)
1. **Email A:** `dmarc=fail` happened, **but** policy is still **`p=none`** (`action=none`), so Outlook delivered the spoof! Plus `Reply-To:` points to Gmail.
2. **Email B:** Partner forwarded without SRS (breaking SPF), **but** DKIM stayed intact and **`arc=pass`** preserved prior trust—so DMARC **passed**.

### How to Fix (Step by Step)
1. **Block Email A now:** Block IP `185.220.101.44` / `unknownhost.ru` at the email gateway.
2. **Move to Enforcement:** Complete ProDMARC `rua` audit and move `acme-fin.in` from `p=none` → `p=quarantine` → `p=reject`.
3. **Cover what DMARC misses:** Warn CFO about display-name BEC (`@gmail.com`) and lookalikes; add gateway `Reply-To` rules + **ProDISCOVER** + **ProPATROL**.

---

## Lab 3: Broken MTA-STS, Missing TLS-RPT & Dangling DNS (`NXDOMAIN`)

### Problem
- Bank client `finbank.co.in` failed an audit:
  1. **MTA-STS** fails TLS checks and sends **no failure reports**.
  2. High-risk **Dangling DNS** alert on `promo.finbank.co.in`.

### Terminal Checks
```bash
# 1. Check MTA-STS & TLS-RPT DNS
dig +short TXT _mta-sts.finbank.co.in
dig +short TXT _smtp._tls.finbank.co.in

# 2. Check HTTPS policy & TLS certificates
curl -i --max-time 5 https://mta-sts.finbank.co.in/.well-known/mta-sts.txt
openssl s_client -connect mta-sts.finbank.co.in:443 -servername mta-sts.finbank.co.in </dev/null 2>/dev/null | openssl x509 -noout -subject -ext subjectAltName -dates
openssl s_client -starttls smtp -connect mail1.finbank.co.in:25 -servername mail1.finbank.co.in </dev/null 2>/dev/null | openssl x509 -noout -issuer -subject -dates

# 3. Check Dangling CNAME
dig promo.finbank.co.in CNAME +noall +answer +comments
# Output: status: NXDOMAIN -> promo.finbank.co.in CNAME finbank-promo-2025.azurewebsites.net
```

### Root Cause (3 Points)
1. **MTA-STS Cert Fail:** `mta-sts.finbank.co.in` or `mail1.finbank.co.in` has an expired cert, wrong SAN, or an **internal Root CA** cert (untrusted publicly).
2. **No TLS Reports:** `_smtp._tls.finbank.co.in` TXT record is missing.
3. **Dangling DNS (Takeover Risk):** `promo.finbank.co.in` points to a deleted Azure app returning **`NXDOMAIN`**—an attacker can claim that Azure name and hijack the subdomain!

### How to Fix (Step by Step)
1. **Urgent (Dangling DNS):** Delete the `promo.finbank.co.in` `CNAME` record in DNS immediately.
2. **Add TLS-RPT:** Publish `_smtp._tls.finbank.co.in` TXT: `v=TLSRPTv1; rua=mailto:tlsrpt@prodmarc.in`.
3. **Fix MTA-STS Safely:** Install a valid public CA cert with matching SANs, test with `mode: testing` + TLS-RPT for 7–14 days, then switch to `mode: enforce` and bump `id=`.
