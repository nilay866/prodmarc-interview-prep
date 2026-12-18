# Lesson 4: DKIM — The Tamper-Proof Wax Seal

> **Big Idea in 1 Line:** **DKIM** (*DomainKeys Identified Mail*) puts a **secret digital stamp (wax seal)** on every email so nobody can change the words on the way.

---

## 1. Why SPF Alone Is Not Enough

SPF only checks **which server IP** sent the email.
It does **NOT** check if someone edited the text inside!
And when an email is forwarded, SPF breaks.

**DKIM fixes both** because the digital stamp travels *inside* the email header.

---

## 2. How DKIM Works (Simple Wax Seal Story)

Think of two matching tools:
1. **Private Key (Secret Stamp):** Kept locked inside your company's mail server (like Postfix + OpenDKIM). **Only your server can stamp letters.**
2. **Public Key (Public Magnifying Glass):** Placed in your public **DNS TXT** record so Gmail/Outlook can check if the stamp is real!

*(In tech, using two linked keys like this is called **Asymmetric Cryptography**, usually **RSA 2048-bit** with **SHA-256** hashing.)*

```text
SENDING SIDE (acme.in)
  [Email Body + From:] ---> Hash & Stamp with Private Key ---> Adds "DKIM-Signature:"
                                    |
                                    v  (Email travels over internet)
RECEIVING SIDE (Gmail)
  Reads s=s1, d=acme.in ---> Asks DNS: "s1._domainkey.acme.in"
                                    |
                                    v  (Gets Public Key)
  Checks stamp!  Words untouched = DKIM PASS!  |  Words edited = DKIM FAIL!
```

---

## 3. Reading a Real DKIM Header (Every Part Explained)

```text
DKIM-Signature: v=1; a=rsa-sha256; c=relaxed/relaxed;
   d=acme.in; s=s1; t=1797911059;
   h=From:To:Subject:Date;
   bh=47DEQpj8HBSa+/TImW...;
   b=k9Lm2QpA8xZ...;
```

Don't get scared by the letters—each one is super simple:

- **`a=rsa-sha256`**: The math method used (**RSA** lock + **SHA-256** fingerprint).
- **`d=acme.in`**: Who signed this email (`acme.in`).
- **`s=s1` (Selector)**: Think of a drawer label! Big companies have many tools (Google, Zoho, Postfix). Selector `s1` tells Gmail: *"Look in drawer `s1._domainkey.acme.in` in DNS to find the right Public Key!"* (Also lets you swap old keys for new ones without downtime.)
- **`t=...`**: Exact time the email was signed (Unix seconds).
- **`h=From:To:Subject:Date`**: List of top headers locked by the seal.
- **`bh=` (Body Hash)**: A short fingerprint of **only the email body text**.
  - *Why separate from `b=`?* So if an antivirus gateway adds a legal footer at the bottom of the email, Gmail sees **`bh=` broke** and tells you right away: *"Body was edited in transit!"*
- **`b=` (Signature)**: The encrypted lock over `h=` headers + `bh=`.

### What is `c=relaxed/relaxed`? (Spacing Tolerance)
Sometimes mail servers add an extra space or wrap a long line while forwarding.
- **`simple`**: Strict! Even 1 extra space breaks DKIM.
- **`relaxed/relaxed`**: Smart! Cleans up extra spaces and line breaks before checking, so harmless transit edits don't break your seal. (**Always use `relaxed/relaxed`!**)

---

## 4. What the DNS Record Looks Like

At **`s1._domainkey.acme.in`** (TXT record):
```text
"v=DKIM1; k=rsa; p=MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8A..."
```
- `p=` holds the **Public Key**.
- If `p=` is empty (`"v=DKIM1; p="`), that means the key is **revoked / cancelled**.

---

## Watch / Search on YouTube
- `"DKIM Explained Simply"`
- `"DKIM Selectors Public Private Key Explained"`

## Quick Check (Tap to Reveal Answer)

An email arrives at Gmail with `dkim=fail (body hash did not verify)`. What likely happened to the email while it was traveling?

<details>
<summary>Reveal Answer</summary>

The **body text (`bh=`) was changed** after being signed—for example, a security gateway added a legal disclaimer/footer at the bottom, or `c=simple` failed on a line wrap!

</details>
