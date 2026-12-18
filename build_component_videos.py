#!/usr/bin/env python3
"""Generate spoken .m4a audio clips and manifest for all 12 component explainer videos."""

import json
import re
import subprocess
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
AUDIO_DIR = BASE_DIR / "audio"
MANIFEST_PATH = BASE_DIR / "component-manifest.json"

COMPONENTS = [
    {
        "id": "comp-01-email-journey",
        "num": "01",
        "title": "How Email Travels (MUA, MTA, SMTP)",
        "tagline": "Think of sending a real paper letter through two post offices.",
        "scenes": [
            {
                "anim": "journey_write",
                "heading": "Step 1: You write the letter",
                "spoken": "Suppose you want to send a message to your friend. You open Gmail or Outlook on your phone. In tech, your email app is called an M U A, which simply means your personal mailbox.",
                "subtitle": "Your app (Gmail / Outlook) = MUA. You write the letter and hit Send.",
            },
            {
                "anim": "journey_postoffice",
                "heading": "Step 2: Dropped at your Post Office",
                "spoken": "Your phone does not drive to your friend's house. It hands the letter to your company's post office server over port 587. That server is called an M T A, or mail transfer agent.",
                "subtitle": "Your mail server (MTA) picks up your letter on port 587.",
            },
            {
                "anim": "journey_dns_mx",
                "heading": "Step 3: Checking the Phonebook",
                "spoken": "Your post office checks the public phonebook, called D N S, asking: where is the receiving post office for gmail dot com? The phonebook answers with an M X record.",
                "subtitle": "DNS Phonebook replies with the MX record (destination mail server).",
            },
            {
                "anim": "journey_deliver",
                "heading": "Step 4: Handshake on Port 25",
                "spoken": "Finally, the two post offices talk using a simple text language called S M T P over port 25, and your friend gets the email in their inbox.",
                "subtitle": "Servers speak SMTP on port 25 -> Letter lands in friend's Inbox!",
            },
        ],
    },
    {
        "id": "comp-02-two-addresses",
        "num": "02",
        "title": "Two Addresses: Outer Envelope vs Inner Letter",
        "tagline": "Why every email has two 'From' addresses—and why hackers abuse it.",
        "scenes": [
            {
                "anim": "two_outer",
                "heading": "Address #1: Outside the Envelope",
                "spoken": "Every email secretly has two sender addresses, just like a physical courier. Written on the outside envelope is the return address, called Return-Path. Only mail servers look at it, in case the letter bounces.",
                "subtitle": "Outer Envelope = Return-Path (hidden from normal users, used for bounces).",
            },
            {
                "anim": "two_inner",
                "heading": "Address #2: Inside the Letter",
                "spoken": "Printed on the letterhead inside is the visible From address. This is the only name and email that your friend actually sees on their phone screen.",
                "subtitle": "Inner Letterhead = Visible From: header (what humans see in Inbox!).",
            },
            {
                "anim": "two_mismatch",
                "heading": "The 1980s Design Flaw",
                "spoken": "Here is the crazy part: normal email never checks if the outside envelope matches the inside letterhead! They can be totally different.",
                "subtitle": "SMTP never forces Return-Path and visible From: to match.",
            },
            {
                "anim": "two_spoof",
                "heading": "How a Hacker Fakes HDFC Bank",
                "spoken": "So a hacker puts their own server on the outside envelope, writes From: support at hdfc bank inside, and without extra security, your inbox displays HDFC Bank!",
                "subtitle": "Without SPF, DKIM & DMARC, anyone can write any From: address.",
            },
        ],
    },
    {
        "id": "comp-03-dns-records",
        "num": "03",
        "title": "DNS Basics for Email (A, MX, TXT, CNAME, TTL)",
        "tagline": "The internet's public notice board where all email rules live.",
        "scenes": [
            {
                "anim": "dns_a_mx",
                "heading": "A, AAAA, and MX Records",
                "spoken": "Think of D N S like a public directory for every company domain. An A record gives the server's I P v4 street address, A A A A gives its I P v6 address, and an M X record points to the company's mail room.",
                "subtitle": "A = IPv4 address | AAAA = IPv6 address | MX = Mail room server",
            },
            {
                "anim": "dns_txt_cname",
                "heading": "TXT Sticky Notes & CNAME Shortcuts",
                "spoken": "A T X T record is just a public sticky note on the notice board—this is where S P F, D K I M, and DMARC rules are written. A C NAME is an alias sign that says: look over at this other address instead.",
                "subtitle": "TXT = security rule notes | CNAME = forwarding alias to another name",
            },
            {
                "anim": "dns_ttl_nx",
                "heading": "TTL Timer & NXDOMAIN",
                "spoken": "T T L is a timer telling servers how many seconds to remember an answer before checking again. And if you ask for a name that does not exist, D N S replies N X DOMAIN.",
                "subtitle": "TTL = cache timer (propagation wait) | NXDOMAIN = name does not exist",
            },
            {
                "anim": "dns_gotchas",
                "heading": "3 Classic DNS Panel Mistakes",
                "spoken": "Customers make three classic mistakes in panels: accidentally doubling their domain name, pasting huge D K I M keys without splitting at 255 characters, or leaving Cloudflare's orange proxy cloud turned on for mail C NAMEs.",
                "subtitle": "Watch for: auto-append doubling, >255 char split, & Cloudflare Grey Cloud!",
            },
        ],
    },
    {
        "id": "comp-04-reverse-dns",
        "num": "04",
        "title": "Reverse DNS (PTR & FCrDNS)",
        "tagline": "The caller-ID double-check that stops servers from looking shady.",
        "scenes": [
            {
                "anim": "ptr_forward_vs_back",
                "heading": "Normal vs Reverse Lookup",
                "spoken": "Normally, you give D N S a name like mail dot acme dot in and get back an I P number. Reverse D N S, called a P T R record, does the opposite: you hand it an I P number and ask who owns it.",
                "subtitle": "A record: Name -> IP | PTR record: IP -> Name",
            },
            {
                "anim": "ptr_flip",
                "heading": "Why the IP Gets Flipped Backwards",
                "spoken": "To ask D N S about I P 192 dot 0 dot 2 dot 10, you flip the numbers backwards into 10 dot 2 dot 0 dot 192 dot in-addr dot arpa, because D N S always reads from specific on the left to general on the right.",
                "subtitle": "192.0.2.10 -> 10.2.0.192.in-addr.arpa. (reads right-to-left!)",
            },
            {
                "anim": "ptr_fcrdns",
                "heading": "The Full Circle Check (FCrDNS)",
                "spoken": "Smart mail servers do a full circle check called F C r D N S: first IP to hostname via P T R, then hostname back to the exact same IP via an A record. If both match, the mail server is trusted!",
                "subtitle": "FCrDNS: IP -> PTR Name -> A Record -> Same IP = Trusted!",
            },
        ],
    },
    {
        "id": "comp-05-spf",
        "num": "05",
        "title": "SPF (Sender Policy Framework)",
        "tagline": "The public guest list of which delivery trucks may send for you.",
        "scenes": [
            {
                "anim": "spf_guestlist",
                "heading": "Checking the Truck's License Plate",
                "spoken": "S P F is a guest list published in a T X T record on your domain. When a courier truck arrives at Gmail, Gmail looks at the truck's I P address and checks if that IP is on the Return-Path domain's S P F guest list.",
                "subtitle": "SPF checks: Is sending server IP on Return-Path domain's v=spf1 list?",
            },
            {
                "anim": "spf_mechanisms",
                "heading": "Direct Numbers vs Referrals",
                "spoken": "Direct I P ranges like ip4 and ip6 cost zero extra lookups. But words like include, a, mx, redirect, exists, and ptr tell Gmail to go make extra D N S phone calls to check other lists.",
                "subtitle": "ip4/ip6 = 0 lookups | include, a, mx, redirect, exists, ptr = +1 lookup each",
            },
            {
                "anim": "spf_ten_limit",
                "heading": "The Strict 10-Lookup Limit",
                "spoken": "To stop hackers from overloading servers, S P F allows at most 10 D N S lookups total, including nested includes. If a domain hits 11 lookups, Gmail throws an S P F PermError and fails the email!",
                "subtitle": "11+ DNS lookups = SPF PermError! Fix with SPF flattening or subdomains.",
            },
            {
                "anim": "spf_all",
                "heading": "SoftFail (~all) vs HardFail (-all)",
                "spoken": "At the end of the list, dash all means hard fail and reject strangers, while tilde all means soft fail: mark it suspicious, and let DMARC make the final decision.",
                "subtitle": "~all (SoftFail) is best once DMARC is on; never publish two v=spf1 lines!",
            },
        ],
    },
    {
        "id": "comp-06-dkim",
        "num": "06",
        "title": "DKIM (The Tamper-Proof Wax Seal)",
        "tagline": "A cryptographic signature proving the letter wasn't altered in transit.",
        "scenes": [
            {
                "anim": "dkim_sign",
                "heading": "Stamping with a Private Key",
                "spoken": "D K I M works like a royal wax seal. Before sending an email, your server uses a secret Private Key to stamp a mathematical signature, called D K I M Signature, onto the letter.",
                "subtitle": "Sender signs email with secret Private Key (RSA-256) -> DKIM-Signature header.",
            },
            {
                "anim": "dkim_selector",
                "heading": "Selectors & Public Key Lookup",
                "spoken": "A tag called a selector, like s1, tells the receiver where to find the matching Public Key in D N S, at s1 dot underscore domainkey dot yourdomain. Using selectors lets you rotate keys safely or let different tools sign.",
                "subtitle": "Receiver fetches Public Key from s1._domainkey.domain.com in DNS.",
            },
            {
                "anim": "dkim_bh",
                "heading": "Two Seals: Body Hash (bh=) & Signature (b=)",
                "spoken": "D K I M creates two fingerprints: b h hashes only the message body, and b signs the headers plus that body hash. If a server adds a legal footer on the way, b h breaks immediately!",
                "subtitle": "bh= = fingerprint of body | b= = encrypted seal of headers + bh=",
            },
            {
                "anim": "dkim_canon",
                "heading": "Simple vs Relaxed Folding",
                "spoken": "Because relays sometimes tweak blank spaces, D K I M uses canonicalization. Simple mode fails if even one space changes, while relaxed slash relaxed cleans up minor spacing first so transit edits don't break your seal.",
                "subtitle": "Use c=relaxed/relaxed so harmless relay whitespace doesn't break DKIM.",
            },
        ],
    },
    {
        "id": "comp-07-dmarc",
        "num": "07",
        "title": "DMARC (The Security Guard & Alignment)",
        "tagline": "Making sure the visible From: name actually matches the truck or wax seal.",
        "scenes": [
            {
                "anim": "dmarc_gap",
                "heading": "The Missing Link Before DMARC",
                "spoken": "Wait: earlier we saw S P F checks the outer envelope, and D K I M checks the wax seal. Neither of them checked whether the visible From address that humans read actually matched!",
                "subtitle": "SPF & DKIM pass for their own domains—DMARC ties them to visible From:!",
            },
            {
                "anim": "dmarc_align",
                "heading": "Alignment (The Matching Rule)",
                "spoken": "DMARC adds one golden rule called Alignment: the visible From domain must match EITHER the S P F Return-Path domain OR the D K I M signing domain. Relaxed alignment allows subdomains; strict demands an exact match.",
                "subtitle": "DMARC PASS = (SPF Pass + Align) OR (DKIM Pass + Align).",
            },
            {
                "anim": "dmarc_policy",
                "heading": "The 3 Policies: None, Quarantine, Reject",
                "spoken": "DMARC gives you three safety levels: p equals none only watches and logs; p equals quarantine sends fakes to spam; and p equals reject blocks fakes completely at the door.",
                "subtitle": "Safe rollout: p=none -> p=quarantine (pct=10..100) -> p=reject!",
            },
        ],
    },
    {
        "id": "comp-08-dmarc-reports",
        "num": "08",
        "title": "DMARC Reports (rua vs ruf)",
        "tagline": "How ProDMARC sees every legitimate and spoofed sender across the world.",
        "scenes": [
            {
                "anim": "rep_rua",
                "heading": "rua = Daily Attendance Sheet (XML)",
                "spoken": "Every day, Gmail and Outlook send r u a aggregate reports back to ProDMARC. Think of r u a as an attendance spreadsheet: which I Ps sent mail using your domain, how many passed, and how many failed—with zero private message text.",
                "subtitle": "rua = Daily XML summary counts (IPs, pass/fail). Backbone of ProDMARC!",
            },
            {
                "anim": "rep_ruf",
                "heading": "ruf = Forensic Failure Sample",
                "spoken": "R u f stands for forensic reports—individual copies of failing emails sent right away. Because r u f can expose personal data, big providers like Gmail and Microsoft rarely send them due to privacy laws like G D P R.",
                "subtitle": "ruf = Real-time failure sample (rarely sent by Gmail/O365 due to privacy).",
            },
            {
                "anim": "rep_workflow",
                "heading": "Why Reports Come Before Enforcement",
                "spoken": "Before turning on p equals reject, a ProDMARC consultant reads r u a reports on p equals none to spot every legitimate marketing or billing tool so nothing important gets blocked!",
                "subtitle": "Audit rua on p=none -> Fix every real vendor -> Then move to p=reject.",
            },
        ],
    },
    {
        "id": "comp-09-forwarding-arc",
        "num": "09",
        "title": "Forwarding, SRS & ARC",
        "tagline": "Why auto-forwarding breaks SPF, and how SRS & ARC rescue real emails.",
        "scenes": [
            {
                "anim": "fwd_break_spf",
                "heading": "Why Auto-Forwarding Breaks SPF",
                "spoken": "Suppose a vendor emails your partner, and your partner auto-forwards that letter to your Gmail. Gmail sees your partner's truck I P, not the vendor's IP, so S P F fails!",
                "subtitle": "Forwarder's IP isn't in original vendor's SPF list -> SPF fails at Gmail.",
            },
            {
                "anim": "fwd_dkim",
                "heading": "When DKIM Saves It (or Breaks Too)",
                "spoken": "If the forwarder didn't change the letter, the D K I M wax seal stays intact and saves DMARC. But if a mailing list adds an unsubscribe footer, it cracks the wax seal too!",
                "subtitle": "Untouched body -> DKIM saves DMARC | Modified footer -> DKIM breaks too!",
            },
            {
                "anim": "fwd_srs_arc",
                "heading": "Two Fixes: SRS & ARC Notary",
                "spoken": "Forwarders fix this in two ways: S R S rewrites the outer envelope to the forwarder's own address so S P F passes, while A R C acts like a notary stamp proving the email passed S P F and D K I M before it was forwarded.",
                "subtitle": "SRS rewrites Return-Path | ARC chains signed pass stamps across hops.",
            },
        ],
    },
    {
        "id": "comp-10-bimi",
        "num": "10",
        "title": "BIMI (Brand Logo in the Inbox)",
        "tagline": "Displaying your verified company logo next to your emails.",
        "scenes": [
            {
                "anim": "bimi_what",
                "heading": "What BIMI Does",
                "spoken": "Have you ever seen a company's official logo appear right beside their email in Gmail or Apple Mail? That is B I M I—it gives users instant visual proof the email is genuine.",
                "subtitle": "BIMI = Verified Brand Logo inside Gmail / Yahoo / Apple Mail.",
            },
            {
                "anim": "bimi_prereq",
                "heading": "Strict Requirements Before BIMI Works",
                "spoken": "You cannot cheat your way into B I M I. First, your DMARC policy must already be enforced at p equals quarantine 100 percent or p equals reject. P equals none will never qualify!",
                "subtitle": "Prerequisite #1: DMARC at p=quarantine (pct=100) or p=reject.",
            },
            {
                "anim": "bimi_dns",
                "heading": "SVG Tiny PS Logo + VMC Certificate",
                "spoken": "Second, you host a special square logo in S V G Tiny P S format over HTTPS, get a Verified Mark Certificate for trademarked logos, and publish a default dot underscore bimi T X T record in D N S.",
                "subtitle": "default._bimi TXT -> points to SVG Tiny PS logo + VMC/CMC certificate.",
            },
        ],
    },
    {
        "id": "comp-11-mtasts-tlsrpt",
        "num": "11",
        "title": "MTA-STS & TLS-RPT",
        "tagline": "Locking the mail truck with encryption and getting alerts if it breaks.",
        "scenes": [
            {
                "anim": "mtasts_problem",
                "heading": "The Downgrade Attack Problem",
                "spoken": "Normal mail servers try to use encrypted T L S, called STARTTLS. But an attacker sitting on the network can shout: I don't support encryption! and force servers to send email in plain readable text.",
                "subtitle": "Without MTA-STS, a network attacker can strip STARTTLS encryption.",
            },
            {
                "anim": "mtasts_fix",
                "heading": "MTA-STS: The Armored Truck Rule",
                "spoken": "M T A S T S stops that completely. You publish an underscore mta-sts record in D N S and a policy file over HTTPS listing your real mail server names. Senders cache it and refuse to deliver without valid encryption!",
                "subtitle": "_mta-sts TXT + https://mta-sts.domain/.well-known/mta-sts.txt",
            },
            {
                "anim": "tlsrpt_flow",
                "heading": "TLS-RPT: Encryption Failure Alerts",
                "spoken": "Before switching M T A S T S from testing to enforce, you add a T L S R P T record at underscore smtp dot underscore tls. Whenever an external server hits a bad certificate, it emails you a daily JSON report.",
                "subtitle": "_smtp._tls TXT -> daily JSON reports while testing MTA-STS safely.",
            },
        ],
    },
    {
        "id": "comp-12-bec-dangling-dns",
        "num": "12",
        "title": "BEC, Lookalike Domains & Dangling DNS",
        "tagline": "Why scammers bypass DMARC—and how Attack Surface Monitoring catches them.",
        "scenes": [
            {
                "anim": "bec_display",
                "heading": "Display-Name Spoofing & Lookalikes",
                "spoken": "Even with DMARC p equals reject, scammers still send Business Email Compromise attacks! They put your C E O's name on a free gmail account, or register a lookalike domain like a c m e hyphen pay dot in, which passes their own DMARC.",
                "subtitle": 'DMARC stops @acme.in spoofs, NOT "CEO" <evil@gmail.com> or acrne.in!',
            },
            {
                "anim": "dangling_cname",
                "heading": "Dangling DNS (Abandoned Subdomains)",
                "spoken": "Dangling D N S happens when a company deletes a cloud website, like an Azure app, but forgets to remove the C NAME record pointing to it. That dead target returns N X DOMAIN—so a hacker can claim that exact cloud name and hijack your subdomain!",
                "subtitle": "Orphaned CNAME -> NXDOMAIN -> Attacker claims cloud host & hijacks subdomain!",
            },
            {
                "anim": "asm_defense",
                "heading": "How ProDMARC & ASM Catch Both",
                "spoken": "That is why Attack Surface Monitoring scans continuously for dangling N X DOMAIN records and lookalike domains, while email gateways block Reply-To mismatches and display-name impersonation.",
                "subtitle": "ASM finds Dangling DNS & lookalikes; gateways catch BEC display names.",
            },
        ],
    },
]


