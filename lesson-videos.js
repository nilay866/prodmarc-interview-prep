(function () {
  "use strict";

  const NS = "http://www.w3.org/2000/svg";

  function el(tag, attrs, parent) {
    const node = document.createElementNS(NS, tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        node.setAttribute(k, String(v));
      }
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function addText(parent, x, y, text, opts) {
    const o = opts || {};
    const t = el(
      "text",
      {
        x,
        y,
        fill: o.fill || "#e2e8f0",
        "font-size": o.size || 13,
        "font-weight": o.weight || "600",
        "font-family": o.mono
          ? 'ui-monospace, SFMono-Regular, Menlo, monospace'
          : '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif',
        "text-anchor": o.anchor || "middle",
        "dominant-baseline": o.baseline || "middle",
      },
      parent
    );
    t.textContent = text;
    return t;
  }

  function drawNode(parent, x, y, w, h, title, sub, color) {
    const g = el("g", {}, parent);
    const c = color || "#38bdf8";
    el(
      "rect",
      {
        x: x - w / 2,
        y: y - h / 2,
        width: w,
        height: h,
        rx: 12,
        fill: "#111c33",
        stroke: c,
        "stroke-width": 2,
      },
      g
    );
    el(
      "rect",
      {
        x: x - w / 2,
        y: y - h / 2,
        width: w,
        height: 6,
        rx: 3,
        fill: c,
        opacity: 0.75,
      },
      g
    );
    addText(g, x, y - (sub ? 9 : 0), title, { size: 13, weight: "700", fill: "#f8fafc" });
    if (sub) {
      addText(g, x, y + 12, sub, { size: 11, weight: "500", fill: "#94a3b8", mono: true });
    }
    return g;
  }

  function drawArrow(parent, x1, y1, x2, y2, color, dashed) {
    const attrs = {
      x1,
      y1,
      x2,
      y2,
      stroke: color || "#475569",
      "stroke-width": 2.5,
      "stroke-linecap": "round",
    };
    if (dashed) attrs["stroke-dasharray"] = "6 5";
    return el("line", attrs, parent);
  }

  function drawBadge(parent, x, y, text, bg, fg) {
    const w = Math.max(92, text.length * 7.6 + 22);
    const g = el("g", {}, parent);
    el(
      "rect",
      {
        x: x - w / 2,
        y: y - 14,
        width: w,
        height: 28,
        rx: 14,
        fill: bg || "#0f766e",
        stroke: fg || "#5eead4",
        "stroke-width": 1.5,
      },
      g
    );
    addText(g, x, y + 1, text, { size: 12, weight: "700", fill: fg || "#f0fdfa", mono: true });
    return g;
  }

  function drawEnvelope(parent, label, color, sub) {
    const g = el("g", {}, parent);
    const c = color || "#38bdf8";
    el(
      "rect",
      {
        x: -34,
        y: -20,
        width: 68,
        height: 40,
        rx: 6,
        fill: "#0b1220",
        stroke: c,
        "stroke-width": 2.2,
      },
      g
    );
    el(
      "polyline",
      {
        points: "-33,-18 0,4 33,-18",
        fill: "none",
        stroke: c,
        "stroke-width": 2,
      },
      g
    );
    if (label) {
      addText(g, 0, -28, label, { size: 11, weight: "700", fill: c, mono: true });
    }
    if (sub) {
      addText(g, 0, 30, sub, { size: 10.5, weight: "600", fill: "#cbd5e1", mono: true });
    }
    return g;
  }

  function drawBox(parent, x, y, w, h, lines, borderColor) {
    const g = el("g", {}, parent);
    el(
      "rect",
      {
        x,
        y,
        width: w,
        height: h,
        rx: 10,
        fill: "#090f1d",
        stroke: borderColor || "#334155",
        "stroke-width": 1.8,
      },
      g
    );
    lines.forEach((item, idx) => {
      const txt = typeof item === "string" ? item : item.t;
      const fill = (typeof item === "object" && item.c) || "#cbd5e1";
      addText(g, x + 14, y + 22 + idx * 21, txt, {
        anchor: "start",
        size: 12,
        mono: true,
        fill,
        weight: "600",
      });
    });
    return g;
  }

  function lerp(a, b, t) {
    return a + (b - a) * Math.max(0, Math.min(1, t));
  }

  function ease(t) {
    const x = Math.max(0, Math.min(1, t));
    return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  }

  function move(node, x, y) {
    node.setAttribute("transform", `translate(${x.toFixed(1)}, ${y.toFixed(1)})`);
  }

  const LESSONS_ANIM = {
    "lesson-01-email-journey-spoofing": {
      title: "Animated Walkthrough: How Email Travels & Why Spoofing Works",
      scenes: [
        {
          duration: 7500,
          label: "Scene 1/4: Writing & Submitting",
          analogy: "Analogy: Dropping your letter at your local post office.",
          caption: "Your mail app (MUA) submits the draft over Port 587 to your Outbound Mail Server (MTA).",
          draw(stage, p) {
            drawNode(stage, 140, 210, 160, 78, "Your App (MUA)", "Outlook / Gmail", "#38bdf8");
            drawNode(stage, 430, 210, 175, 78, "Your Post Office", "Outbound MTA", "#818cf8");
            drawNode(stage, 690, 210, 140, 78, "Public DNS", "Address Book", "#34d399");
            drawArrow(stage, 220, 210, 342, 210, "#38bdf8");
            drawArrow(stage, 518, 210, 620, 210, "#34d399", true);
            addText(stage, 280, 190, "TCP 587", { size: 11, fill: "#38bdf8", mono: true });
            const env = drawEnvelope(stage, "Draft", "#38bdf8");
            move(env, lerp(140, 430, ease(p * 1.15)), 210);
          },
        },
        {
          duration: 7500,
          label: "Scene 2/4: DNS MX Lookup",
          analogy: "Analogy: Checking the phonebook for the recipient's post office.",
          caption: "Outbound MTA asks DNS for the MX record of client.com and gets mail1.client.com.",
          draw(stage, p) {
            drawNode(stage, 170, 160, 175, 76, "Outbound MTA", "acme.in", "#818cf8");
            drawNode(stage, 610, 160, 185, 76, "Public DNS", "MX ? client.com", "#34d399");
            drawArrow(stage, 258, 145, 517, 145, "#fbbf24");
            drawArrow(stage, 517, 175, 258, 175, "#34d399");
            addText(stage, 388, 127, "Query: MX client.com", { size: 11.5, fill: "#fbbf24", mono: true });
            addText(stage, 388, 195, "Reply: mail1.client.com -> 203.0.113.5", { size: 11.5, fill: "#34d399", mono: true });
            const dot = el("circle", { r: 7, fill: p < 0.5 ? "#fbbf24" : "#34d399" }, stage);
            if (p < 0.5) move(dot, lerp(260, 515, ease(p * 2)), 145);
            else move(dot, lerp(515, 260, ease((p - 0.5) * 2)), 175);
            drawBox(stage, 160, 260, 480, 100, [
              { t: "client.com.   MX   10  mail1.client.com.", c: "#34d399" },
              { t: "mail1.client.com.  A   203.0.113.5", c: "#38bdf8" },
              { t: "Port 25 (SMTP) is now open for server-to-server delivery.", c: "#94a3b8" },
            ]);
          },
        },
        {
          duration: 8500,
          label: "Scene 3/4: Two Addresses (Envelope vs Letter)",
          analogy: "Analogy: Outer courier envelope vs inner paper letterhead.",
          caption: "SMTP sends TWO separate sender addresses: MAIL FROM (outer bounce) and From: (what humans see).",
          draw(stage, p) {
            drawNode(stage, 150, 140, 165, 74, "Outbound MTA", "Port 25 SMTP", "#818cf8");
            drawNode(stage, 650, 140, 165, 74, "Receiver MTA", "mail1.client.com", "#34d399");
            drawArrow(stage, 232, 140, 567, 140, "#38bdf8");
            const env = drawEnvelope(stage, "SMTP DATA", "#38bdf8");
            move(env, lerp(240, 555, ease(p)), 140);
            drawBox(stage, 120, 225, 560, 155, [
              { t: "--- OUTER ENVELOPE (Hidden in Inbox) ---", c: "#fbbf24" },
              { t: "MAIL FROM: <bounces@acme.in>        (RFC 5321.MailFrom)", c: "#f8fafc" },
              { t: "--- INNER LETTERHEAD (Shown to User!) ---", c: "#38bdf8" },
              { t: 'From: "Nilay" <nilay@acme.in>       (RFC 5322.From)', c: "#34d399" },
              { t: "Problem: SMTP never checks if these two match!", c: "#f472b6" },
            ], "#38bdf8");
          },
        },
        {
          duration: 8500,
          label: "Scene 4/4: Why Anyone Can Spoof Without Auth",
          analogy: "Analogy: Writing 'CEO, BigBank' inside a plain envelope with zero ID check.",
          caption: "Without SPF/DKIM/DMARC, an attacker puts ceo@bank.com in From: and the inbox trusts it.",
          draw(stage, p) {
            drawNode(stage, 130, 150, 165, 74, "Attacker Server", "evil-host.ru", "#f43f5e");
            drawNode(stage, 440, 150, 175, 74, "Receiver MTA", "No Auth Enabled", "#fbbf24");
            drawNode(stage, 690, 150, 140, 74, "Victim Inbox", "Sees Fake CEO!", "#f43f5e");
            drawArrow(stage, 212, 150, 352, 150, "#f43f5e");
            drawArrow(stage, 528, 150, 620, 150, "#f43f5e");
            const env = drawEnvelope(stage, "SPOOF!", "#f43f5e");
            move(env, lerp(140, 680, ease(p)), 150);
            drawBox(stage, 130, 245, 540, 130, [
              { t: "MAIL FROM: <hacker@evil-host.ru>    (Attacker bounce)", c: "#94a3b8" },
              { t: 'From: "CEO" <ceo@yourbank.com>      (FORGED!)', c: "#fda4af" },
              { t: "Inbox displays:  From: CEO <ceo@yourbank.com>", c: "#fbbf24" },
              { t: "Next lessons fix this with SPF, DKIM, and DMARC.", c: "#34d399" },
            ], "#f43f5e");
          },
        },
      ],
    },

    "lesson-02-dns-for-email": {
      title: "Animated Walkthrough: DNS Records & Classic Panel Traps",
      scenes: [
        {
          duration: 8000,
          label: "Scene 1/4: The 5 Email DNS Record Types",
          analogy: "Analogy: Street address (A/AAAA), Mailroom sign (MX), Alias (CNAME), Sticky note (TXT).",
          caption: "Email uses A/AAAA for IPs, MX for where mail goes, CNAME for forwarding names, and TXT for security rules.",
          draw(stage, p) {
            drawNode(stage, 400, 72, 230, 58, "DNS Phonebook", "acme.in Zone", "#38bdf8");
            const items = [
              ["A", "IPv4: 203.0.113.5", "#38bdf8", 125],
              ["AAAA", "IPv6: 2001:db8::5", "#818cf8", 262],
              ["MX", "10 mail.acme.in", "#34d399", 400],
              ["CNAME", "alias -> target", "#fbbf24", 538],
              ["TXT", "v=spf1 / v=DMARC1", "#f472b6", 675],
            ];
            items.forEach(([t, s, c, x], idx) => {
              const active = Math.floor(p * 5) === idx;
              drawArrow(stage, 400, 101, x, 200, active ? c : "#334155");
              drawNode(stage, x, 250, 124, 92, t, s, active ? c : "#475569");
            });
            addText(stage, 400, 355, "Every email security check (SPF, DKIM, DMARC) lives in DNS records!", {
              size: 13,
              fill: "#cbd5e1",
            });
          },
        },
        {
          duration: 7500,
          label: "Scene 2/4: TTL Caching & NXDOMAIN (RCODE 3)",
          analogy: "Analogy: TTL is how long you keep a sticky note before re-checking; NXDOMAIN means 'No such house'.",
          caption: "Resolvers cache records for TTL seconds. Missing domains return NXDOMAIN (RCODE 3).",
          draw(stage, p) {
            drawNode(stage, 160, 155, 170, 76, "DNS Resolver", "Caches for TTL", "#38bdf8");
            drawNode(stage, 620, 155, 190, 76, "Authoritative DNS", "Owner's Panel", "#34d399");
            drawArrow(stage, 245, 155, 525, 155, "#fbbf24", true);
            const ttl = Math.max(0, Math.round(300 * (1 - p)));
            drawBadge(stage, 385, 118, `TTL: ${ttl}s`, "#1e293b", "#fbbf24");
            drawBox(stage, 120, 235, 560, 140, [
              { t: "TTL = 300s -> Wait up to 5 mins for edits to propagate globally", c: "#38bdf8" },
              { t: "status: NOERROR -> Record exists", c: "#34d399" },
              { t: "status: NXDOMAIN (RCODE 3) -> Domain/subdomain does NOT exist!", c: "#f43f5e" },
              { t: "(Wait: Dangling CNAME -> NXDOMAIN is a huge takeover risk!)", c: "#fbbf24" },
            ]);
          },
        },
        {
          duration: 8000,
          label: "Scene 3/4: Reverse DNS (PTR) & FCrDNS",
          analogy: "Analogy: Checking both ways: 'Does this phone number match the caller's name, and back again?'",
          caption: "PTR flips IPv4 octets under .in-addr.arpa. FCrDNS confirms IP -> Hostname -> same IP.",
          draw(stage, p) {
            drawNode(stage, 150, 145, 175, 76, "192.0.2.10", "Sending IP", "#38bdf8");
            drawNode(stage, 630, 145, 200, 76, "mail.acme.in", "PTR Hostname", "#34d399");
            drawArrow(stage, 238, 126, 530, 126, "#fbbf24");
            drawArrow(stage, 530, 165, 238, 165, "#34d399");
            addText(stage, 385, 108, "1) PTR: 10.2.0.192.in-addr.arpa.", { size: 11.5, fill: "#fbbf24", mono: true });
            addText(stage, 385, 185, "2) Forward A: mail.acme.in -> 192.0.2.10", { size: 11.5, fill: "#34d399", mono: true });
            const dot = el("circle", { r: 7, fill: p < 0.5 ? "#fbbf24" : "#34d399" }, stage);
            if (p < 0.5) move(dot, lerp(240, 525, ease(p * 2)), 126);
            else move(dot, lerp(525, 240, ease((p - 0.5) * 2)), 165);
            if (p > 0.75) drawBadge(stage, 385, 250, "FCrDNS PASS!", "#064e3b", "#34d399");
            drawBox(stage, 145, 285, 510, 90, [
              { t: "Why flip IPv4? DNS reads hierarchy right-to-left (.arpa -> 192 -> 0 -> 2 -> 10)", c: "#cbd5e1" },
              { t: "Missing PTR / FCrDNS mismatch -> Spam / 550 bounce!", c: "#fda4af" },
            ]);
          },
        },
        {
          duration: 8500,
          label: "Scene 4/4: 3 Classic DNS Panel Gotchas",
          analogy: "Analogy: Typos on the public directory form that silently break delivery.",
          caption: "Watch out for >255-char DKIM splits, panel auto-append doubling, and Cloudflare orange-cloud proxy.",
          draw(stage, p) {
            drawBox(stage, 75, 70, 650, 92, [
              { t: "1. Auto-Append Bug: typing '_dmarc.acme.in' in GoDaddy/cPanel", c: "#fbbf24" },
              { t: "   Creates: _dmarc.acme.in.acme.in   -> BROKEN! Type only '_dmarc'", c: p > 0.2 ? "#f43f5e" : "#94a3b8" },
            ], "#fbbf24");
            drawBox(stage, 75, 178, 650, 92, [
              { t: "2. >255-Char DKIM Key: single long TXT string gets rejected/truncated", c: "#38bdf8" },
              { t: '   Fix: split into quoted chunks: "v=DKIM1; p=MIIBIj..." "ANBgk..."', c: p > 0.5 ? "#34d399" : "#94a3b8" },
            ], "#38bdf8");
            drawBox(stage, 75, 286, 650, 92, [
              { t: "3. Cloudflare Proxy (Orange Cloud) on DKIM CNAME", c: "#f97316" },
              { t: "   Fix: switch DKIM CNAMEs to DNS-Only (Grey Cloud)!", c: p > 0.75 ? "#34d399" : "#94a3b8" },
            ], "#f97316");
          },
        },
      ],
    },

    "lesson-03-spf": {
      title: "Animated Walkthrough: SPF (RFC 7208) & the 10-Lookup Limit",
      scenes: [
        {
          duration: 7500,
          label: "Scene 1/4: Checking the Outer Envelope IP",
          analogy: "Analogy: Security guard checks the courier van's license plate against the building's guest list.",
          caption: "Receiver checks the connecting server's IP against the domain in Return-Path (RFC 5321.MailFrom).",
          draw(stage, p) {
            drawNode(stage, 140, 175, 170, 82, "Sending Server", "IP: 203.0.113.45", "#38bdf8");
            drawNode(stage, 430, 175, 185, 82, "Receiver Guard", "Checks SPF (7208)", "#fbbf24");
            drawNode(stage, 690, 175, 145, 82, "DNS TXT", "v=spf1 ...", "#34d399");
            drawArrow(stage, 225, 175, 337, 175, "#38bdf8");
            drawArrow(stage, 523, 175, 617, 175, "#34d399", true);
            const env = drawEnvelope(stage, "Return-Path", "#fbbf24");
            move(env, lerp(140, 415, ease(Math.min(1, p * 1.4))), 175);
            if (p > 0.6) drawBadge(stage, 430, 275, "IP Match -> SPF PASS", "#064e3b", "#34d399");
            addText(stage, 400, 345, "Remember: SPF checks Return-Path domain, NOT the visible From: header!", {
              size: 13,
              fill: "#f472b6",
            });
          },
        },
        {
          duration: 8500,
          label: "Scene 2/4: SPF Mechanisms (0-Lookup vs DNS-Lookup)",
          analogy: "Analogy: Direct badge numbers (0 lookups) vs 'go call another office' referrals (costs lookups).",
          caption: "ip4 and ip6 cost 0 lookups. include, a, mx, redirect, exists, and ptr each cost DNS lookups.",
          draw(stage, p) {
            drawBox(stage, 75, 85, 650, 95, [
              { t: 'v=spf1 ip4:203.0.113.45 include:_spf.google.com mx ~all', c: "#34d399" },
              { t: "  |          |                  |                |   |", c: "#64748b" },
              { t: "version   0 lookups         +1 (+nested!)      +1  softfail", c: "#fbbf24" },
            ], "#34d399");
            drawBox(stage, 75, 200, 310, 165, [
              { t: "FREE (0 Lookups)", c: "#34d399" },
              { t: "• ip4:203.0.113.0/24", c: "#e2e8f0" },
              { t: "• ip6:2001:db8::/32", c: "#e2e8f0" },
              { t: "• all (~all / -all / ?all)", c: "#e2e8f0" },
            ], "#34d399");
            drawBox(stage, 415, 200, 310, 165, [
              { t: "COSTS LOOKUPS (Max 10!)", c: "#f43f5e" },
              { t: "• include:   • redirect=", c: "#e2e8f0" },
              { t: "• a          • mx", c: "#e2e8f0" },
              { t: "• exists:    • ptr (avoid!)", c: "#e2e8f0" },
            ], "#f43f5e");
          },
        },
        {
          duration: 8500,
          label: "Scene 3/4: The 10-Lookup Limit & PermError",
          analogy: "Analogy: The guard refuses to make more than 10 phone calls—on call #11, they reject the check.",
          caption: "Nested include: records add up fast! Lookup #11 triggers SPF PermError. Fix via SPF flattening or subdomains.",
          draw(stage, p) {
            const count = Math.min(11, Math.floor(p * 12) + 1);
            const over = count > 10;
            drawNode(stage, 160, 130, 180, 72, "include:google", "+4 lookups", "#38bdf8");
            drawNode(stage, 400, 130, 180, 72, "include:o365", "+3 lookups", "#818cf8");
            drawNode(stage, 640, 130, 180, 72, "include:saas + mx", "+4 lookups", over ? "#f43f5e" : "#fbbf24");
            drawBadge(
              stage,
              400,
              225,
              over ? `Lookups: ${count}/10 -> SPF PermError!` : `DNS Lookups: ${count} / 10`,
              over ? "#7f1d1d" : "#1e293b",
              over ? "#fda4af" : "#34d399"
            );
            drawBox(stage, 100, 270, 600, 105, [
              { t: "How to fix >10 lookups:", c: "#34d399" },
              { t: "1. Remove unused SaaS vendors & replace a/mx with explicit ip4 CIDRs", c: "#e2e8f0" },
              { t: "2. Isolate vendors on subdomains (mail.acme.in) or use SPF Flattening", c: "#e2e8f0" },
            ], over ? "#f43f5e" : "#334155");
          },
        },
        {
          duration: 7500,
          label: "Scene 4/4: ~all vs -all vs ?all",
          analogy: "Analogy: ~all = 'Suspicious, check his passport (DKIM/DMARC)'; -all = 'Slam the door immediately'.",
          caption: "Once DMARC is enforced, ~all (SoftFail) is often preferred so forwarded mail isn't dropped before DKIM runs.",
          draw(stage, p) {
            const cols = [
              ["-all (Fail)", "Hard fail", "Can break forwarded mail", "#f43f5e", 155],
              ["~all (SoftFail)", "Best with DMARC", "Lets DKIM save forwards", "#34d399", 400],
              ["?all (Neutral)", "No policy", "Avoid in production", "#fbbf24", 645],
            ];
            cols.forEach(([t, s, d, c, x], i) => {
              const hi = Math.floor(p * 3) === i;
              drawNode(stage, x, 175, 205, 110, t, s, hi ? c : "#475569");
              addText(stage, x, 260, d, { size: 12, fill: hi ? c : "#94a3b8" });
            });
            addText(stage, 400, 345, "Never publish two v=spf1 records on the same domain -> instant PermError!", {
              size: 13,
              fill: "#fda4af",
            });
          },
        },
      ],
    },

    "lesson-04-dkim": {
      title: "Animated Walkthrough: DKIM Cryptographic Wax Seals (RSA-256)",
      scenes: [
        {
          duration: 8000,
          label: "Scene 1/4: Signing with the Private Key",
          analogy: "Analogy: Sender melts a custom wax seal onto the letter using a secret stamp only they own.",
          caption: "Outbound server (e.g. Postfix + OpenDKIM) hashes body + headers and signs with its Private Key (RSA-256).",
          draw(stage, p) {
            drawNode(stage, 150, 175, 185, 84, "Postfix + OpenDKIM", "Holds Private Key", "#38bdf8");
            drawNode(stage, 640, 175, 185, 84, "Public DNS", "s1._domainkey TXT", "#34d399");
            drawArrow(stage, 243, 175, 547, 175, "#38bdf8");
            const env = drawEnvelope(stage, p > 0.45 ? "SEALED (RSA-256)" : "Unsigned", p > 0.45 ? "#34d399" : "#fbbf24");
            move(env, lerp(160, 460, ease(p)), 175);
            drawBox(stage, 110, 255, 580, 115, [
              { t: "DKIM-Signature: v=1; a=rsa-sha256; c=relaxed/relaxed;", c: "#38bdf8" },
              { t: "   d=acme.in; s=s1; h=From:To:Subject:Date;", c: "#34d399" },
              { t: "   bh=<Body Hash>; b=<Encrypted Signature>", c: "#fbbf24" },
            ], "#34d399");
          },
        },
        {
          duration: 8000,
          label: "Scene 2/4: Selector Lookup & Verification",
          analogy: "Analogy: Receiver looks up the sender's public wax-seal pattern in DNS using selector 's1'.",
          caption: "Receiver reads d=acme.in and s=s1, queries s1._domainkey.acme.in, and verifies b= with the Public Key.",
          draw(stage, p) {
            drawNode(stage, 160, 160, 175, 80, "Receiver MTA", "Reads d= & s=", "#818cf8");
            drawNode(stage, 620, 160, 200, 80, "DNS TXT", "s1._domainkey.acme.in", "#34d399");
            drawArrow(stage, 248, 142, 520, 142, "#fbbf24");
            drawArrow(stage, 520, 178, 248, 178, "#34d399");
            addText(stage, 384, 124, "Query: TXT s1._domainkey.acme.in", { size: 11.5, fill: "#fbbf24", mono: true });
            addText(stage, 384, 198, "Reply: v=DKIM1; k=rsa; p=MIIBIjAN...", { size: 11.5, fill: "#34d399", mono: true });
            const dot = el("circle", { r: 7, fill: p < 0.5 ? "#fbbf24" : "#34d399" }, stage);
            if (p < 0.5) move(dot, lerp(250, 515, ease(p * 2)), 142);
            else move(dot, lerp(515, 250, ease((p - 0.5) * 2)), 178);
            if (p > 0.72) drawBadge(stage, 400, 275, "Signature Valid -> DKIM PASS", "#064e3b", "#34d399");
            addText(stage, 400, 345, "Selectors let you rotate keys (s1 -> s2) or run multiple SaaS senders safely.", {
              size: 13,
              fill: "#cbd5e1",
            });
          },
        },
        {
          duration: 8000,
          label: "Scene 3/4: Why bh= (Body Hash) & b= Are Separate",
          analogy: "Analogy: One seal checks the contents inside (bh=); the outer lock seals the envelope+contents (b=).",
          caption: "Separating bh= lets receivers stream huge attachments AND tells admins instantly whether body or headers changed.",
          draw(stage, p) {
            drawBox(stage, 85, 95, 630, 115, [
              { t: "Step 1: Hash Email Body  ---> bh=47DEQpj8HBSa... (Body Fingerprint)", c: "#38bdf8" },
              { t: "Step 2: Hash Headers (From, Subject, bh=) + Sign ---> b=k9Lm2QpA...", c: "#34d399" },
            ], "#38bdf8");
            drawBadge(stage, 240, 260, p > 0.4 ? "bh= mismatch -> Body edited!" : "Checking bh= ...", "#7f1d1d", "#fda4af");
            drawBadge(stage, 560, 260, p > 0.65 ? "bh= OK, b= fail -> Header/Key!" : "Checking b= ...", "#78350f", "#fde68a");
            addText(stage, 400, 340, "Lab 1 clue: A gateway adding a legal footer changes the body -> bh= fails!", {
              size: 13,
              fill: "#fbbf24",
            });
          },
        },
        {
          duration: 7500,
          label: "Scene 4/4: Canonicalization (simple vs relaxed)",
          analogy: "Analogy: 'simple' rejects an extra folded crease; 'relaxed' ignores harmless transit whitespace.",
          caption: "c=relaxed/relaxed normalizes extra spaces and header folding so relay hops don't break DKIM.",
          draw(stage, p) {
            drawNode(stage, 220, 165, 250, 105, "c=simple/simple", "Strict byte-for-byte", "#f43f5e");
            drawNode(stage, 580, 165, 250, 105, "c=relaxed/relaxed", "Tolerates whitespace", "#34d399");
            addText(stage, 220, 250, "Extra space/line wrap -> FAIL", { size: 12.5, fill: "#fda4af" });
            addText(stage, 580, 250, "Extra space/line wrap -> PASS", { size: 12.5, fill: "#34d399" });
            if (p > 0.5) drawBadge(stage, 580, 315, "Recommended Best Practice", "#064e3b", "#34d399");
          },
        },
      ],
    },

    "lesson-05-dmarc": {
      title: "Animated Walkthrough: DMARC Alignment, Policies & Reports",
      scenes: [
        {
          duration: 8500,
          label: "Scene 1/4: The Alignment Bridge (RFC 5322.From)",
          analogy: "Analogy: Passport control ensures the name on the ID card (From:) matches the outer envelope OR wax seal!",
          caption: "SPF/DKIM only prove *some* domain passed. DMARC enforces ALIGNMENT with the visible From: domain.",
          draw(stage, p) {
            drawNode(stage, 400, 95, 255, 68, "Visible From: (RFC 5322)", "billing@acme.in", "#fbbf24");
            drawNode(stage, 200, 245, 245, 82, "SPF Pass + Align?", "Return-Path: @acme.in", "#38bdf8");
            drawNode(stage, 600, 245, 245, 82, "DKIM Pass + Align?", "DKIM d=acme.in", "#34d399");
            drawArrow(stage, 340, 129, 220, 204, "#38bdf8");
            drawArrow(stage, 460, 129, 580, 204, "#34d399");
            drawBadge(stage, 400, 245, "OR", "#1e293b", "#fbbf24");
            if (p > 0.55) drawBadge(stage, 400, 345, "Either Aligned Pass -> DMARC PASS!", "#064e3b", "#34d399");
          },
        },
        {
          duration: 7500,
          label: "Scene 2/4: Relaxed vs Strict Alignment",
          analogy: "Analogy: Relaxed accepts branch offices (mail.acme.in = acme.in); Strict demands exact match.",
          caption: "Default is relaxed (aspf=r; adkim=r). Strict (s) rejects even subdomains unless exact.",
          draw(stage, p) {
            drawNode(stage, 215, 165, 270, 110, "Relaxed (r) — Default", "mail.acme.in == acme.in", "#34d399");
            drawNode(stage, 585, 165, 270, 110, "Strict (s)", "acme.in == acme.in ONLY", "#818cf8");
            drawBox(stage, 125, 255, 550, 95, [
              { t: "From: billing@acme.in   |   DKIM d=mail.acme.in", c: "#cbd5e1" },
              { t: "adkim=r (Relaxed) -> PASS   |   adkim=s (Strict) -> FAIL", c: p > 0.5 ? "#fbbf24" : "#94a3b8" },
            ]);
          },
        },
        {
          duration: 8500,
          label: "Scene 3/4: Safe Rollout (none -> quarantine -> reject)",
          analogy: "Analogy: Watch traffic first (none), detain suspects (quarantine), then block impostors (reject).",
          caption: "Gradual rollout with pct= protects real mail. Note: p=reject; pct=10 quarantines the other 90%!",
          draw(stage, p) {
            const steps = [
              ["1. p=none", "Monitor Only", "#38bdf8", 150],
              ["2. p=quarantine", "Spam Folder (pct=10..100)", "#fbbf24", 400],
              ["3. p=reject", "Blocked at Door!", "#34d399", 650],
            ];
            drawArrow(stage, 240, 175, 310, 175, "#475569");
            drawArrow(stage, 490, 175, 560, 175, "#475569");
            steps.forEach(([t, s, c, x], i) => {
              const active = Math.floor(p * 3) >= i;
              drawNode(stage, x, 175, 190, 95, t, s, active ? c : "#475569");
            });
            addText(stage, 400, 315, "Never jump straight to p=reject without inventorying rua reports first!", {
              size: 13,
              fill: "#fda4af",
            });
          },
        },
        {
          duration: 7500,
          label: "Scene 4/4: rua (Aggregate) vs ruf (Forensic)",
          analogy: "Analogy: rua = daily attendance sheet; ruf = photo of each rejected visitor.",
          caption: "ProDMARC ingests daily rua XML summaries. Gmail/Microsoft drop ruf due to privacy/GDPR.",
          draw(stage, p) {
            drawNode(stage, 210, 160, 260, 105, "rua (Aggregate XML)", "Daily IP & pass/fail counts", "#34d399");
            drawNode(stage, 590, 160, 260, 105, "ruf (Forensic Sample)", "Individual failed headers", "#fbbf24");
            drawBox(stage, 100, 250, 600, 105, [
              { t: "v=DMARC1; p=reject; rua=mailto:dmarc@prodmarc.in; ruf=mailto:forensic@...", c: "#38bdf8" },
              { t: "rua: Zero email body/PII -> Backbone of ProDMARC dashboards", c: "#34d399" },
              { t: "ruf: Restricted by major mailbox providers (GDPR/privacy)", c: "#fda4af" },
            ]);
          },
        },
      ],
    },

    "lesson-06-forwarding-arc": {
      title: "Animated Walkthrough: Why Forwarding Breaks SPF & How ARC Saves It",
      scenes: [
        {
          duration: 8000,
          label: "Scene 1/4: How Auto-Forwarding Breaks SPF",
          analogy: "Analogy: Your friend forwards a letter in a new van—the destination sees your friend's plate, not the sender's!",
          caption: "Partner.co.in auto-forwards vendor.com's mail to Gmail. Gmail checks Partner's IP against vendor.com's SPF -> FAIL!",
          draw(stage, p) {
            drawNode(stage, 130, 175, 165, 76, "vendor.com", "Original Sender", "#34d399");
            drawNode(stage, 405, 175, 180, 76, "partner.co.in", "Auto-Forwarder", "#fbbf24");
            drawNode(stage, 675, 175, 160, 76, "Gmail Inbox", "Sees Partner IP!", "#f43f5e");
            drawArrow(stage, 212, 175, 315, 175, "#34d399");
            drawArrow(stage, 495, 175, 595, 175, "#f43f5e");
            const env = drawEnvelope(stage, p < 0.5 ? "SPF PASS" : "SPF FAIL!", p < 0.5 ? "#34d399" : "#f43f5e");
            move(env, lerp(140, 670, ease(p)), 175);
            addText(stage, 400, 315, "If the body isn't altered, DKIM still passes and saves DMARC. What if a mailing list edits it?", {
              size: 13,
              fill: "#cbd5e1",
            });
          },
        },
        {
          duration: 7500,
          label: "Scene 2/4: Mailing Lists Break DKIM Too!",
          analogy: "Analogy: Forwarder stamps '[Mailing List]' on the letter, cracking the original wax seal.",
          caption: "Adding [List] to Subject or an unsubscribe footer breaks DKIM bh=. Now BOTH SPF and DKIM fail!",
          draw(stage, p) {
            drawNode(stage, 150, 175, 175, 78, "Original Mail", "SPF OK, DKIM OK", "#34d399");
            drawNode(stage, 415, 175, 185, 78, "Mailing List", "Adds [Footer]", "#f97316");
            drawNode(stage, 670, 175, 160, 78, "Final Receiver", "SPF FAIL + DKIM FAIL", "#f43f5e");
            drawArrow(stage, 238, 175, 322, 175, "#34d399");
            drawArrow(stage, 508, 175, 590, 175, "#f43f5e");
            if (p > 0.5) drawBadge(stage, 670, 265, "DMARC p=reject DROPS IT!", "#7f1d1d", "#fda4af");
          },
        },
        {
          duration: 7500,
          label: "Scene 3/4: Fix 1 — SRS (Sender Rewriting Scheme)",
          analogy: "Analogy: Forwarder puts the letter inside a brand-new outer envelope with its own return address.",
          caption: "SRS rewrites Return-Path to partner.co.in so SPF passes at the next hop (though alignment still needs DKIM or ARC).",
          draw(stage, p) {
            drawBox(stage, 100, 115, 600, 170, [
              { t: "Before SRS: Return-Path: <billing@vendor.com>  (Partner IP -> SPF FAIL)", c: "#fda4af" },
              { t: "After SRS:  Return-Path: <SRS0=xyz=vendor.com=billing@partner.co.in>", c: "#34d399" },
              { t: "Result: Partner IP is authorized for partner.co.in -> SPF PASS!", c: "#38bdf8" },
              { t: "Note: Return-Path is now partner.co.in, so SPF no longer aligns with vendor.com.", c: "#fbbf24" },
            ], "#38bdf8");
          },
        },
        {
          duration: 8500,
          label: "Scene 4/4: Fix 2 — ARC (Authenticated Received Chain)",
          analogy: "Analogy: A trusted courier notarizes: 'I verified the original passport & wax seal before forwarding!'",
          caption: "ARC signs the original Authentication-Results (AAR + AMS + AS) so Gmail sees arc=pass and rescues DMARC.",
          draw(stage, p) {
            drawNode(stage, 140, 155, 175, 76, "vendor.com", "Original Pass", "#34d399");
            drawNode(stage, 410, 155, 190, 76, "partner.co.in", "Seals ARC i=1", "#38bdf8");
            drawNode(stage, 670, 155, 165, 76, "Gmail", "arc=pass -> OK!", "#34d399");
            drawArrow(stage, 228, 155, 315, 155, "#34d399");
            drawArrow(stage, 505, 155, 587, 155, "#38bdf8");
            drawBox(stage, 105, 240, 590, 130, [
              { t: "ARC-Authentication-Results: i=1; spf=pass dkim=pass dmarc=pass", c: "#34d399" },
              { t: "ARC-Message-Signature: i=1; ... (Snapshot of message before edit)", c: "#38bdf8" },
              { t: "ARC-Seal: i=1; cv=none; d=partner.co.in ... (Notary seal)", c: "#fbbf24" },
            ], "#34d399");
          },
        },
      ],
    },

    "lesson-07-bimi-mtasts-tlsrpt": {
      title: "Animated Walkthrough: BIMI, MTA-STS & TLS-RPT",
      scenes: [
        {
          duration: 8000,
          label: "Scene 1/4: BIMI — Verified Brand Logo in Inbox",
          analogy: "Analogy: A verified blue-tick company badge stamped on the envelope—earned only after full enforcement.",
          caption: "BIMI requires DMARC p=quarantine (pct=100) or p=reject, an SVG Tiny PS logo, VMC/CMC cert, and default._bimi TXT.",
          draw(stage, p) {
            drawNode(stage, 140, 170, 170, 82, "DMARC Enforced", "p=reject / quar 100", "#34d399");
            drawNode(stage, 405, 170, 180, 82, "default._bimi", "SVG Tiny PS + VMC", "#fbbf24");
            drawNode(stage, 670, 170, 165, 82, "Gmail / Apple", "Shows Brand Logo!", "#38bdf8");
            drawArrow(stage, 225, 170, 315, 170, "#34d399");
            drawArrow(stage, 495, 170, 587, 170, "#fbbf24");
            drawBox(stage, 110, 260, 580, 95, [
              { t: 'default._bimi.acme.in TXT: "v=BIMI1; l=https://acme.in/logo.svg; a=https://.../vmc.pem"', c: "#38bdf8" },
              { t: "If DMARC is p=none -> BIMI will NOT show!", c: "#fda4af" },
            ]);
          },
        },
        {
          duration: 8500,
          label: "Scene 2/4: MTA-STS — Stopping SMTP Downgrade Attacks",
          analogy: "Analogy: An armored truck rulebook downloaded over HTTPS so attackers can't force unencrypted delivery.",
          caption: "Plain STARTTLS can be stripped by a MITM. MTA-STS pins TLS + valid MX names via DNS + HTTPS policy.",
          draw(stage, p) {
            drawNode(stage, 145, 155, 170, 78, "Sending MTA", "Checks MTA-STS", "#38bdf8");
            drawNode(stage, 415, 155, 185, 78, "MITM Attacker", "Strips STARTTLS!", "#f43f5e");
            drawNode(stage, 675, 155, 165, 78, "acme.in MX", "TLS Required", "#34d399");
            drawArrow(stage, 230, 155, 322, 155, "#f43f5e", true);
            drawBadge(stage, 415, 250, p > 0.45 ? "MTA-STS Enforced -> Attack Blocked!" : "Checking HTTPS Policy...", "#064e3b", "#34d399");
            drawBox(stage, 110, 290, 580, 90, [
              { t: '1. DNS: _mta-sts.acme.in TXT "v=STSv1; id=2026122201;"', c: "#38bdf8" },
              { t: "2. HTTPS: https://mta-sts.acme.in/.well-known/mta-sts.txt (mode: enforce, mx: ...)", c: "#34d399" },
            ]);
          },
        },
        {
          duration: 7500,
          label: "Scene 3/4: TLS-RPT — Visibility Before Enforcing",
          analogy: "Analogy: Security cameras reporting every time an armored truck hits a broken bridge.",
          caption: "Publish _smtp._tls TXT to receive daily .json.gz TLS failure reports while MTA-STS is in testing mode.",
          draw(stage, p) {
            drawNode(stage, 180, 165, 195, 82, "External Senders", "Spot Expired Cert", "#fbbf24");
            drawNode(stage, 610, 165, 200, 82, "ProDMARC / Admin", "Gets .json.gz Report", "#34d399");
            drawArrow(stage, 278, 165, 510, 165, "#38bdf8");
            const dot = el("circle", { r: 8, fill: "#38bdf8" }, stage);
            move(dot, lerp(285, 505, ease(p)), 165);
            drawBox(stage, 120, 255, 560, 100, [
              { t: '_smtp._tls.acme.in TXT: "v=TLSRPTv1; rua=mailto:tlsrpt@prodmarc.in"', c: "#38bdf8" },
              { t: "Workflow: mode: testing + TLS-RPT (7-14 days) -> fix certs -> mode: enforce", c: "#34d399" },
            ]);
          },
        },
      ],
    },

    "lesson-08-headers-smtp-threats": {
      title: "Animated Walkthrough: Header Triage, NAT/VIPs, BEC & Dangling DNS",
      scenes: [
        {
          duration: 8500,
          label: "Scene 1/4: Reading Received Headers Bottom-to-Top",
          analogy: "Analogy: Reading passport stamps from the bottom up—oldest stamp = where the traveler actually started.",
          caption: "Top Received header is added by YOUR server (most trusted). Bottom Received header shows the origin hop.",
          draw(stage, p) {
            drawBox(stage, 95, 70, 610, 175, [
              { t: "Received: from gw.acme.in by mx.google.com  [TOP = Last Hop / Most Trusted]", c: "#34d399" },
              { t: "Received: from relay-01 by gw.acme.in      [Middle Hop]", c: "#38bdf8" },
              { t: "Received: from 185.220.101.44 by relay-01  [BOTTOM = Origin IP!]", c: "#fbbf24" },
              { t: "Authentication-Results: spf=fail dkim=none dmarc=fail", c: "#f43f5e" },
              { t: 'From: "CEO" <ceo@acme.in>  |  Reply-To: <ceo.exec@gmail.com>', c: "#fda4af" },
            ], "#38bdf8");
            const arrowY = lerp(210, 100, ease(p));
            drawBadge(stage, 400, 305, p < 0.5 ? "Trace Bottom -> Top!" : "Spot 4xx (Retry) vs 5xx (Permanent Block)", "#1e293b", "#fbbf24");
          },
        },
        {
          duration: 8000,
          label: "Scene 2/4: NAT / SNAT vs Non-SNAT FortiGate VIP",
          analogy: "Analogy: SNAT puts the security gate's badge on every visitor; Non-SNAT lets the real IP pass through.",
          caption: "If a firewall SNATs SMTP traffic, logs and SPF see the firewall IP instead of the real sender. Non-SNAT VIP preserves it.",
          draw(stage, p) {
            drawNode(stage, 140, 165, 165, 78, "Real Sender", "10.20.4.18", "#38bdf8");
            drawNode(stage, 415, 165, 185, 78, "FortiGate VIP", "Non-SNAT Mode", "#34d399");
            drawNode(stage, 675, 165, 165, 78, "Postfix Relay", "Sees 10.20.4.18!", "#34d399");
            drawArrow(stage, 222, 165, 322, 165, "#38bdf8");
            drawArrow(stage, 508, 165, 592, 165, "#34d399");
            addText(stage, 400, 295, "Real source IP preserved -> accurate ACLs, SPF diagnostics, and audit trails!", {
              size: 13,
              fill: "#34d399",
            });
          },
        },
        {
          duration: 8000,
          label: "Scene 3/4: Direct Spoof vs BEC / Lookalike Domains",
          analogy: "Analogy: DMARC stops someone wearing YOUR uniform, NOT someone with a fake uniform from Gmail.",
          caption: "Display-name BEC (attacker@gmail.com) and lookalikes (acrne.in) PASS DMARC! Need gateway + ASM rules.",
          draw(stage, p) {
            drawNode(stage, 210, 165, 260, 100, "Direct Spoof", "ceo@acme.in -> DMARC STOPS", "#34d399");
            drawNode(stage, 590, 165, 260, 100, "BEC / Lookalike", "ceo@acrne.in -> PASSES DMARC!", "#f43f5e");
            drawBox(stage, 110, 255, 580, 95, [
              { t: 'BEC Lure: From: "CEO Name" <hacker@gmail.com> + Reply-To mismatch', c: "#fda4af" },
              { t: "Defense: Gateway impersonation policies + Lookalike Domain ASM", c: "#fbbf24" },
            ]);
          },
        },
        {
          duration: 8000,
          label: "Scene 4/4: Dangling DNS (NXDOMAIN) & TLS Certs",
          analogy: "Analogy: Leaving a 'Moved to Plot #9' sign up after you sold Plot #9—an attacker buys Plot #9!",
          caption: "Orphaned CNAME -> NXDOMAIN lets attackers hijack subdomains. Use openssl s_client to catch Root CA / SAN errors.",
          draw(stage, p) {
            drawNode(stage, 145, 145, 175, 74, "promo.acme.in", "CNAME Still Active", "#fbbf24");
            drawNode(stage, 430, 145, 195, 74, "deleted-app.azure...", "NXDOMAIN (Dead!)", "#f43f5e");
            drawNode(stage, 685, 145, 145, 74, "Attacker", "Claims Name!", "#f43f5e");
            drawArrow(stage, 232, 145, 332, 145, "#fbbf24");
            drawArrow(stage, 528, 145, 612, 145, "#f43f5e", true);
            drawBox(stage, 100, 240, 600, 120, [
              { t: "ASM Fix: Delete orphaned CNAMEs returning NXDOMAIN immediately!", c: "#34d399" },
              { t: "TLS Check: openssl s_client -starttls smtp -connect mx:25 -showcerts", c: "#38bdf8" },
              { t: "Catches internal Root CA (untrusted externally), expired cert, or wrong SAN.", c: "#cbd5e1" },
            ], "#fbbf24");
          },
        },
      ],
    },

    "lesson-09-csm-support-escalation": {
      title: "Animated Walkthrough: CFO Pitch, Safe Rollback & Escalations",
      scenes: [
        {
          duration: 8000,
          label: "Scene 1/4: Explaining DMARC to a Non-Technical CFO",
          analogy: "Analogy: Passport Control for your brand—no RFC jargon, just business risk & trust.",
          caption: "Spam filter = inbound guard. DMARC = outbound passport control. MTA-STS = armored truck. BIMI = verified badge.",
          draw(stage, p) {
            drawNode(stage, 195, 155, 220, 88, "Non-Tech CFO", '"Why pay for DMARC?"', "#fbbf24");
            drawNode(stage, 595, 155, 240, 88, "ProDMARC Consultant", "Passport Control Analogy", "#34d399");
            drawArrow(stage, 305, 155, 475, 155, "#38bdf8");
            drawBox(stage, 105, 240, 590, 125, [
              { t: "• p=none: Logging who uses your brand name", c: "#38bdf8" },
              { t: "• p=reject: Blocking fraudsters from impersonating your finance team", c: "#34d399" },
              { t: "• MTA-STS: Encrypts transit   |   BIMI: Verified brand logo in inbox", c: "#fbbf24" },
            ], "#34d399");
          },
        },
        {
          duration: 8000,
          label: "Scene 2/4: Angry Client Outage -> Safe Rollback First!",
          analogy: "Analogy: Stop the bleeding first (restore invoice delivery), then stitch the wound (fix DNS).",
          caption: "When invoices bounce after p=reject, grab 1 header, step back to p=none (or lower pct=) immediately, then fix alignment.",
          draw(stage, p) {
            drawNode(stage, 145, 165, 170, 78, "1. De-escalate", "Grab 1 sample header", "#fbbf24");
            drawNode(stage, 405, 165, 185, 78, "2. Safe Rollback", "p=none (keep rua=)", "#38bdf8");
            drawNode(stage, 665, 165, 170, 78, "3. Fix & Re-apply", "Verify dig -> p=reject", "#34d399");
            drawArrow(stage, 230, 165, 312, 165, "#fbbf24");
            drawArrow(stage, 498, 165, 580, 165, "#38bdf8");
            if (p > 0.5) drawBadge(stage, 405, 280, "Business Mail Restored in Minutes!", "#064e3b", "#34d399");
          },
        },
        {
          duration: 8000,
          label: "Scene 3/3: Clean Engineering Escalation Packet",
          analogy: "Analogy: Handing the surgeon X-rays + lab bloodwork, never just 'the patient hurts'.",
          caption: "Never escalate 'customer says it's broken'. Send tenant, UTC time, raw headers, dig/openssl output, rua XML & ruled-out checks.",
          draw(stage, p) {
            drawBox(stage, 100, 85, 600, 260, [
              { t: "ENGINEERING ESCALATION CHECKLIST", c: "#38bdf8" },
              { t: "1. Tenant / Domain + Exact UTC Timestamp", c: "#e2e8f0" },
              { t: "2. Raw .eml / Authentication-Results + DKIM (d=, s=)", c: "#e2e8f0" },
              { t: "3. Live `dig` & `openssl s_client` outputs (proving DNS/TLS)", c: "#34d399" },
              { t: "4. ProDMARC UI screenshot or `rua` XML snippet", c: "#e2e8f0" },
              { t: "5. What you ALREADY ruled out (propagation, >10 SPF, proxy)", c: "#fbbf24" },
            ], "#38bdf8");
          },
        },
      ],
    },
  };

  function mountPlayer(container, slug) {
    const data = LESSONS_ANIM[slug];
    if (!data) return;

    let sceneIdx = 0;
    let sceneStart = performance.now();
    let pausedAt = 0;
    let playing = false;
    let speed = 1;
    let voiceOn = false;
    let rafId = null;

    container.innerHTML = `
      <div class="vp-wrap">
        <div class="vp-head">
          <span class="vp-badge">ANIMATED EXPLAINER</span>
          <span class="vp-title">${data.title}</span>
        </div>
        <div class="vp-stage-box">
          <svg class="vp-svg" viewBox="0 0 800 400" preserveAspectRatio="xMidYMid meet"></svg>
        </div>
        <div class="vp-captions">
          <div class="vp-scene-label"></div>
          <div class="vp-analogy"></div>
          <div class="vp-caption-text"></div>
        </div>
        <div class="vp-timeline">
          <input type="range" class="vp-scrubber" min="0" max="1000" value="0" aria-label="Animation progress">
          <div class="vp-scene-dots"></div>
        </div>
        <div class="vp-controls">
          <button type="button" class="vp-btn vp-play">▶ Play</button>
          <button type="button" class="vp-btn vp-prev">⏮ Prev</button>
          <button type="button" class="vp-btn vp-next">⏭ Next</button>
          <button type="button" class="vp-btn vp-speed">1x</button>
          <button type="button" class="vp-btn vp-voice">🔇 Voice</button>
        </div>
      </div>
    `;

    const svg = container.querySelector(".vp-svg");
    const labelEl = container.querySelector(".vp-scene-label");
    const analogyEl = container.querySelector(".vp-analogy");
    const captionEl = container.querySelector(".vp-caption-text");
    const scrubber = container.querySelector(".vp-scrubber");
    const dotsBox = container.querySelector(".vp-scene-dots");
    const playBtn = container.querySelector(".vp-play");
    const prevBtn = container.querySelector(".vp-prev");
    const nextBtn = container.querySelector(".vp-next");
    const speedBtn = container.querySelector(".vp-speed");
    const voiceBtn = container.querySelector(".vp-voice");

    data.scenes.forEach((sc, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "vp-dot";
      b.textContent = `S${i + 1}`;
      b.addEventListener("click", () => {
        jumpToScene(i, true);
      });
      dotsBox.appendChild(b);
    });

    function speakScene(idx) {
      if (!voiceOn || !("speechSynthesis" in window)) return;
      window.speechSynthesis.cancel();
      const sc = data.scenes[idx];
      const utt = new SpeechSynthesisUtterance(`${sc.analogy} ${sc.caption}`);
      utt.rate = Math.min(1.5, Math.max(0.85, speed));
      window.speechSynthesis.speak(utt);
    }

    function updateCaptions() {
      const sc = data.scenes[sceneIdx];
      labelEl.textContent = sc.label;
      analogyEl.textContent = sc.analogy;
      captionEl.textContent = sc.caption;
      Array.from(dotsBox.children).forEach((d, idx) => {
        d.classList.toggle("active", idx === sceneIdx);
      });
    }

    function renderFrame(progress) {
      svg.innerHTML = "";
      el("rect", { x: 0, y: 0, width: 800, height: 400, fill: "#070c17" }, svg);
      data.scenes[sceneIdx].draw(svg, progress);
      scrubber.value = String(Math.round(progress * 1000));
    }

    function jumpToScene(idx, keepPlaying) {
      sceneIdx = (idx + data.scenes.length) % data.scenes.length;
      pausedAt = 0;
      sceneStart = performance.now();
      updateCaptions();
      renderFrame(0.05);
      if (keepPlaying || playing) {
        playing = true;
        playBtn.textContent = "⏸ Pause";
        speakScene(sceneIdx);
        startLoop();
      }
    }

    function tick(now) {
      if (!playing) return;
      const dur = data.scenes[sceneIdx].duration / speed;
      const elapsed = now - sceneStart;
      const p = Math.min(1, elapsed / dur);
      renderFrame(p);
      if (p >= 1) {
        if (sceneIdx < data.scenes.length - 1) {
          sceneIdx += 1;
          sceneStart = now;
          updateCaptions();
          speakScene(sceneIdx);
        } else {
          playing = false;
          pausedAt = 1;
          playBtn.textContent = "↺ Replay";
          return;
        }
      }
      rafId = requestAnimationFrame(tick);
    }

    function startLoop() {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(tick);
    }

    playBtn.addEventListener("click", () => {
      if (playing) {
        playing = false;
        const dur = data.scenes[sceneIdx].duration / speed;
        pausedAt = Math.min(1, (performance.now() - sceneStart) / dur);
        playBtn.textContent = "▶ Play";
        if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      } else {
        if (pausedAt >= 0.99 && sceneIdx === data.scenes.length - 1) {
          sceneIdx = 0;
          pausedAt = 0;
          updateCaptions();
        }
        const dur = data.scenes[sceneIdx].duration / speed;
        sceneStart = performance.now() - pausedAt * dur;
        playing = true;
        playBtn.textContent = "⏸ Pause";
        speakScene(sceneIdx);
        startLoop();
      }
    });

    prevBtn.addEventListener("click", () => jumpToScene(sceneIdx - 1, playing));
    nextBtn.addEventListener("click", () => jumpToScene(sceneIdx + 1, playing));

    const speeds = [0.75, 1, 1.5];
    speedBtn.addEventListener("click", () => {
      const nextIdx = (speeds.indexOf(speed) + 1) % speeds.length;
      const curDur = data.scenes[sceneIdx].duration / speed;
      const curP = playing ? Math.min(1, (performance.now() - sceneStart) / curDur) : pausedAt;
      speed = speeds[nextIdx];
      speedBtn.textContent = `${speed}x`;
      sceneStart = performance.now() - curP * (data.scenes[sceneIdx].duration / speed);
    });

    voiceBtn.addEventListener("click", () => {
      voiceOn = !voiceOn;
      voiceBtn.textContent = voiceOn ? "🔊 Voice On" : "🔇 Voice";
      if (!voiceOn && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      } else if (voiceOn && playing) {
        speakScene(sceneIdx);
      }
    });

    scrubber.addEventListener("input", () => {
      const p = Number(scrubber.value) / 1000;
      pausedAt = p;
      sceneStart = performance.now() - p * (data.scenes[sceneIdx].duration / speed);
      renderFrame(p);
    });

    updateCaptions();
    renderFrame(0.65);
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("[data-lesson-video]").forEach((node) => {
      mountPlayer(node, node.getAttribute("data-lesson-video"));
    });
  });

  window.PRODMARC_LESSONS_ANIM = LESSONS_ANIM;
})();
