# Lesson 7: BIMI, MTA-STS & TLS-RPT

> **Big Idea in 1 Line:** Once DMARC locks out spoofers, **BIMI** puts your logo in Gmail, **MTA-STS** forces encryption in transit, and **TLS-RPT** alerts you if encryption breaks!

---

## 1. BIMI — Your Verified Company Logo in the Inbox

- **Everyday Analogy:** A **verified blue tick / official brand logo** stamped on the letter so customers trust it right away.
- **Technical Name:** **BIMI** (*Brand Indicators for Message Identification*).
- **4 Strict Rules Before BIMI Works:**
  1. **DMARC MUST be enforced** at **`p=quarantine; pct=100`** OR **`p=reject`**. (`p=none` does NOT qualify!)
  2. Logo must be in **`SVG Tiny PS`** format (a clean square vector image, hosted on `https://`).
  3. **VMC or CMC Certificate:** Big inboxes like Gmail and Apple Mail require a **Verified Mark Certificate** (for registered trademarks) or **Common Mark Certificate** from a trusted issuer.
  4. **DNS Record** at `default._bimi.acme.in`:
     ```text
     v=BIMI1; l=https://acme.in/logo.svg; a=https://acme.in/vmc.pem
     ```
     - `l=` = Logo URL | `a=` = VMC Certificate URL.

---

## 2. MTA-STS — The Armored Truck for Email

- **The Problem:** By default, mail servers try to turn on **TLS encryption** (`STARTTLS`), *but* an attacker on the network (**MITM**) can strip that encryption and read emails in plain text!
- **Everyday Analogy:** **MTA-STS** (*Mail Transfer Agent Strict Transport Security*) is an armored truck rulebook downloaded over secure **HTTPS** saying: *"Only deliver mail over valid encrypted TLS to these exact mail servers—or refuse delivery!"*

### Two Parts Needed for MTA-STS:
1. **DNS TXT Record** at `_mta-sts.acme.in`:
   ```text
   v=STSv1; id=2026122201;
   ```
   *(Change the `id=` number whenever you update the policy file so senders fetch the fresh copy.)*

2. **HTTPS Policy File** at `https://mta-sts.acme.in/.well-known/mta-sts.txt`:
   ```text
   version: STSv1
   mode: testing
   mx: mail1.acme.in
   mx: *.acme.in
   max_age: 86400
   ```
   - `mode: testing` = Report encryption problems, don't block mail yet.
   - `mode: enforce` = Block delivery if TLS fails or an attacker fakes a rogue `MX` server!

---

## 3. TLS-RPT — Security Cameras for Encryption

- **Simple Meaning:** **TLS-RPT** (*SMTP TLS Reporting*) tells other servers: *"If you ever hit an expired or broken TLS certificate while delivering mail to us, send us a daily JSON report!"*
- **DNS TXT Record** at `_smtp._tls.acme.in`:
  ```text
  v=TLSRPTv1; rua=mailto:tlsrpt@prodmarc.in
  ```
- **Safe Rollout Order:**
  1. Turn on `TLS-RPT` + `MTA-STS (mode: testing)`.
  2. Watch reports for 7–14 days to confirm zero cert/SAN errors.
  3. Switch `MTA-STS` to `mode: enforce` and bump `id=`.

```text
[DMARC p=reject] ---> Unlocks ---> [BIMI Logo in Inbox]
       +
[MTA-STS + TLS-RPT] ---> Locks Encryption + Reports Bad Certs!
```

---

## Watch / Search on YouTube
- `"BIMI Email Security Explained"`
- `"MTA-STS and TLS-RPT Explained"`

## Quick Check (Tap to Reveal Answer)

A customer has `v=DMARC1; p=none; rua=mailto:dmarc@prodmarc.in` and asks why their BIMI logo is not showing up in Gmail. What is the #1 reason?

<details>
<summary>Reveal Answer</summary>

BIMI requires DMARC to be **enforced** at **`p=quarantine; pct=100`** or **`p=reject`**. Domains on `p=none` are never eligible for BIMI. (They also need `SVG Tiny PS` + a `VMC`/`CMC` for Gmail.)

</details>
