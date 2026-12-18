# Lesson 3: SPF — The Delivery Truck Guest List

> **Big Idea in 1 Line:** **SPF** (*Sender Policy Framework*, rulebook **RFC 7208**) is a public list of **server IP numbers** allowed to send mail for your domain.

---

## 1. How SPF Works (Simple Story)

1. A mail truck arrives at Gmail carrying a letter.
2. Remember **Lesson 1**: the **outer envelope** says `Return-Path: bounces@acme.in`.
3. Gmail looks at the truck's **IP address** (say `203.0.113.45`).
4. Gmail checks `acme.in`'s **DNS TXT** sticky note (`v=spf1 ...`).
5. Is `203.0.113.45` on that guest list?
   - **YES** -> `SPF PASS`!
   - **NO** -> `SPF FAIL`!

```text
[Delivery Truck: IP 203.0.113.45]
   Outer Envelope: Return-Path: @acme.in
          |
          v
    [Gmail Guard] ---> Checks TXT record of acme.in
                       "v=spf1 ip4:203.0.113.45 ~all"
          |
          v
    IP is on the list! -> SPF PASS
```

*(Important: SPF checks ONLY the **outer envelope** `Return-Path`, NOT the inner `From:` that humans see!)*

---

## 2. Reading a Real SPF Record (Every Word Labeled)

```text
v=spf1  ip4:203.0.113.45  include:_spf.google.com  mx  ~all
  |            |                     |              |    |
  |            |                     |              |    +-- End rule (~all = SoftFail)
  |            |                     |              +------- Allow company's MX servers (+1 lookup)
  |            |                     +---------------------- Also check Google's SPF list (+1 lookup + Google's inside!)
  |            +-------------------------------------------- Allow this exact IPv4 (0 lookups!)
  +--------------------------------------------------------- Must start with "v=spf1"
```

### All 8 SPF Mechanisms (Simple Table)

| Keyword | Plain Meaning | Costs DNS Lookup? |
|---|---|---|
| `ip4:` / `ip6:` | Exact IPv4 or IPv6 numbers allowed | **0 lookups (FREE)** |
| `a` | Allow IP of this domain's website (`A` record) | **+1 lookup** |
| `mx` | Allow IPs of this domain's mail servers (`MX`) | **+1 lookup** |
| `include:` | Copy-in another company's SPF list (like Google/O365) | **+1 + all lookups inside it!** |
| `redirect=` | Send the entire check to another domain's SPF (used alone, no `all`) | **+1 + target lookups** |
| `exists:` | Advanced check if a dynamic hostname exists | **+1 lookup** |
| `ptr` | Check reverse DNS (**DEPRECATED — never use, too slow!**) | **+1 lookup** |

---

## 3. The Famous 10-DNS-Lookup Limit (`PermError`)

SPF allows **at most 10 DNS lookups** per email check (including lookups hidden inside `include:`!).

- **What happens at lookup #11?**
  Gmail stops checking and throws **`SPF PermError`** (*Permanent Error*). Receivers treat `PermError` as **FAIL**!
- *(Also watch out for **Void Lookups**: max 2 lookups that return empty/NXDOMAIN, otherwise PermError!)*
- *(Also NEVER create **two** separate `v=spf1` TXT records on one domain—that also causes an instant `PermError`!)*

### How to Fix >10 Lookups:
1. Delete old marketing/HR tools the company stopped using.
2. Replace `a` or `mx` with direct `ip4:` numbers (0 lookups!).
3. Move extra tools onto subdomains (like `news.acme.in`).
4. **SPF Flattening:** Replace `include:` chains with the final `ip4:` IP ranges (ProDMARC can automate this so IPs stay fresh!).

---

## 4. Endings: `-all` vs `~all` vs `?all`

- **`-all` (HardFail):** *"Reject anyone not on my list."* (Dangerous if someone forwards an email—forwarding breaks SPF!)
- **`~all` (SoftFail):** *"Mark suspicious, let DMARC make the final call using DKIM."* (**Recommended once DMARC is active!**)
- **`?all` (Neutral):** *"I don't care."* (Gives zero protection.)

---

## Watch / Search on YouTube
- `"SPF Record Explained Simply"`
- `"SPF 10 DNS Lookup Limit Explained"`

## Quick Check (Tap to Reveal Answer)

A company adds 6 different `include:` tools to its SPF record (`google`, `outlook`, `sendgrid`, `mailchimp`, `zoho`, `hubspot`). Why does Gmail suddenly say `SPF PermError`?

<details>
<summary>Reveal Answer</summary>

Because SPF allows a **maximum of 10 DNS lookups** (including nested lookups inside each `include:`). Six `include:` vendors easily cross 10 lookups, triggering **`SPF PermError`**.

</details>
