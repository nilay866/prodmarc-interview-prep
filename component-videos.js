(function () {
  "use strict";

  const W = 800;
  const H = 430;

  function lerp(a, b, t) {
    return a + (b - a) * Math.max(0, Math.min(1, t));
  }

  function ease(t) {
    const x = Math.max(0, Math.min(1, t));
    return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  }

  function roundRect(ctx, x, y, w, h, r, fill, stroke) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
  }

  function text(ctx, str, x, y, opts) {
    const o = opts || {};
    ctx.save();
    ctx.fillStyle = o.color || "#f8fafc";
    ctx.font = `${o.weight || "700"} ${o.size || 16}px ${
      o.mono
        ? 'ui-monospace, SFMono-Regular, Menlo, monospace'
        : '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif'
    }`;
    ctx.textAlign = o.align || "center";
    ctx.textBaseline = o.baseline || "middle";
    ctx.fillText(str, x, y);
    ctx.restore();
  }

  function emoji(ctx, ch, x, y, size) {
    ctx.save();
    ctx.font = `${size || 42}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(ch, x, y);
    ctx.restore();
  }

  function card(ctx, x, y, w, h, icon, title, sub, accent) {
    roundRect(ctx, x - w / 2, y - h / 2, w, h, 16, "#111b2e", accent || "#38bdf8");
    if (icon) emoji(ctx, icon, x, y - h * 0.16, 36);
    text(ctx, title, x, y + h * 0.16, { size: 15, color: "#f8fafc" });
    if (sub) text(ctx, sub, x, y + h * 0.34, { size: 12, color: "#94a3b8", mono: true, weight: "600" });
  }

  function pill(ctx, x, y, label, bg, fg) {
    ctx.save();
    ctx.font = "700 13px ui-monospace, SFMono-Regular, Menlo, monospace";
    const w = Math.max(110, ctx.measureText(label).width + 28);
    roundRect(ctx, x - w / 2, y - 16, w, 32, 16, bg, fg);
    text(ctx, label, x, y + 1, { size: 13, color: fg, mono: true });
    ctx.restore();
  }

  function lineArrow(ctx, x1, y1, x2, y2, color, dashed) {
    ctx.save();
    ctx.strokeStyle = color || "#475569";
    ctx.lineWidth = 3;
    if (dashed) ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    const ang = Math.atan2(y2 - y1, x2 - x1);
    ctx.setLineDash([]);
    ctx.fillStyle = color || "#475569";
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - 11 * Math.cos(ang - 0.4), y2 - 11 * Math.sin(ang - 0.4));
    ctx.lineTo(x2 - 11 * Math.cos(ang + 0.4), y2 - 11 * Math.sin(ang + 0.4));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function envelope(ctx, x, y, label, color, icon) {
    ctx.save();
    roundRect(ctx, x - 44, y - 24, 88, 48, 8, "#0b1220", color || "#38bdf8");
    ctx.strokeStyle = color || "#38bdf8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 42, y - 22);
    ctx.lineTo(x, y + 4);
    ctx.lineTo(x + 42, y - 22);
    ctx.stroke();
    if (icon) emoji(ctx, icon, x + 36, y - 22, 22);
    if (label) text(ctx, label, x, y + 36, { size: 12, color: color || "#e2e8f0", mono: true });
    ctx.restore();
  }

  function banner(ctx, msg, color) {
    roundRect(ctx, 56, 355, W - 112, 48, 12, "#0b1220", color || "#334155");
    text(ctx, msg, W / 2, 379, { size: 14.5, color: color || "#e2e8f0" });
  }

  const ANIMS = {
    journey_write(ctx, p) {
      card(ctx, 175, 195, 195, 145, "📱", "You (MUA)", "Gmail / Outlook App", "#38bdf8");
      card(ctx, 610, 195, 200, 145, "🏢", "Your Post Office", "Outbound MTA", "#818cf8");
      lineArrow(ctx, 278, 195, 505, 195, "#38bdf8");
      envelope(ctx, lerp(185, 595, ease(p)), 195, "Your Letter", "#38bdf8", "✉️");
      pill(ctx, 392, 130, "Port 587 (Submit)", "#172554", "#38bdf8");
      banner(ctx, "Your phone hands the email to your company's mail server (MTA).", "#38bdf8");
    },
    journey_postoffice(ctx, p) {
      card(ctx, 155, 195, 185, 140, "📱", "Phone (MUA)", "Dropped letter", "#64748b");
      card(ctx, 435, 195, 210, 145, "🏢", "Post Office (MTA)", "Picks up & sorts", "#818cf8");
      card(ctx, 695, 195, 155, 140, "📖", "DNS Book", "Waiting...", "#34d399");
      lineArrow(ctx, 250, 195, 326, 195, "#818cf8");
      const bounce = Math.sin(p * Math.PI * 3) * 8;
      envelope(ctx, 435, 195 + bounce, "Sorting...", "#fbbf24");
      banner(ctx, "An MTA (Mail Transfer Agent) is just the post office moving mail.", "#818cf8");
    },
    journey_dns_mx(ctx, p) {
      card(ctx, 180, 185, 200, 140, "🏢", "Your Post Office", "Where is gmail.com?", "#818cf8");
      card(ctx, 620, 185, 210, 140, "📖", "DNS Phonebook", "MX Record Lookup", "#34d399");
      lineArrow(ctx, 285, 160, 510, 160, "#fbbf24");
      lineArrow(ctx, 510, 210, 285, 210, "#34d399");
      if (p < 0.5) {
        pill(ctx, lerp(290, 505, ease(p * 2)), 135, "MX ? gmail.com", "#451a03", "#fbbf24");
      } else {
        pill(ctx, lerp(505, 290, ease((p - 0.5) * 2)), 235, "gmail-smtp-in.l.google.com", "#064e3b", "#34d399");
      }
      banner(ctx, "MX (Mail Exchanger) tells your server the exact destination mail server.", "#34d399");
    },
    journey_deliver(ctx, p) {
      card(ctx, 140, 190, 175, 138, "🏢", "Your MTA", "Port 25 SMTP", "#818cf8");
      card(ctx, 420, 190, 185, 138, "🏛️", "Friend's MTA", "Receives letter", "#34d399");
      card(ctx, 675, 190, 155, 138, "📥", "Friend's Inbox", "Delivered!", "#38bdf8");
      lineArrow(ctx, 232, 190, 323, 190, "#38bdf8");
      lineArrow(ctx, 517, 190, 593, 190, "#34d399");
      envelope(ctx, lerp(155, 670, ease(p)), 190, "SMTP", "#34d399");
      banner(ctx, "Servers talk SMTP over TCP port 25 to drop mail in your friend's inbox.", "#34d399");
    },

    two_outer(ctx, p) {
      roundRect(ctx, 155, 75, 490, 245, 18, "#1e293b", "#fbbf24");
      text(ctx, "OUTER COURIER ENVELOPE (Hidden from User)", 400, 108, { size: 15, color: "#fbbf24" });
      emoji(ctx, "✉️", 400, 175, 72);
      pill(ctx, 400, 245, "Return-Path: <bounces@acme.in>", "#451a03", "#fde68a");
      text(ctx, "Only mail servers read this (in case the email bounces).", 400, 290, { size: 13.5, color: "#cbd5e1" });
      banner(ctx, "Address #1 = Return-Path on the outside envelope.", "#fbbf24");
    },
    two_inner(ctx, p) {
      roundRect(ctx, 155, 75, 490, 245, 18, "#0f172a", "#38bdf8");
      text(ctx, "INNER LETTERHEAD (Shown on Phone Screen!)", 400, 108, { size: 15, color: "#38bdf8" });
      emoji(ctx, "📄", 400, 175, 70);
      pill(ctx, 400, 245, 'From: "HDFC Bank" <support@hdfcbank.com>', "#172554", "#7dd3fc");
      text(ctx, "This is the ONLY sender address your friend actually sees!", 400, 290, { size: 13.5, color: "#cbd5e1" });
      banner(ctx, "Address #2 = Visible From: inside the letter.", "#38bdf8");
    },
    two_mismatch(ctx, p) {
      card(ctx, 210, 175, 255, 145, "✉️", "Outer Envelope", "hacker@evil.ru", "#fbbf24");
      card(ctx, 590, 175, 255, 145, "📄", "Inner Letter (From:)", "support@hdfcbank.com", "#38bdf8");
      const gap = Math.sin(p * Math.PI * 2) * 8;
      pill(ctx, 400, 175 + gap, "NO MATCH CHECK!", "#7f1d1d", "#fda4af");
      banner(ctx, "1980s SMTP never checks if the outer envelope matches the inner From:!", "#f43f5e");
    },
    two_spoof(ctx, p) {
      card(ctx, 145, 185, 180, 140, "🥷", "Hacker Server", "evil.ru", "#f43f5e");
      card(ctx, 420, 185, 185, 140, "🏛️", "Inbox Guard", "No SPF/DKIM/DMARC", "#fbbf24");
      card(ctx, 675, 185, 160, 140, "😱", "Victim Phone", 'Sees "HDFC Bank"!', "#f43f5e");
      lineArrow(ctx, 238, 185, 323, 185, "#f43f5e");
      lineArrow(ctx, 517, 185, 592, 185, "#f43f5e");
      envelope(ctx, lerp(155, 670, ease(p)), 185, "FAKE CEO!", "#f43f5e");
      banner(ctx, "Without SPF, DKIM & DMARC, anyone can fake any company's From: address!", "#f43f5e");
    },

    dns_a_mx(ctx, p) {
      const hi = Math.floor(p * 3);
      card(ctx, 155, 185, 195, 150, "📍", "A / AAAA Record", "IPv4 / IPv6 Address", hi === 0 ? "#38bdf8" : "#334155");
      card(ctx, 400, 185, 195, 150, "📬", "MX Record", "mail.acme.in (Mailroom)", hi === 1 ? "#34d399" : "#334155");
      card(ctx, 645, 185, 195, 150, "📖", "Public DNS", "Global Phonebook", hi === 2 ? "#818cf8" : "#334155");
      banner(ctx, "A/AAAA gives street IP; MX says which server receives the company's email.", "#38bdf8");
    },
    dns_txt_cname(ctx, p) {
      card(ctx, 225, 185, 275, 155, "📝", "TXT (Sticky Note)", "v=spf1 / v=DMARC1 rules", "#f472b6");
      card(ctx, 575, 185, 275, 155, "🪧", "CNAME (Alias Sign)", "Points to another name", "#fbbf24");
      banner(ctx, "TXT stores text security rules; CNAME forwards one hostname to another.", "#fbbf24");
    },
    dns_ttl_nx(ctx, p) {
      const sec = Math.max(0, Math.round(300 * (1 - p)));
      card(ctx, 220, 180, 260, 145, "⏱️", `TTL Cache: ${sec}s`, "Wait before refreshing", "#38bdf8");
      card(ctx, 580, 180, 260, 145, "🚫", "NXDOMAIN", "Name does not exist!", "#f43f5e");
      banner(ctx, "TTL controls DNS propagation delay; NXDOMAIN means no record exists.", "#38bdf8");
    },
    dns_gotchas(ctx, p) {
      roundRect(ctx, 70, 58, 660, 82, 12, "#111b2e", "#fbbf24");
      text(ctx, "1. Auto-append bug: typing '_dmarc.acme.in' creates _dmarc.acme.in.acme.in", 400, 99, { size: 14, color: "#fde68a" });
      roundRect(ctx, 70, 156, 660, 82, 12, "#111b2e", "#38bdf8");
      text(ctx, '2. >255-char DKIM key: split into chunks "part1..." "part2..."', 400, 197, { size: 14, color: "#7dd3fc" });
      roundRect(ctx, 70, 254, 660, 82, 12, "#111b2e", "#f97316");
      text(ctx, "3. Cloudflare Proxy: set DKIM CNAMEs to Grey Cloud (DNS-Only)!", 400, 295, { size: 14, color: "#fdba74" });
      banner(ctx, "90% of customer DNS tickets come from these 3 panel mistakes!", "#fbbf24");
    },

    ptr_forward_vs_back(ctx, p) {
      card(ctx, 180, 180, 210, 138, "🏢", "mail.acme.in", "Hostname", "#38bdf8");
      card(ctx, 620, 180, 210, 138, "🔢", "192.0.2.10", "IP Address", "#34d399");
      lineArrow(ctx, 290, 155, 510, 155, "#38bdf8");
      lineArrow(ctx, 510, 205, 290, 205, "#fbbf24");
      pill(ctx, 400, 125, "A Record: Name -> IP", "#172554", "#38bdf8");
      pill(ctx, 400, 238, "PTR Record: IP -> Name", "#451a03", "#fbbf24");
      banner(ctx, "PTR is reverse Caller-ID: look up an IP to see who owns it.", "#fbbf24");
    },
    ptr_flip(ctx, p) {
      roundRect(ctx, 90, 95, 620, 110, 14, "#111b2e", "#38bdf8");
      text(ctx, "Normal IP:    192 . 0 . 2 . 10", 400, 130, { size: 18, mono: true, color: "#38bdf8" });
      text(ctx, "Flipped PTR:  10.2.0.192.in-addr.arpa.", 400, 172, { size: 18, mono: true, color: "#fbbf24" });
      emoji(ctx, "🔄", 400, 260, 48);
      banner(ctx, "DNS reads hierarchy right-to-left, so IPv4 octets flip under .in-addr.arpa.", "#34d399");
    },
    ptr_fcrdns(ctx, p) {
      card(ctx, 165, 180, 195, 135, "🔢", "192.0.2.10", "1. Ask PTR", "#fbbf24");
      card(ctx, 415, 180, 195, 135, "🏢", "mail.acme.in", "2. Ask A Record", "#38bdf8");
      card(ctx, 655, 180, 175, 135, "✅", "192.0.2.10", "Matches! PASS", "#34d399");
      lineArrow(ctx, 266, 180, 314, 180, "#fbbf24");
      lineArrow(ctx, 516, 180, 564, 180, "#34d399");
      banner(ctx, "FCrDNS: IP -> PTR Name -> A Record -> Same IP proves the server isn't lying.", "#34d399");
    },

    spf_guestlist(ctx, p) {
      card(ctx, 145, 185, 180, 140, "🚚", "Delivery Truck", "IP: 203.0.113.45", "#38bdf8");
      card(ctx, 420, 185, 195, 140, "💂", "Receiver Guard", "Checks Guest List", "#fbbf24");
      card(ctx, 675, 185, 165, 140, "📋", "DNS v=spf1", "203.0.113.45 OK!", "#34d399");
      lineArrow(ctx, 238, 185, 319, 185, "#38bdf8");
      lineArrow(ctx, 521, 185, 588, 185, "#34d399");
      if (p > 0.55) pill(ctx, 420, 290, "Truck IP on list -> SPF PASS!", "#064e3b", "#34d399");
      banner(ctx, "SPF checks if the truck's IP is on the Return-Path domain's guest list.", "#34d399");
    },
    spf_mechanisms(ctx, p) {
      card(ctx, 225, 180, 275, 165, "⚡", "0 Lookups (Free)", "ip4, ip6, all", "#34d399");
      card(ctx, 575, 180, 275, 165, "📞", "Costs Lookups", "include, a, mx, redirect", "#fbbf24");
      banner(ctx, "ip4/ip6 list IPs directly (0 calls). include/a/mx trigger extra DNS phone calls.", "#fbbf24");
    },
    spf_ten_limit(ctx, p) {
      const n = Math.min(11, Math.floor(p * 12) + 1);
      const bad = n > 10;
      roundRect(ctx, 130, 85, 540, 160, 18, "#111b2e", bad ? "#f43f5e" : "#34d399");
      emoji(ctx, bad ? "💥" : "📞", 400, 135, 50);
      text(ctx, `DNS Lookups Used: ${n} / 10`, 400, 195, { size: 22, color: bad ? "#fda4af" : "#34d399", mono: true });
      if (bad) pill(ctx, 400, 285, "Lookup #11 = SPF PermError (FAIL!)", "#7f1d1d", "#fda4af");
      else pill(ctx, 400, 285, "Max 10 DNS lookups allowed (RFC 7208)", "#172554", "#38bdf8");
      banner(ctx, "Fix >10 lookups with SPF Flattening (ip4 ranges) or vendor subdomains.", bad ? "#f43f5e" : "#38bdf8");
    },
    spf_all(ctx, p) {
      card(ctx, 175, 180, 200, 145, "🛑", "-all (HardFail)", "Strict reject", "#f43f5e");
      card(ctx, 400, 180, 205, 145, "⚠️", "~all (SoftFail)", "Best with DMARC!", "#34d399");
      card(ctx, 625, 180, 200, 145, "🤷", "?all (Neutral)", "No protection", "#fbbf24");
      banner(ctx, "~all lets DMARC use DKIM to save forwarded mail instead of dropping early.", "#34d399");
    },

    dkim_sign(ctx, p) {
      card(ctx, 185, 185, 205, 145, "🔏", "Your Server", "Secret Private Key", "#38bdf8");
      card(ctx, 615, 185, 205, 145, "✉️", "Sealed Email", "DKIM-Signature", "#34d399");
      lineArrow(ctx, 292, 185, 508, 185, "#34d399");
      emoji(ctx, "🩸", lerp(240, 560, ease(p)), 185, 34);
      pill(ctx, 400, 120, "RSA-256 Wax Seal", "#064e3b", "#34d399");
      banner(ctx, "Private key stamps an unforgeable wax seal onto every outgoing email.", "#34d399");
    },
    dkim_selector(ctx, p) {
      card(ctx, 180, 180, 210, 140, "🏛️", "Receiver", "Reads s=s1, d=acme.in", "#818cf8");
      card(ctx, 615, 180, 225, 140, "🔑", "DNS Public Key", "s1._domainkey.acme.in", "#34d399");
      lineArrow(ctx, 290, 160, 498, 160, "#fbbf24");
      lineArrow(ctx, 498, 205, 290, 205, "#34d399");
      pill(ctx, 400, 285, "Public key verifies wax seal -> DKIM PASS!", "#064e3b", "#34d399");
      banner(ctx, "Selector (s1) lets you rotate keys or run multiple signing tools cleanly.", "#34d399");
    },
    dkim_bh(ctx, p) {
      card(ctx, 220, 175, 275, 145, "📄", "bh= (Body Hash)", "Fingerprint of body", "#38bdf8");
      card(ctx, 580, 175, 275, 145, "🔏", "b= (Seal Signature)", "Signs headers + bh=", "#34d399");
      if (p > 0.5) pill(ctx, 400, 295, "Gateway adds footer -> bh= breaks!", "#7f1d1d", "#fda4af");
      banner(ctx, "Separate bh= tells you instantly if a gateway edited the message body.", "#38bdf8");
    },
    dkim_canon(ctx, p) {
      card(ctx, 220, 180, 260, 145, "📐", "simple", "1 extra space = FAIL", "#f43f5e");
      card(ctx, 580, 180, 260, 145, "🧘", "relaxed/relaxed", "Tolerates whitespace", "#34d399");
      banner(ctx, "Always use c=relaxed/relaxed so harmless whitespace edits don't break DKIM.", "#34d399");
    },

    dmarc_gap(ctx, p) {
      card(ctx, 180, 180, 200, 138, "🚚", "SPF Passed", "for evil.ru!", "#fbbf24");
      card(ctx, 415, 180, 195, 138, "🔏", "DKIM Passed", "for evil.ru!", "#fbbf24");
      card(ctx, 645, 180, 185, 138, "📄", "Visible From:", "ceo@hdfc.com (!)", "#f43f5e");
      banner(ctx, "Without DMARC, SPF & DKIM could pass for evil.ru while From: says hdfc.com!", "#f43f5e");
    },
    dmarc_align(ctx, p) {
      card(ctx, 400, 88, 280, 92, "📄", "Visible From: @acme.in", "What human sees", "#fbbf24");
      card(ctx, 205, 255, 255, 115, "🚚", "SPF Return-Path", "Matches acme.in?", "#38bdf8");
      card(ctx, 595, 255, 255, 115, "🔏", "DKIM d= Domain", "Matches acme.in?", "#34d399");
      lineArrow(ctx, 325, 136, 225, 195, "#38bdf8");
      lineArrow(ctx, 475, 136, 575, 195, "#34d399");
      pill(ctx, 400, 255, "OR", "#1e293b", "#fbbf24");
      banner(ctx, "DMARC passes if EITHER SPF OR DKIM passes AND matches the From: domain!", "#34d399");
    },
    dmarc_policy(ctx, p) {
      const s = Math.floor(p * 3);
      card(ctx, 155, 185, 195, 145, "👀", "1. p=none", "Watch & collect rua", s >= 0 ? "#38bdf8" : "#334155");
      card(ctx, 400, 185, 205, 145, "🗑️", "2. p=quarantine", "Send fakes to Spam", s >= 1 ? "#fbbf24" : "#334155");
      card(ctx, 645, 185, 195, 145, "🛡️", "3. p=reject", "Block fakes at door!", s >= 2 ? "#34d399" : "#334155");
      banner(ctx, "Gradual pct= rollout safely takes a domain from p=none to p=reject.", "#34d399");
    },

    rep_rua(ctx, p) {
      card(ctx, 185, 185, 210, 145, "🏛️", "Gmail / Outlook", "Daily XML Counts", "#38bdf8");
      card(ctx, 615, 185, 220, 145, "📊", "ProDMARC", "Shows All Senders", "#34d399");
      lineArrow(ctx, 295, 185, 500, 185, "#34d399");
      envelope(ctx, lerp(295, 500, ease(p)), 185, "rua.xml.gz", "#34d399");
      banner(ctx, "rua = daily attendance summary (IPs + pass/fail counts, zero message text).", "#34d399");
    },
    rep_ruf(ctx, p) {
      card(ctx, 225, 185, 275, 150, "📸", "ruf (Forensic)", "Failed email sample", "#fbbf24");
      card(ctx, 575, 185, 275, 150, "🔒", "Privacy / GDPR", "Gmail/O365 rarely send", "#f43f5e");
      banner(ctx, "ruf exposes message headers/snippets, so major inboxes restrict it.", "#fbbf24");
    },
    rep_workflow(ctx, p) {
      card(ctx, 155, 185, 195, 140, "👀", "1. p=none", "Read rua reports", "#38bdf8");
      card(ctx, 400, 185, 195, 140, "🔧", "2. Fix Vendors", "CRM / Billing auth", "#fbbf24");
      card(ctx, 645, 185, 195, 140, "🛡️", "3. p=reject", "Zero false drops!", "#34d399");
      lineArrow(ctx, 255, 185, 300, 185, "#38bdf8");
      lineArrow(ctx, 500, 185, 545, 185, "#34d399");
      banner(ctx, "Always inventory legitimate senders in rua before enforcing p=reject!", "#34d399");
    },

    fwd_break_spf(ctx, p) {
      card(ctx, 145, 185, 175, 138, "🏭", "vendor.com", "Original sender", "#34d399");
      card(ctx, 415, 185, 190, 138, "🔁", "partner.in", "Auto-forwards!", "#fbbf24");
      card(ctx, 670, 185, 165, 138, "🏛️", "Gmail", "Wrong IP -> SPF FAIL", "#f43f5e");
      lineArrow(ctx, 235, 185, 318, 185, "#34d399");
      lineArrow(ctx, 513, 185, 585, 185, "#f43f5e");
      envelope(ctx, lerp(155, 660, ease(p)), 185, p < 0.5 ? "SPF OK" : "SPF FAIL!", p < 0.5 ? "#34d399" : "#f43f5e");
      banner(ctx, "Gmail sees Partner's IP instead of Vendor's IP, so SPF breaks!", "#f43f5e");
    },
    fwd_dkim(ctx, p) {
      card(ctx, 220, 180, 275, 150, "🔏", "Plain Forward", "Body intact -> DKIM saves!", "#34d399");
      card(ctx, 580, 180, 275, 150, "✂️", "Mailing List Footer", "Body edited -> DKIM breaks!", "#f43f5e");
      banner(ctx, "If a mailing list adds a footer, both SPF AND DKIM break!", "#fbbf24");
    },
    fwd_srs_arc(ctx, p) {
      card(ctx, 220, 180, 275, 150, "✉️", "SRS Rewriting", "New Return-Path envelope", "#38bdf8");
      card(ctx, 580, 180, 275, 150, "📜", "ARC Notary Seal", "Preserves prior PASS!", "#34d399");
      banner(ctx, "SRS fixes outer SPF; ARC carries a signed notary chain so Gmail trusts it.", "#34d399");
    },

    bimi_what(ctx, p) {
      card(ctx, 220, 180, 260, 150, "🏦", "HDFC Bank", "Verified Sender", "#34d399");
      card(ctx, 580, 180, 260, 150, "📱", "Gmail Inbox", "Shows Official Logo!", "#38bdf8");
      lineArrow(ctx, 355, 180, 445, 180, "#34d399");
      emoji(ctx, "✅", 580, 100, 32);
      banner(ctx, "BIMI shows your verified brand logo right next to your emails in the inbox.", "#38bdf8");
    },
    bimi_prereq(ctx, p) {
      card(ctx, 220, 180, 260, 145, "🚫", "p=none", "Not eligible for BIMI", "#f43f5e");
      card(ctx, 580, 180, 260, 145, "🛡️", "p=reject / quar 100", "BIMI Unlocked!", "#34d399");
      banner(ctx, "BIMI requires DMARC enforcement (p=quarantine pct=100 or p=reject).", "#34d399");
    },
    bimi_dns(ctx, p) {
      card(ctx, 160, 180, 195, 140, "🎨", "SVG Tiny PS", "Square HTTPS logo", "#38bdf8");
      card(ctx, 405, 180, 195, 140, "🏅", "VMC / CMC", "Trademark Cert", "#fbbf24");
      card(ctx, 645, 180, 195, 140, "📝", "default._bimi", "DNS TXT record", "#34d399");
      banner(ctx, "Publish default._bimi TXT pointing to your SVG Tiny PS logo and VMC cert.", "#fbbf24");
    },

    mtasts_problem(ctx, p) {
      card(ctx, 150, 185, 180, 138, "🏢", "Sending MTA", "Tries STARTTLS", "#38bdf8");
      card(ctx, 415, 185, 185, 138, "🥷", "MITM Attacker", "Strips TLS!", "#f43f5e");
      card(ctx, 670, 185, 165, 138, "🏛️", "Receiver MX", "Plaintext Leak!", "#f43f5e");
      lineArrow(ctx, 245, 185, 320, 185, "#fbbf24");
      lineArrow(ctx, 510, 185, 585, 185, "#f43f5e", true);
      banner(ctx, "Without MTA-STS, an attacker can downgrade SMTP to unencrypted plaintext!", "#f43f5e");
    },
    mtasts_fix(ctx, p) {
      card(ctx, 210, 175, 255, 145, "📝", "_mta-sts DNS TXT", "v=STSv1; id=...", "#38bdf8");
      card(ctx, 590, 175, 255, 145, "🚛", "HTTPS Policy", "mode: enforce + mx:", "#34d399");
      pill(ctx, 400, 290, "No Valid TLS + Matching MX = Refuse Delivery!", "#064e3b", "#34d399");
      banner(ctx, "MTA-STS locks email into an armored TLS truck checked over HTTPS.", "#34d399");
    },
    tlsrpt_flow(ctx, p) {
      card(ctx, 195, 180, 220, 140, "🏢", "Senders", "Spot cert error", "#fbbf24");
      card(ctx, 605, 180, 220, 140, "📊", "_smtp._tls TXT", "Gets JSON report", "#34d399");
      lineArrow(ctx, 310, 180, 490, 180, "#38bdf8");
      envelope(ctx, lerp(315, 485, ease(p)), 180, "tls.json.gz", "#38bdf8");
      banner(ctx, "Run mode: testing + TLS-RPT for 7-14 days before flipping to enforce!", "#38bdf8");
    },

    bec_display(ctx, p) {
      card(ctx, 220, 180, 275, 150, "🎭", "Display-Name BEC", '"CEO" <evil@gmail.com>', "#f43f5e");
      card(ctx, 580, 180, 275, 150, "🪞", "Lookalike Domain", "ceo@acrne-pay.in", "#fbbf24");
      banner(ctx, "Both pass their OWN DMARC! Need gateway rules + lookalike ASM.", "#f43f5e");
    },
    dangling_cname(ctx, p) {
      card(ctx, 150, 180, 185, 138, "🌐", "promo.acme.in", "CNAME left behind", "#fbbf24");
      card(ctx, 420, 180, 195, 138, "💀", "deleted.azure...", "NXDOMAIN (Dead!)", "#f43f5e");
      card(ctx, 675, 180, 165, 138, "🥷", "Hacker", "Claims & Hijacks!", "#f43f5e");
      lineArrow(ctx, 245, 180, 320, 180, "#fbbf24");
      lineArrow(ctx, 520, 180, 590, 180, "#f43f5e", true);
      banner(ctx, "Dangling CNAME -> NXDOMAIN lets attackers hijack your company subdomain!", "#f43f5e");
    },
    asm_defense(ctx, p) {
      card(ctx, 220, 180, 275, 150, "🛰️", "ASM Scanner", "Catches Dangling CNAMEs", "#34d399");
      card(ctx, 580, 180, 275, 150, "🛡️", "Gateway + Lookalike", "Flags Reply-To / Gmail", "#38bdf8");
      banner(ctx, "ProDMARC + ASM + Gateway rules work together to stop every attack layer.", "#34d399");
    },
  };

  function createTheater(root) {
    const base = (root.getAttribute("data-base-path") || "").replace(/\/$/, "");
    const manifestUrl = `${base}/component-manifest.json`;
    root.innerHTML = `<div class="cv-loading">Loading 12 component videos...</div>`;

    fetch(manifestUrl)
      .then((r) => r.json())
      .then((manifest) => {
        let compIdx = 0;
        let sceneIdx = 0;
        let playing = false;
        let speed = 1;
        let fallbackStart = performance.now();
        let rafId = null;

        const audio = new Audio();
        audio.preload = "auto";
        audio.playsInline = true;

        root.innerHTML = `
          <div class="cv-shell">
            <div class="cv-picker" id="cvPicker"></div>
            <div class="cv-player">
              <div class="cv-topbar">
                <span class="cv-num" id="cvNum"></span>
                <span class="cv-title" id="cvTitle"></span>
                <span class="cv-dur" id="cvDur"></span>
              </div>
              <p class="cv-tagline" id="cvTagline"></p>
              <div class="cv-canvas-box">
                <canvas class="cv-canvas" width="${W}" height="${H}"></canvas>
              </div>
              <div class="cv-subbox">
                <div class="cv-scene-head" id="cvSceneHead"></div>
                <div class="cv-sub" id="cvSub"></div>
              </div>
              <div class="cv-scenes" id="cvScenes"></div>
              <div class="cv-controls">
                <button type="button" class="cv-btn cv-play" id="cvPlay">▶ Play Video</button>
                <button type="button" class="cv-btn" id="cvPrev">⏮ Prev</button>
                <button type="button" class="cv-btn" id="cvNext">⏭ Next</button>
                <button type="button" class="cv-btn" id="cvSpeed">1x</button>
              </div>
            </div>
          </div>
        `;

        const picker = root.querySelector("#cvPicker");
        const numEl = root.querySelector("#cvNum");
        const titleEl = root.querySelector("#cvTitle");
        const durEl = root.querySelector("#cvDur");
        const tagEl = root.querySelector("#cvTagline");
        const canvas = root.querySelector(".cv-canvas");
        const ctx = canvas.getContext("2d");
        const sceneHeadEl = root.querySelector("#cvSceneHead");
        const subEl = root.querySelector("#cvSub");
        const scenesBar = root.querySelector("#cvScenes");
        const playBtn = root.querySelector("#cvPlay");
        const prevBtn = root.querySelector("#cvPrev");
        const nextBtn = root.querySelector("#cvNext");
        const speedBtn = root.querySelector("#cvSpeed");

        function renderPicker() {
          picker.innerHTML = "";
          manifest.forEach((c, idx) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "cv-chip" + (idx === compIdx ? " active" : "");
            btn.textContent = `${c.num}. ${c.title.split("(")[0].trim()}`;
            btn.addEventListener("click", () => selectComponent(idx, true));
            picker.appendChild(btn);
          });
        }

        function renderScenesBar() {
          const comp = manifest[compIdx];
          scenesBar.innerHTML = "";
          comp.scenes.forEach((sc, idx) => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "cv-scene-pill" + (idx === sceneIdx ? " active" : "");
            b.textContent = `Part ${idx + 1}`;
            b.addEventListener("click", () => loadScene(idx, true));
            scenesBar.appendChild(b);
          });
        }

        function drawFrame(progress) {
          ctx.fillStyle = "#070c17";
          ctx.fillRect(0, 0, W, H);
          const sc = manifest[compIdx].scenes[sceneIdx];
          const fn = ANIMS[sc.anim];
          if (fn) fn(ctx, progress);
        }

        function loadScene(idx, autoPlay) {
          const comp = manifest[compIdx];
          sceneIdx = (idx + comp.scenes.length) % comp.scenes.length;
          const sc = comp.scenes[sceneIdx];
          sceneHeadEl.textContent = `${sc.heading} (${sceneIdx + 1}/${comp.scenes.length})`;
          subEl.textContent = sc.subtitle;
          renderScenesBar();

          audio.pause();
          audio.src = `${base}${sc.audio}`;
          audio.playbackRate = speed;
          fallbackStart = performance.now();

          if (autoPlay) {
            playing = true;
            playBtn.textContent = "⏸ Pause";
            audio.play().catch(() => {});
            startLoop();
          } else {
            playing = false;
            playBtn.textContent = "▶ Play Video";
            drawFrame(0.65);
          }
        }

        function selectComponent(idx, autoPlay) {
          compIdx = (idx + manifest.length) % manifest.length;
          const comp = manifest[compIdx];
          numEl.textContent = `VIDEO ${comp.num}/12`;
          titleEl.textContent = comp.title;
          durEl.textContent = `~${Math.round(comp.total_seconds)}s`;
          tagEl.textContent = comp.tagline;
          renderPicker();
          loadScene(0, autoPlay);
        }

        function tick(now) {
          if (!playing) return;
          const sc = manifest[compIdx].scenes[sceneIdx];
          const dur = sc.duration || 6;
          let p = 0;
          if (audio.duration && !Number.isNaN(audio.duration) && audio.duration > 0) {
            p = Math.min(1, audio.currentTime / audio.duration);
          } else {
            p = Math.min(1, ((now - fallbackStart) / 1000) * speed / dur);
          }
          drawFrame(p);
          rafId = requestAnimationFrame(tick);
        }

        function startLoop() {
          if (rafId) cancelAnimationFrame(rafId);
          rafId = requestAnimationFrame(tick);
        }

        audio.addEventListener("ended", () => {
          const comp = manifest[compIdx];
          if (sceneIdx < comp.scenes.length - 1) {
            loadScene(sceneIdx + 1, true);
          } else {
            playing = false;
            playBtn.textContent = "↺ Replay";
            drawFrame(1);
          }
        });

        playBtn.addEventListener("click", () => {
          const comp = manifest[compIdx];
          if (playing) {
            playing = false;
            audio.pause();
            playBtn.textContent = "▶ Play Video";
          } else {
            if (audio.ended && sceneIdx === comp.scenes.length - 1) {
              loadScene(0, true);
              return;
            }
            playing = true;
            playBtn.textContent = "⏸ Pause";
            audio.playbackRate = speed;
            audio.play().catch(() => {});
            startLoop();
          }
        });

        prevBtn.addEventListener("click", () => {
          if (sceneIdx > 0) loadScene(sceneIdx - 1, playing);
          else selectComponent(compIdx - 1, playing);
        });

        nextBtn.addEventListener("click", () => {
          const comp = manifest[compIdx];
          if (sceneIdx < comp.scenes.length - 1) loadScene(sceneIdx + 1, playing);
          else selectComponent(compIdx + 1, playing);
        });

        const speeds = [0.85, 1, 1.25];
        speedBtn.addEventListener("click", () => {
          speed = speeds[(speeds.indexOf(speed) + 1) % speeds.length];
          speedBtn.textContent = `${speed}x`;
          audio.playbackRate = speed;
        });

        selectComponent(0, false);
      })
      .catch((err) => {
        root.innerHTML = `<p>Could not load component videos: ${err}</p>`;
      });
  }

  document.addEventListener("DOMContentLoaded", () => {
    const el = document.querySelector("[data-component-theater]");
    if (el) createTheater(el);
  });
})();
