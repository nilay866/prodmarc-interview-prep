#!/usr/bin/env bash
# 03-email-sec-audit.sh — ProDMARC-style CLI Email Security & Dangling DNS Auditor
# Usage: ./03-email-sec-audit.sh <domain> [--selectors s1,s2] [--dangling sub1,sub2]

set -euo pipefail

if [[ $# -lt 1 ]]; then
  echo "Usage: $0 <domain> [--selectors s1,s2,...] [--dangling sub1,sub2,...]"
  exit 1
fi

DOMAIN="$1"
shift

SELECTORS="default,google,selector1,selector2,k1,s1,s2,dkim"
DANGLING_SUBS=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --selectors)
      SELECTORS="${2:-}"
      shift 2
      ;;
    --dangling)
      DANGLING_SUBS="${2:-}"
      shift 2
      ;;
    *)
      echo "Unknown option: $1"
      exit 1
      ;;
  esac
done

echo "============================================================"
echo " Email Security & DNS Audit: $DOMAIN"
echo "============================================================"

# 1. SPF + Recursive DNS Lookup Count (Python3 + dig)
echo -e "\n[1] SPF & Recursive Lookup Count (RFC 7208 limit: 10)"
python3 - "$DOMAIN" <<'PYEOF'
import subprocess, sys, re

domain = sys.argv[1]
visited = set()
lookups = 0
void_lookups = 0

def dig_txt(d):
    out = subprocess.check_output(["dig", "+short", "TXT", d], text=True, stderr=subprocess.DEVNULL)
    records = []
    for line in out.splitlines():
        # Join quoted chunks in a single TXT record
        joined = "".join(re.findall(r'"([^"]*)"', line)) or line.strip('"')
        if joined:
            records.append(joined)
    return records

def count_spf(d, depth=0):
    global lookups, void_lookups
    if d in visited or depth > 10:
        return
    visited.add(d)
    txts = [r for r in dig_txt(d) if r.lower().startswith("v=spf1")]
    if depth == 0:
        if not txts:
            print("  [FAIL] No SPF record found.")
            return
        if len(txts) > 1:
            print(f"  [FAIL] Multiple SPF records found ({len(txts)}) -> SPF PermError!")
        for r in txts:
            print(f"  Record: {r}")
    if not txts:
        void_lookups += 1
        return
    tokens = txts[0].split()
    for tok in tokens[1:]:
        t = tok.lstrip("+-~?").lower()
        if t.startswith("include:"):
            lookups += 1
            target = tok.split(":", 1)[1]
            count_spf(target, depth + 1)
        elif t.startswith("redirect="):
            lookups += 1
            target = tok.split("=", 1)[1]
            count_spf(target, depth + 1)
        elif t == "a" or t.startswith("a:") or t.startswith("a/"):
            lookups += 1
        elif t == "mx" or t.startswith("mx:") or t.startswith("mx/"):
            lookups += 1
        elif t == "ptr" or t.startswith("ptr:"):
            lookups += 1
            print("  [WARN] 'ptr' mechanism used (deprecated by RFC 7208).")
        elif t.startswith("exists:"):
            lookups += 1

count_spf(domain)
status = "OK" if lookups <= 10 else "FAIL (PermError >10)"
print(f"  Total DNS Lookups: {lookups}/10 [{status}] | Void Lookups: {void_lookups}")
PYEOF

# 2. DKIM Selectors
echo -e "\n[2] DKIM Selectors ($SELECTORS)"
IFS=',' read -ra SEL_ARR <<< "$SELECTORS"
for sel in "${SEL_ARR[@]}"; do
  sel="$(echo "$sel" | xargs)"
  [[ -z "$sel" ]] && continue
  fqdn="${sel}._domainkey.${DOMAIN}"
  cname="$(dig +short CNAME "$fqdn" | head -n 1)"
  txt="$(dig +short TXT "$fqdn" | tr -d '"' | tr -d '\n')"
  if [[ -n "$cname" || -n "$txt" ]]; then
    echo "  [FOUND] $fqdn"
    [[ -n "$cname" ]] && echo "    CNAME -> $cname"
    [[ -n "$txt" ]] && echo "    TXT   -> ${txt:0:100}..."
  fi
done

# 3. DMARC
echo -e "\n[3] DMARC (_dmarc.$DOMAIN)"
dmarc="$(dig +short TXT "_dmarc.${DOMAIN}" | tr -d '"')"
if [[ -z "$dmarc" ]]; then
  echo "  [FAIL] No DMARC record found."
else
  echo "  Record: $dmarc"
fi

# 4. BIMI
echo -e "\n[4] BIMI (default._bimi.$DOMAIN)"
bimi="$(dig +short TXT "default._bimi.${DOMAIN}" | tr -d '"')"
if [[ -z "$bimi" ]]; then
  echo "  [INFO] No BIMI record found."
else
  echo "  Record: $bimi"
fi

# 5. MTA-STS & TLS-RPT
echo -e "\n[5] MTA-STS & TLS-RPT"
mtasts_dns="$(dig +short TXT "_mta-sts.${DOMAIN}" | tr -d '"')"
tlsrpt_dns="$(dig +short TXT "_smtp._tls.${DOMAIN}" | tr -d '"')"
echo "  _mta-sts TXT  : ${mtasts_dns:-<missing>}"
echo "  _smtp._tls TXT: ${tlsrpt_dns:-<missing>}"
if [[ -n "$mtasts_dns" ]]; then
  policy="$(curl -fsSL --max-time 4 "https://mta-sts.${DOMAIN}/.well-known/mta-sts.txt" 2>/dev/null || true)"
  if [[ -n "$policy" ]]; then
    echo "  HTTPS Policy  : $(echo "$policy" | tr '\n' ' ')"
  else
    echo "  [WARN] Could not fetch https://mta-sts.${DOMAIN}/.well-known/mta-sts.txt"
  fi
fi

# 6. MX & PTR Check
echo -e "\n[6] MX & Reverse DNS (PTR)"
mx_hosts="$(dig +short MX "$DOMAIN" | awk '{print $2}' | sed 's/\.$//')"
if [[ -z "$mx_hosts" ]]; then
  echo "  [INFO] No MX records found."
else
  for mx in $mx_hosts; do
    ip="$(dig +short A "$mx" | head -n 1)"
    ptr=""
    [[ -n "$ip" ]] && ptr="$(dig +short -x "$ip" | head -n 1)"
    echo "  MX: $mx -> A: ${ip:-none} -> PTR: ${ptr:-<missing>}"
  done
fi

# 7. Dangling CNAME Check
if [[ -n "$DANGLING_SUBS" ]]; then
  echo -e "\n[7] Dangling CNAME Check"
  IFS=',' read -ra SUB_ARR <<< "$DANGLING_SUBS"
  for sub in "${SUB_ARR[@]}"; do
    sub="$(echo "$sub" | xargs)"
    [[ -z "$sub" ]] && continue
    fqdn="${sub}.${DOMAIN}"
    cname="$(dig +short CNAME "$fqdn" | head -n 1)"
    if [[ -n "$cname" ]]; then
      status="$(dig "$fqdn" A +noall +comments 2>/dev/null | grep -o 'status: [A-Z]*' || true)"
      echo "  $fqdn -> CNAME $cname ($status)"
    else
      echo "  $fqdn -> (no CNAME)"
    fi
  done
fi

echo -e "\nAudit complete."
