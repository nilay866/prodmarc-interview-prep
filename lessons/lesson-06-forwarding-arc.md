# Lesson 6: Email Forwarding, SRS & ARC

> **Big Idea in 1 Line:** Auto-forwarding changes the delivery truck (breaking SPF), so **SRS** and **ARC** help real forwarded emails survive DMARC!

---

## 1. Why Auto-Forwarding Breaks SPF

Suppose **Vendor** (`vendor.com`) sends an invoice to **Partner** (`partner.in`).
Partner has an auto-forward rule sending all mail to **Nilay's Gmail**.

```text
[Vendor: IP 1.1.1.1] ---> [Partner: IP 2.2.2.2] ---> [Gmail Inbox]
    (SPF PASS!)               (Auto-forwards!)       Sees IP 2.2.2.2!
                                                     Is 2.2.2.2 in vendor.com's SPF?
                                                     NO -> SPF FAIL!
```

- When the email hits Gmail, the delivery truck IP is now **Partner's IP (`2.2.2.2`)**, NOT Vendor's IP (`1.1.1.1`).
- Partner's IP is not on Vendor's SPF guest list -> **SPF FAILS!**

---

## 2. What Happens to DKIM & DMARC?

- **Case A (Normal Auto-Forward):** Partner didn't edit the letter -> the **DKIM wax seal** is still intact -> `DKIM PASS` + aligned -> **DMARC still PASSES!**
- **Case B (Mailing List / Gateway Footer):** A mailing list adds `"[Group]"` to the Subject or adds an `"Unsubscribe"` footer at the bottom -> **DKIM body hash (`bh=`) breaks too!**
- Now **both SPF and DKIM fail** -> DMARC `p=reject` drops a completely real email!

---

## 3. Two Fixes: `SRS` and `ARC`

### Fix 1: `SRS` (Sender Rewriting Scheme)
- **Simple idea:** Partner puts the letter inside a **brand-new outer envelope** with Partner's own return address:
  - Before: `Return-Path: <billing@vendor.com>`
  - After SRS: `Return-Path: <SRS0=xyz=vendor.com=billing@partner.in>`
- Now Gmail checks `partner.in`'s SPF for IP `2.2.2.2` -> **SPF PASS!**
- *(Limitation: `partner.in` still does NOT align with `From: vendor.com`, so DMARC still needs DKIM or ARC.)*

### Fix 2: `ARC` (Authenticated Received Chain) — The Notary Stamp
- **Simple idea:** Partner acts like a **trusted notary**. Before editing or forwarding the letter, Partner stamps a signed receipt:
  *"Hey Gmail, when this arrived at my door, I verified Vendor's SPF=PASS, DKIM=PASS, and DMARC=PASS!"*
- **The 3 ARC Headers added:**
  1. `ARC-Authentication-Results` (`AAR`): Records what passed when it arrived (`spf=pass dkim=pass dmarc=pass`).
  2. `ARC-Message-Signature` (`AMS`): Snapshot seal of the message before forwarding.
  3. `ARC-Seal` (`AS`): Partner's cryptographic seal linking all hops (`i=1`, `i=2`...).
- Gmail sees `arc=pass` from a forwarder it trusts -> **rescues DMARC!**

---

## Watch / Search on YouTube
- `"Why Email Forwarding Breaks SPF"`
- `"ARC Authenticated Received Chain Explained"`

## Quick Check (Tap to Reveal Answer)

A customer reports that legitimate emails forwarded through a university mailing list (`[Alumni]` added to Subject) are bouncing due to DMARC `p=reject`. Why did both SPF and DKIM fail?

<details>
<summary>Reveal Answer</summary>

1. **SPF failed** because the mailing list forwarded the email from its own IP (not the original sender's SPF list).  
2. **DKIM failed** because adding `[Alumni]` to the Subject (and/or a footer) altered the signed headers/body.  
**ARC** solves this by preserving the original `Authentication-Results` pass stamp across the mailing list hop.

</details>
