# ProDMARC Support — 3 Email Header & DNS Troubleshooting Labs

Use these three labs to practice live F2F whiteboard/screen-share triage. Each lab includes realistic raw headers, the exact `dig` / `openssl` checks to run, root-cause diagnosis, and the 3-bullet customer communication summary.

---

## Lab 1: Legitimate Billing/Alert Relay Failing DMARC (`SPF PermError` + `DKIM body hash mismatch`)

### Scenario
An enterprise customer (`acme-fin.in`) moved to `p=quarantine; pct=100` yesterday. Today, automated invoice and alert emails sent through their new cloud billing/ticketing relay are landing in Spam or bouncing.

### Raw Email Headers (Snippet)
```text
Authentication-Results: mx.google.com;
       dkim=neutral (body hash did not verify) header.i=@acme-fin.in header.s=dkim2026 header.b=k9Lm2QpA;
       spf=permerror (google.com: domain of bounces@billing.acme-fin.in uses mechanism not recognized or too many DNS lookups) smtp.mailfrom=bounces@billing.acme-fin.in;
       dmarc=fail (p=QUARANTINE sp=QUARANTINE dis=QUARANTINE) header.from=acme-fin.in
Received: from gw-out02.sec-gateway.local (gw-out02.sec-gateway.in [203.0.113.45])
        by mx.google.com with ESMTPS id x14-20020a170902...
        for <ap-team@clientcorp.com>; Tue, 22 Dec 2026 09:14:22 +0530
Received: from relay-01.acme-fin.in (10.20.4.18)
        by gw-out02.sec-gateway.in (Postfix) with ESMTPS id 8F3A120041;
        Tue, 22 Dec 2026 09:14:19 +0530
DKIM-Signature: v=1; a=rsa-sha256; c=relaxed/simple; d=acme-fin.in; s=dkim2026;
        t=1797911059; bh=47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=;
        h=From:To:Subject:Date; b=k9Lm2QpA...
From: "Acme Billing" <billing@acme-fin.in>
Return-Path: <bounces@billing.acme-fin.in>
Subject: Invoice #INV-88412 Due
```

### Triage Commands (`dig` & `openssl`)
```bash
# 1. Check DMARC record
dig +short TXT _dmarc.acme-fin.in

# 2. Check SPF on the Return-Path subdomain (and trace nested includes!)
dig +short TXT billing.acme-fin.in
# Suppose it returns:
# "v=spf1 include:_spf.google.com include:spf.protection.outlook.com include:servers.mcsv.net include:sendgrid.net include:amazonses.com include:mailgun.org mx ~all"
# -> google(3-4) + outlook(2) + mcsv(1+) + sendgrid(1) + amazonses(1) + mailgun(1) + mx(1) = >10 lookups!

# 3. Verify DKIM selector public key
dig +short TXT dkim2026._domainkey.acme-fin.in

# 4. Check if outbound gateway gw-out02 has valid PTR/FCrDNS & TLS
dig +short -x 203.0.113.45
openssl s_client -starttls smtp -connect gw-out02.sec-gateway.in:25 -servername gw-out02.sec-gateway.in </dev/null 2>/dev/null | openssl x509 -noout -subject -dates
```

### Root Cause Analysis
1. **SPF `PermError`:** `billing.acme-fin.in` has 6 `include:` mechanisms plus `mx`, totaling **>10 DNS lookups** (RFC 7208 limit). Even though `billing.acme-fin.in` aligns with `acme-fin.in` in relaxed mode (`aspf=r`), `PermError` counts as SPF fail.
2. **DKIM `body hash did not verify`:** The relay (`relay-01`) signed with `c=relaxed/simple`, and the downstream security gateway (`gw-out02.sec-gateway.in`) appended a legal disclaimer/footer or re-encoded MIME boundaries in transit—invalidating `bh=`.
3. **DMARC Fail:** Neither SPF nor DKIM passed, so DMARC enforced `p=quarantine`.