def get_duration(path: Path) -> float:
    out = subprocess.check_output(["afinfo", str(path)], text=True)
    m = re.search(r"estimated duration:\s*([0-9.]+)\s*sec", out)
    return float(m.group(1)) if m else 6.0


def main() -> None:
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    manifest = []

    for comp in COMPONENTS:
        comp_dir = AUDIO_DIR / comp["id"]
        comp_dir.mkdir(parents=True, exist_ok=True)
        scene_entries = []
        for idx, sc in enumerate(comp["scenes"], start=1):
            m4a_path = comp_dir / f"scene-{idx:02d}.m4a"
            subprocess.run(
                [
                    "say",
                    "-v",
                    "Rishi",
                    "-r",
                    "162",
                    sc["spoken"],
                    "-o",
                    str(m4a_path),
                    "--data-format=aac",
                ],
                check=True,
            )
            dur = round(get_duration(m4a_path), 2)
            scene_entries.append(
                {
                    "anim": sc["anim"],
                    "heading": sc["heading"],
                    "subtitle": sc["subtitle"],
                    "spoken": sc["spoken"],
                    "audio": f"/audio/{comp['id']}/scene-{idx:02d}.m4a",
                    "duration": dur,
                }
            )
        total_sec = round(sum(s["duration"] for s in scene_entries), 1)
        manifest.append(
            {
                "id": comp["id"],
                "num": comp["num"],
                "title": comp["title"],
                "tagline": comp["tagline"],
                "total_seconds": total_sec,
                "scenes": scene_entries,
            }
        )
        print(f"Generated {comp['id']}: {len(scene_entries)} scenes, {total_sec}s", flush=True)

    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"Wrote {MANIFEST_PATH} ({len(manifest)} components)")


if __name__ == "__main__":
    main()
