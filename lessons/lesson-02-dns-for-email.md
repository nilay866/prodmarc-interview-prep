# Lesson 2: DNS Basics for Email (The Internet's Phonebook)

> **Big Idea in 1 Line:** Before servers send or check any email, they look up simple text notes stored in **DNS** (the internet's public phonebook).

---

## 1. The 5 DNS Notes Used in Email

Imagine your company puts a notice board outside its office (**DNS**). Anyone can read it:

| Record Name | Simple Meaning | Real Example |
|---|---|---|
| **`A`** | Street address (**IPv4** number) | `mail.acme.in -> 203.0.113.10` |
| **`AAAA`** | New longer street address (**IPv6**) | `mail.acme.in -> 2001:db8::10` |
| **`MX`** | "Drop all emails at THIS server" (lower number = try first) | `10 mail.acme.in` |
| **`CNAME`** | Nickname / shortcut pointing to another name *(Note: an MX record must NEVER point to a CNAME!)* | `mail.acme.in -> ghs.google.com` |
| **`TXT`** | A plain sticky note holding text rules (SPF, DKIM, DMARC live here!) | `"v=spf1 include:_spf.google.com ~all"` |

---

## 2. Three Important DNS Words (`TTL`, `NXDOMAIN`, `Propagation`)

- **`TTL` (Time To Live) — Cache Timer:**
  - Tells other servers: *"Remember this answer for 300 seconds (5 mins), then check again."*
- **Propagation — Waiting Time:**
  - When you edit DNS, old servers still hold the old answer until their `TTL` timer reaches zero. That waiting time is called propagation.
- **`NXDOMAIN` (`RCODE 3`) — "No Such House":**
  - Means *"This domain/subdomain does NOT exist."*
  - **Command to test:** `dig` or `nslookup` (tools you run in Terminal to read DNS live).

---

## 3. Reverse DNS (`PTR`) & Double-Check (`FCrDNS`)

Normally, DNS turns a **Name -> IP** (`mail.acme.in -> 192.0.2.10`).

**Reverse DNS (`PTR`)** does the opposite: **IP -> Name** (like checking Caller ID on a phone number!).

- **Why is the IP written backwards?**
  To look up `192.0.2.10`, you flip it to `10.2.0.192.in-addr.arpa.` because DNS always reads from general (`.arpa`) on the right to specific (`10`) on the left!
- **`FCrDNS` (Full Circle Check):**
  1. Check IP `192.0.2.10` -> PTR says `mail.acme.in`
  2. Check `mail.acme.in` -> A record says `192.0.2.10`
  If both match, spam filters trust the server!

```text
[192.0.2.10] --- (1. PTR lookup) ---> [mail.acme.in]
     ^                                     |
     +--------- (2. A lookup) -------------+
     Same IP on both sides = FCrDNS PASS!
```

---

## 4. Three Classic Mistakes Customers Make in DNS Panels

In your ProDMARC support job, **90% of customer tickets** are one of these 3 mistakes:

1. **Auto-Append Mistake (Doubled Domain):**
   - Panels like GoDaddy/cPanel automatically add `.acme.in` at the end.
   - If the customer types `_dmarc.acme.in`, it becomes **`_dmarc.acme.in.acme.in`** (broken!).
   - **Fix:** Tell them to type only **`_dmarc`**.

2. **Long DKIM Keys (>255 Characters):**
   - One DNS box only holds 255 letters at a time. A strong DKIM key is ~400 letters.
   - **Fix:** Split it into two quoted parts: `"v=DKIM1; p=MIIBIj..." "ANBgkqh..."`

3. **Cloudflare Orange Cloud (Proxy vs DNS-Only):**
   - Cloudflare's **Orange Cloud** hides the real DNS record behind Cloudflare's web proxy—breaking DKIM CNAMEs!
   - **Fix:** Set email CNAMEs to **Grey Cloud (DNS-Only)**.

*(In a `dig` output, you will also see `IN` which just means "Internet", and `Base64` which is just a safe A–Z/0–9 way to write key bytes.)*

---

## Watch / Search on YouTube
- `"DNS Records Explained A CNAME MX TXT"`
- `"Reverse DNS PTR Record Explained"`

## Quick Check (Tap to Reveal Answer)

A customer says *"I added `_dmarc.acme.in` in GoDaddy, why can't ProDMARC find it?"* What probably happened?

<details>
<summary>Reveal Answer</summary>

GoDaddy auto-appended `.acme.in`, turning it into **`_dmarc.acme.in.acme.in`**. They should enter only **`_dmarc`** in the Host/Name box.

</details>
