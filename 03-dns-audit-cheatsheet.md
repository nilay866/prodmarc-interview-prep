# DNS & Email Security CLI Cheat-Sheet (F2F Interview Quick Reference)

## 1. Core `dig` One-Liners
```bash
# SPF
dig +short TXT example.com | grep -i spf1

# DMARC
dig +short TXT _dmarc.example.com

# DKIM (replace selector1)
dig +short TXT selector1._domainkey.example.com
dig +short CNAME selector1._domainkey.example.com

# BIMI
dig +short TXT default._bimi.example.com

# MTA-STS & TLS-RPT
dig +short TXT _mta-sts.example.com
dig +short TXT _smtp._tls.example.com
curl -s https://mta-sts.example.com/.well-known/mta-sts.txt

# MX + A + PTR (FCrDNS check)
dig +short MX example.com
dig +short A mail.example.com
dig +short -x 203.0.113.10

# Dangling CNAME / NXDOMAIN check
dig sub.example.com CNAME +noall +answer +comments
```

## 2. `openssl` SMTP & HTTPS TLS Checks
```bash
# SMTP STARTTLS cert chain, SANs & expiry
openssl s_client -starttls smtp -connect mail.example.com:25 -servername mail.example.com </dev/null 2>/dev/null \
  | openssl x509 -noout -issuer -subject -ext subjectAltName -dates

# MTA-STS HTTPS endpoint cert check
openssl s_client -connect mta-sts.example.com:443 -servername mta-sts.example.com </dev/null 2>/dev/null \
  | openssl x509 -noout -issuer -subject -ext subjectAltName -dates
```

## 3. Blacklist (RBL) Quick Check via `dig`
Reverse the IP octets (`1.2.3.4` -> `4.3.2.1`):
```bash
dig +short 4.3.2.1.zen.spamhaus.org
dig +short 4.3.2.1.b.barracudacentral.org
# 127.0.0.x return = listed; empty = clean
```

## 4. Common DNS Panel Gotchas
| Panel / Provider | Classic Mistake | Fix |
|---|---|---|
| GoDaddy / cPanel | Entering `_dmarc.example.com` auto-appends `.example.com` | Enter only `_dmarc` or `selector1._domainkey` |
| Cloudflare | Orange-cloud (Proxy) enabled on DKIM CNAME or `mta-sts` | Set DKIM CNAMEs to **DNS-only** (grey cloud) |
| Route 53 / BIND | Two separate `v=spf1` TXT records | Merge into one `v=spf1 ... ~all` record |
| 2048-bit DKIM | Single >255 char TXT string rejected or truncated | Split into quoted chunks `"v=DKIM1; k=rsa; p=..." "..."` |