### Remediation & Customer Summary
- **Immediate Mitigation (Restore Delivery):** Drop `pct=100` to `p=none` temporarily if business-critical invoices are blocked, OR fix the two root causes immediately.
- **Fix 1 (SPF):** Remove unused `include:`s from `billing.acme-fin.in` (e.g., Mailchimp/Mailgun aren't used for billing) or isolate billing to its own minimal SPF (`ip4:203.0.113.45` = 0 lookups).
- **Fix 2 (DKIM):** Move DKIM signing (`OpenDKIM` RSA-256) to the *final* outbound hop (`gw-out02`) **after** any disclaimer/footer modification, and switch canonicalization to `c=relaxed/relaxed`.
- **Bonus VIP/NAT Check (Nilay tie-in):** Confirm `gw-out02` isn't behind a misconfigured SNAT rule that changes its egress IP away from `203.0.113.45`.

---

## Lab 2: BEC / Display-Name Impersonation + Forwarded Mail (`ARC` vs Spoof)

### Scenario
A customer's CFO reports two suspicious emails:
- **Email A** looks like it's from the CEO (`"Rajesh Mehta" <ceo@acme-fin.in>`) asking for an urgent wire transfer, even though `acme-fin.in` has `p=none`.
- **Email B** is a legitimate vendor email that was auto-forwarded from a partner's mailbox (`partner.co.in`) and shows `spf=fail`, `dkim=pass`, `dmarc=pass`.

### Raw Email Headers — Email A (Direct Spoof + `Reply-To` Mismatch)
```text
Authentication-Results: outlook.com;
       spf=fail (sender IP is 185.220.101.44) smtp.mailfrom=ceo@acme-fin.in;
       dkim=none (message not signed);
       dmarc=fail action=none header.from=acme-fin.in
Received: from mail-ru-44.unknownhost.ru ([185.220.101.44])
        by outlook.com with ESMTP; Tue, 22 Dec 2026 08:40:11 +0530
From: "Rajesh Mehta" <ceo@acme-fin.in>
Reply-To: "Rajesh Mehta" <rajesh.mehta.exec@gmail.com>
Return-Path: <ceo@acme-fin.in>
Message-ID: <9928174@unknownhost.ru>
```

### Raw Email Headers — Email B (Legitimate Forwarded Mail with ARC)
```text
Authentication-Results: mx.google.com;
       arc=pass (i=1 spf=pass spfdomain=vendor.com dkim=pass dkdomain=vendor.com dmarc=pass fromdomain=vendor.com);
       dkim=pass header.i=@vendor.com header.s=v1;
       spf=softfail (google.com: domain of billing@vendor.com does not designate 198.51.100.77 as permitted sender) smtp.mailfrom=billing@vendor.com;
       dmarc=pass (p=REJECT sp=REJECT) header.from=vendor.com
ARC-Authentication-Results: i=1; mx.partner.co.in; dkim=pass header.i=@vendor.com; spf=pass smtp.mailfrom=billing@vendor.com; dmarc=pass
Received: from mx.partner.co.in ([198.51.100.77]) by mx.google.com ...
```

### Triage Commands (`dig`)
```bash
# Check customer's current DMARC policy
dig +short TXT _dmarc.acme-fin.in
# Returns: "v=DMARC1; p=none; rua=mailto:dmarc@prodmarc.in"

# Check if attacker IP 185.220.101.44 has PTR or is on Spamhaus
dig +short -x 185.220.101.44
dig +short 44.101.220.185.zen.spamhaus.org
```

### Root Cause Analysis
1. **Email A (Direct Spoofing + BEC):** `185.220.101.44` is unauthorized (`spf=fail`, `dkim=none`). DMARC **did** detect `dmarc=fail`, but because the customer is still on **`p=none`**, `action=none` delivered it straight to the CFO's inbox! Notice also the `Reply-To: @gmail.com` BEC lure.
2. **Email B (Forwarding + ARC):** `mx.partner.co.in` (`198.51.100.77`) forwarded the message without SRS, breaking SPF (`softfail`). However, `dkim=pass` stayed intact and aligned with `vendor.com`, AND `ARC` (`arc=pass`) preserved the original pass verdict—so `dmarc=pass` succeeded even under `p=REJECT`.

### Remediation & Customer Summary
- **Immediate Action on Email A:** Block `185.220.101.44` / `unknownhost.ru` at the email gateway, alert SOC/end-users about the `Reply-To` Gmail BEC attempt, and accelerate the ProDMARC enforcement roadmap from `p=none` → `p=quarantine` → `p=reject` (once `rua` confirms 100% legitimate alignment).
- **Also warn the CFO:** DMARC `p=reject` stops direct `acme-fin.in` spoofing, **not** display-name spoofing (`"Rajesh Mehta" <attacker@gmail.com>`) or lookalike domains (`acme-f1n.in`)—those require gateway anti-impersonation policies and ASM lookalike monitoring.

---

## Lab 3: MTA-STS Failure, Missing TLS-RPT & Dangling DNS (`NXDOMAIN` CNAME)

### Scenario
A banking client (`finbank.co.in`) failed a quarterly security/ASM audit with two findings:
1. "MTA-STS is configured in DNS, but enforcing TLS fails for external senders, and no TLS failure reports are arriving."
2. "High-risk Dangling DNS record detected on `promo.finbank.co.in`."

### Triage Commands (`dig`, `curl`, `openssl`)
```bash
# 1. Check MTA-STS DNS record
dig +short TXT _mta-sts.finbank.co.in
# Expected: "v=STSv1; id=2026122201;"

# 2. Check TLS-RPT DNS record
dig +short TXT _smtp._tls.finbank.co.in
# Returns: (empty! Missing!)

# 3. Fetch MTA-STS policy file & inspect TLS certificate on mta-sts.finbank.co.in:443
curl -i --max-time 5 https://mta-sts.finbank.co.in/.well-known/mta-sts.txt
openssl s_client -connect mta-sts.finbank.co.in:443 -servername mta-sts.finbank.co.in </dev/null 2>/dev/null | openssl x509 -noout -subject -ext subjectAltName -dates

# 4. Check MX servers for STARTTLS + valid public cert
dig +short MX finbank.co.in
openssl s_client -starttls smtp -connect mail1.finbank.co.in:25 -servername mail1.finbank.co.in </dev/null 2>/dev/null | openssl x509 -noout -issuer -subject -dates

# 5. Check Dangling CNAME on promo.finbank.co.in
dig promo.finbank.co.in CNAME +noall +answer +comments
# Suppose output shows:
# ;; ->>HEADER<<- opcode: QUERY, status: NXDOMAIN, id: 44120
# promo.finbank.co.in.  300  IN  CNAME  finbank-promo-2025.azurewebsites.net.
```

### Root Cause Analysis
1. **MTA-STS TLS Failure:** `openssl s_client` reveals `mta-sts.finbank.co.in:443` is serving an expired cert or a cert whose SAN only covers `*.cdn-provider.com` (missing `mta-sts.finbank.co.in`), OR `mail1.finbank.co.in:25` is using an internal Root CA / self-signed cert instead of a publicly trusted CA.
2. **No TLS Failure Reports:** `_smtp._tls.finbank.co.in` TXT record (`v=TLSRPTv1; rua=mailto:tlsrpt@prodmarc.in`) was never published.
3. **Dangling DNS (ASM Finding):** `promo.finbank.co.in` still has a `CNAME` pointing to `finbank-promo-2025.azurewebsites.net`, which returns `NXDOMAIN` because the Azure App Service was deleted. An attacker can re-register `finbank-promo-2025.azurewebsites.net` and host credential-harvesting pages under `promo.finbank.co.in`.

### Remediation & Customer Summary
1. **Dangling DNS (Urgent):** Delete the orphaned `CNAME` for `promo.finbank.co.in` immediately in the DNS panel.
2. **TLS-RPT:** Publish `_smtp._tls.finbank.co.in` TXT: `v=TLSRPTv1; rua=mailto:tlsrpt@prodmarc.in`.
3. **MTA-STS:** Keep `mode: testing` in `/.well-known/mta-sts.txt`, fix the TLS certificate SAN/chain on `mta-sts.finbank.co.in` (and public CA cert on MX), verify with `openssl s_client`, monitor TLS-RPT JSON reports for 7–14 days, then switch `mode: enforce` and bump the `_mta-sts` `id=` timestamp.
