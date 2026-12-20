#!/usr/bin/env python3
"""Lightweight, zero-dependency mobile-first web reader for ProDMARC interview prep."""

import html
import http.server
import os
import re
import socket
import socketserver
import sys
from pathlib import Path
from urllib.parse import urlparse

BASE_DIR = Path(__file__).resolve().parent
LESSONS_DIR = BASE_DIR / "lessons"
HOST = "0.0.0.0"
PORT = int(os.environ.get("PORT", "8765"))

DOCUMENTS = [
    ("qa", "01-rapid-fire-qa-bank.md", "25 Q&A"),
    ("labs", "02-email-header-dns-labs.md", "3 Labs"),
    ("cheatsheet", "03-dns-audit-cheatsheet.md", "DNS Cheat-Sheet"),
    ("script", "03-email-sec-audit.sh", "Audit Script"),
    ("mock", "04-mock-interview-script-and-rubric.md", "Mock + Rubric"),
]
DOC_MAP = {slug: (fname, label) for slug, fname, label in DOCUMENTS}


def get_lessons() -> list[dict]:
    """Return ordered metadata for all markdown lessons in lessons/*.md."""
    if not LESSONS_DIR.is_dir():
        return []
    lessons = []
    for path in sorted(LESSONS_DIR.glob("*.md")):
        raw = path.read_text(encoding="utf-8")
        title = path.stem.replace("-", " ").title()
        goal = ""
        first_para = ""
        saw_title = False
        for line in raw.splitlines():
            s = line.strip()
            if s.startswith("# ") and not saw_title:
                title = s[2:].strip()
                saw_title = True
            elif not goal and "**Goal:**" in s:
                goal = re.sub(r"^>\s*", "", s)
                goal = re.sub(r"\*\*Goal:\*\*\s*", "", goal).strip()
            elif saw_title and not first_para and s and not s.startswith(("#", ">", "---", "```", "*", "-", "1.")):
                first_para = s
        lessons.append({"slug": path.stem, "path": path, "title": title, "goal": goal or first_para})
    return lessons


def format_inline(text: str) -> str:
    """Escape HTML and render inline code, bold, italic, and links."""
    escaped = html.escape(text)
    code_spans = []

    def stash_code(match: re.Match) -> str:
        code_spans.append(f"<code>{match.group(1)}</code>")
        return f"\x00CODE{len(code_spans) - 1}\x00"

    escaped = re.sub(r"`([^`]+)`", stash_code, escaped)
    escaped = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", escaped)
    escaped = re.sub(r"(?<!\*)\*([^*]+)\*(?!\*)", r"<em>\1</em>", escaped)
    escaped = re.sub(
        r"\[([^\]]+)\]\((https?://[^)]+)\)",
        r'<a href="\2" target="_blank" rel="noopener">\1</a>',
        escaped,
    )

    for idx, code_html in enumerate(code_spans):
        escaped = escaped.replace(f"\x00CODE{idx}\x00", code_html)
    return escaped


def markdown_to_html(md_text: str) -> str:
    """Convert subset of GitHub-flavored Markdown used in prep docs into clean HTML."""
    lines = md_text.splitlines()
    out = []
    i = 0
    n = len(lines)

    def is_table_sep(line: str) -> bool:
        s = line.strip()
        return "|" in s and bool(re.match(r"^\|?[\s:\-|]+\|?$", s))

    while i < n:
        line = lines[i]
        stripped = line.strip()

        if not stripped:
            i += 1
            continue

        # Fenced code block
        if stripped.startswith("```"):
            lang = stripped[3:].strip()
            i += 1
            code_lines = []
            while i < n and not lines[i].strip().startswith("```"):
                code_lines.append(lines[i])
                i += 1
            i += 1
            code_body = html.escape("\n".join(code_lines))
            lang_attr = f' data-lang="{html.escape(lang)}"' if lang else ""
            out.append(f'<pre{lang_attr}><code>{code_body}</code></pre>')
            continue

        # Interactive <details> / <summary> spoiler block
        if re.match(r"^<details\b[^>]*>", stripped, re.IGNORECASE):
            inner_lines = []
            summary_text = "Details"
            remainder = re.sub(r"^<details\b[^>]*>", "", stripped, flags=re.IGNORECASE).strip()
            if remainder:
                sm = re.match(r"^<summary>(.*?)</summary>(.*)$", remainder, re.IGNORECASE)
                if sm:
                    summary_text = sm.group(1).strip()
                    if sm.group(2).strip():
                        inner_lines.append(sm.group(2).strip())
            i += 1
            while i < n:
                cur_s = lines[i].strip()
                if re.match(r"^</details>", cur_s, re.IGNORECASE):
                    i += 1
                    break
                sm = re.match(r"^<summary>(.*?)</summary>$", cur_s, re.IGNORECASE)
                if sm and summary_text == "Details":
                    summary_text = sm.group(1).strip()
                    i += 1
                    continue
                inner_lines.append(lines[i])
                i += 1
            inner_html = markdown_to_html("\n".join(inner_lines))
            out.append(
                f"<details><summary>{format_inline(summary_text)}</summary>"
                f'<div class="details-body">{inner_html}</div></details>'
            )
            continue

        # Horizontal rule
        if re.match(r"^---+$", stripped):
            out.append("<hr>")
            i += 1
            continue

        # Headings
        hm = re.match(r"^(#{1,4})\s+(.*)$", line)
        if hm:
            lvl = len(hm.group(1))
            text = format_inline(hm.group(2).strip())
            out.append(f"<h{lvl}>{text}</h{lvl}>")
            i += 1
            continue

        # Blockquote
        if stripped.startswith(">"):
            bq_lines = []
            while i < n and lines[i].strip().startswith(">"):
                bq_lines.append(re.sub(r"^>\s?", "", lines[i].strip()))
                i += 1
            inner = "<br>".join(format_inline(x) for x in bq_lines if x)
            out.append(f"<blockquote>{inner}</blockquote>")
            continue

        # Markdown table
        if "|" in stripped and i + 1 < n and is_table_sep(lines[i + 1]):
            headers = [c.strip() for c in stripped.strip("|").split("|")]
            i += 2
            rows = []
            while i < n and "|" in lines[i].strip() and lines[i].strip():
                rows.append([c.strip() for c in lines[i].strip().strip("|").split("|")])
                i += 1
            thead = "".join(f"<th>{format_inline(h)}</th>" for h in headers)
            tbody = ""
            for r in rows:
                cells = "".join(f"<td>{format_inline(c)}</td>" for c in r)
                tbody += f"<tr>{cells}</tr>"
            out.append(
                f'<div class="table-wrap"><table><thead><tr>{thead}</tr></thead>'
                f"<tbody>{tbody}</tbody></table></div>"
            )
            continue

        # Unordered or ordered list
        if re.match(r"^(\s*)([-*]|\d+\.)\s+", line):
            is_ordered = bool(re.match(r"^\s*\d+\.\s+", line))
            tag = "ol" if is_ordered else "ul"
            items = []
            while i < n:
                cur = lines[i]
                if not cur.strip():
                    break
                m = re.match(r"^\s*(?:[-*]|\d+\.)\s+(.*)$", cur)
                if m:
                    items.append(m.group(1))
                    i += 1
                elif cur.startswith("  ") and items:
                    items[-1] += " " + cur.strip()
                    i += 1
                else:
                    break
            li_html = "".join(f"<li>{format_inline(it)}</li>" for it in items)
            out.append(f"<{tag}>{li_html}</{tag}>")
            continue

        # Paragraph
        para_lines = []
        while i < n and lines[i].strip() and not (
            lines[i].strip().startswith(("```", ">", "#"))
            or re.match(r"^<details\b", lines[i].strip(), re.IGNORECASE)
            or re.match(r"^---+$", lines[i].strip())
            or re.match(r"^\s*(?:[-*]|\d+\.)\s+", lines[i])
        ):
            para_lines.append(lines[i].strip())
            i += 1
        out.append(f'<p>{" ".join(format_inline(p) for p in para_lines)}</p>')

    return "\n".join(out)


def render_page(title: str, active_slug: str, body_html: str) -> bytes:
    lessons_active = active_slug == "lessons" or active_slug.startswith("lesson-")
    nav_links = [
        '<a href="/" class="nav-pill ' + ("active" if active_slug == "home" else "") + '">Home</a>',
        '<a href="/watch" class="nav-pill ' + ("active" if active_slug == "watch" else "") + '">12 Videos (Voice)</a>',
        '<a href="/lessons" class="nav-pill ' + ("active" if lessons_active else "") + '">Lessons</a>',
        '<a href="/videos" class="nav-pill ' + ("active" if active_slug == "videos" else "") + '">Diagrams</a>',
    ]
    for slug, _, label in DOCUMENTS:
        cls = "nav-pill active" if slug == active_slug else "nav-pill"
        nav_links.append(f'<a href="/doc/{slug}" class="{cls}">{html.escape(label)}</a>')
    nav_html = "\n".join(nav_links)

    page = f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <title>{html.escape(title)} — ProDMARC Prep</title>
  <style>
    :root {{
      --bg: #0f172a;
      --surface: #1e293b;
      --surface-2: #0b1220;
      --text: #e2e8f0;
      --muted: #94a3b8;
      --accent: #38bdf8;
      --accent-soft: rgba(56, 189, 248, 0.14);
      --border: #334155;
      --quote-bg: #172554;
    }}
    [data-theme="light"] {{
      --bg: #f8fafc;
      --surface: #ffffff;
      --surface-2: #f1f5f9;
      --text: #0f172a;
      --muted: #475569;
      --accent: #0284c7;
      --accent-soft: rgba(2, 132, 199, 0.12);
      --border: #cbd5e1;
      --quote-bg: #eff6ff;
    }}
    * {{ box-sizing: border-box; }}
    body {{
      margin: 0;
      background: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif;
      font-size: 16px;
      line-height: 1.62;
      -webkit-text-size-adjust: 100%;
    }}
    header {{
      position: sticky;
      top: 0;
      z-index: 20;
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      padding: env(safe-area-inset-top) 12px 10px 12px;
      backdrop-filter: blur(10px);
    }}
    .top-bar {{
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-top: 8px;
      margin-bottom: 8px;
    }}
    .brand {{
      font-weight: 700;
      font-size: 15px;
      letter-spacing: 0.2px;
      color: var(--accent);
    }}
    .theme-btn {{
      background: var(--surface-2);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 999px;
      padding: 5px 12px;
      font-size: 13px;
      cursor: pointer;
    }}
    nav {{
      display: flex;
      gap: 8px;
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: none;
      padding-bottom: 2px;
    }}
    nav::-webkit-scrollbar {{ display: none; }}
    .nav-pill {{
      flex: 0 0 auto;
      text-decoration: none;
      color: var(--muted);
      background: var(--surface-2);
      border: 1px solid var(--border);
      padding: 6px 12px;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 600;
      white-space: nowrap;
    }}
    .nav-pill.active {{
      color: var(--accent);
      background: var(--accent-soft);
      border-color: var(--accent);
    }}
    main {{
      max-width: 820px;
      margin: 0 auto;
      padding: 18px 16px 64px 16px;
    }}
    h1 {{ font-size: 1.5rem; line-height: 1.25; margin: 0 0 12px; }}
    h2 {{
      font-size: 1.22rem;
      margin: 28px 0 10px;
      padding-bottom: 6px;
      border-bottom: 1px solid var(--border);
      color: var(--accent);
    }}
    h3 {{ font-size: 1.05rem; margin: 20px 0 8px; }}
    p {{ margin: 10px 0; }}
    ul, ol {{ padding-left: 22px; margin: 8px 0 14px; }}
    li {{ margin: 6px 0; }}
    code {{
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.88em;
      background: var(--surface-2);
      padding: 2px 5px;
      border-radius: 5px;
      border: 1px solid var(--border);
      word-break: break-word;
    }}
    pre {{
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 12px;
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      font-size: 13px;
      line-height: 1.45;
      margin: 12px 0;
    }}
    pre code {{
      background: transparent;
      border: none;
      padding: 0;
      word-break: normal;
      white-space: pre;
    }}
    blockquote {{
      margin: 10px 0 16px;
      padding: 12px 14px;
      background: var(--quote-bg);
      border-left: 4px solid var(--accent);
      border-radius: 8px;
      font-size: 15.5px;
    }}
    hr {{
      border: none;
      border-top: 1px solid var(--border);
      margin: 22px 0;
    }}
    .table-wrap {{
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      margin: 12px 0;
      border: 1px solid var(--border);
      border-radius: 8px;
    }}
    table {{
      border-collapse: collapse;
      width: 100%;
      font-size: 14px;
    }}
    th, td {{
      text-align: left;
      padding: 9px 10px;
      border-bottom: 1px solid var(--border);
      vertical-align: top;
    }}
    th {{ background: var(--surface); font-weight: 700; }}
    .card-grid {{
      display: grid;
      grid-template-columns: 1fr;
      gap: 12px;
      margin-top: 16px;
    }}
    .card {{
      display: block;
      text-decoration: none;
      color: var(--text);
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 14px 16px;
    }}
    .card strong {{ color: var(--accent); display: block; margin-bottom: 4px; }}
    .card span {{ color: var(--muted); font-size: 14px; }}
    details {{
      margin: 14px 0;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 10px;
      overflow: hidden;
    }}
    summary {{
      padding: 12px 14px;
      min-height: 44px;
      display: flex;
      align-items: center;
      font-weight: 700;
      color: var(--accent);
      cursor: pointer;
      list-style: none;
      -webkit-tap-highlight-color: transparent;
    }}
    summary::-webkit-details-marker {{ display: none; }}
    summary::before {{
      content: "▶";
      font-size: 11px;
      margin-right: 10px;
      transition: transform 0.15s ease;
    }}
    details[open] summary::before {{ transform: rotate(90deg); }}
    details[open] summary {{
      border-bottom: 1px solid var(--border);
      background: var(--accent-soft);
    }}
    .details-body {{
      padding: 12px 14px;
    }}
    .details-body > :first-child {{ margin-top: 0; }}
    .details-body > :last-child {{ margin-bottom: 0; }}
    .lesson-nav {{
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      justify-content: space-between;
      align-items: center;
      margin-top: 28px;
      padding-top: 16px;
      border-top: 1px solid var(--border);
    }}
    .lesson-nav-btn {{
      display: inline-flex;
      align-items: center;
      min-height: 44px;
      padding: 10px 14px;
      border-radius: 10px;
      text-decoration: none;
      font-weight: 600;
      font-size: 14px;
      color: var(--text);
      background: var(--surface);
      border: 1px solid var(--border);
    }}
    .lesson-nav-btn.primary {{
      color: var(--accent);
      border-color: var(--accent);
      background: var(--accent-soft);
    }}
    .lesson-nav-btn.disabled {{
      color: var(--muted);
      opacity: 0.55;
      pointer-events: none;
    }}
    .vp-wrap {{
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 12px;
      margin: 14px 0 22px;
    }}
    .vp-head {{
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      margin-bottom: 10px;
    }}
    .vp-badge {{
      background: var(--accent-soft);
      color: var(--accent);
      border: 1px solid var(--accent);
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.5px;
      padding: 2px 8px;
      border-radius: 999px;
    }}
    .vp-title {{
      font-weight: 700;
      font-size: 14.5px;
      color: var(--text);
    }}
    .vp-stage-box {{
      width: 100%;
      aspect-ratio: 2 / 1;
      background: #070c17;
      border: 1px solid var(--border);
      border-radius: 10px;
      overflow: hidden;
    }}
    .vp-svg {{
      width: 100%;
      height: 100%;
      display: block;
    }}
    .vp-captions {{
      margin-top: 10px;
      padding: 10px 12px;
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: 10px;
    }}
    .vp-scene-label {{
      font-size: 12px;
      font-weight: 800;
      color: var(--accent);
      text-transform: uppercase;
      letter-spacing: 0.4px;
    }}
    .vp-analogy {{
      font-size: 13.5px;
      font-weight: 700;
      color: #fbbf24;
      margin-top: 3px;
    }}
    [data-theme="light"] .vp-analogy {{
      color: #b45309;
    }}
    .vp-caption-text {{
      font-size: 14.5px;
      margin-top: 4px;
      color: var(--text);
    }}
    .vp-timeline {{
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-top: 10px;
    }}
    .vp-scrubber {{
      width: 100%;
      accent-color: var(--accent);
      height: 28px;
      cursor: pointer;
    }}
    .vp-scene-dots {{
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
    }}
    .vp-dot {{
      min-height: 34px;
      padding: 4px 10px;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--muted);
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }}
    .vp-dot.active {{
      color: var(--accent);
      border-color: var(--accent);
      background: var(--accent-soft);
    }}
    .vp-controls {{
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 10px;
    }}
    .vp-btn {{
      flex: 1 1 auto;
      min-height: 44px;
      padding: 8px 12px;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--text);
      font-size: 13.5px;
      font-weight: 700;
      cursor: pointer;
      -webkit-tap-highlight-color: transparent;
    }}
    .vp-play {{
      background: var(--accent-soft);
      border-color: var(--accent);
      color: var(--accent);
    }}
    .cv-picker {{
      display: flex;
      gap: 8px;
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      padding: 4px 0 12px;
      scrollbar-width: none;
    }}
    .cv-picker::-webkit-scrollbar {{ display: none; }}
    .cv-chip {{
      flex: 0 0 auto;
      min-height: 40px;
      padding: 7px 12px;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--muted);
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
      -webkit-tap-highlight-color: transparent;
    }}
    .cv-chip.active {{
      color: var(--accent);
      border-color: var(--accent);
      background: var(--accent-soft);
    }}
    .cv-player {{
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 12px;
    }}
    .cv-topbar {{
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }}
    .cv-num {{
      background: var(--accent-soft);
      color: var(--accent);
      border: 1px solid var(--accent);
      border-radius: 999px;
      padding: 2px 9px;
      font-size: 11px;
      font-weight: 800;
    }}
    .cv-title {{
      font-size: 15.5px;
      font-weight: 800;
      flex: 1 1 auto;
    }}
    .cv-dur {{
      font-size: 12px;
      color: var(--muted);
      font-weight: 700;
    }}
    .cv-tagline {{
      margin: 6px 0 10px;
      color: var(--muted);
      font-size: 14px;
    }}
    .cv-canvas-box {{
      width: 100%;
      aspect-ratio: 800 / 430;
      background: #070c17;
      border: 1px solid var(--border);
      border-radius: 12px;
      overflow: hidden;
    }}
    .cv-canvas {{
      width: 100%;
      height: 100%;
      display: block;
    }}
    .cv-subbox {{
      margin-top: 10px;
      padding: 10px 12px;
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: 10px;
    }}
    .cv-scene-head {{
      font-size: 12px;
      font-weight: 800;
      color: var(--accent);
      text-transform: uppercase;
    }}
    .cv-sub {{
      margin-top: 4px;
      font-size: 15px;
      font-weight: 600;
    }}
    .cv-scenes {{
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
      margin-top: 10px;
    }}
    .cv-scene-pill {{
      min-height: 36px;
      padding: 5px 12px;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--muted);
      font-size: 12.5px;
      font-weight: 700;
      cursor: pointer;
    }}
    .cv-scene-pill.active {{
      color: var(--accent);
      border-color: var(--accent);
      background: var(--accent-soft);
    }}
    .cv-controls {{
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 10px;
    }}
    .cv-btn {{
      flex: 1 1 auto;
      min-height: 46px;
      padding: 8px 12px;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--text);
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
      -webkit-tap-highlight-color: transparent;
    }}
    .cv-play {{
      background: var(--accent-soft);
      border-color: var(--accent);
      color: var(--accent);
    }}
  </style>
  <script src="/lesson-videos.js" defer></script>
  <script src="/component-videos.js" defer></script>
</head>
<body>
  <header>
    <div class="top-bar">
      <div class="brand">ProDMARC Prep Reader</div>
      <button class="theme-btn" id="themeBtn" type="button">Light / Dark</button>
    </div>
    <nav>{nav_html}</nav>
  </header>
  <main>{body_html}</main>
  <script>
    (function() {{
      const root = document.documentElement;
      const saved = localStorage.getItem('prep-theme');
      if (saved) root.setAttribute('data-theme', saved);
      document.getElementById('themeBtn').addEventListener('click', function() {{
        const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        root.setAttribute('data-theme', next);
        localStorage.setItem('prep-theme', next);
      }});
    }})();
  </script>
</body>
</html>"""
    return page.encode("utf-8")


class PrepHandler(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path

        if path == "/lesson-videos.js" or path == "/component-videos.js":
            fpath = BASE_DIR / path.lstrip("/")
            if fpath.is_file():
                self._send_bytes(fpath.read_bytes(), "application/javascript; charset=utf-8")
                return

        if path == "/component-manifest.json":
            mpath = BASE_DIR / "component-manifest.json"
            if mpath.is_file():
                self._send_bytes(mpath.read_bytes(), "application/json; charset=utf-8")
                return

        if path.startswith("/audio/"):
            rel = path[len("/audio/"):]
            audio_root = (BASE_DIR / "audio").resolve()
            apath = (audio_root / rel).resolve()
            if apath.is_file() and audio_root in apath.parents and apath.suffix == ".m4a":
                self._send_audio(apath)
                return

        if path == "/" or path == "/index.html":
            cards = [
                '<a class="card" href="/watch">'
                "<strong>12 Bite-Sized Narrated Component Videos (Start Here!)</strong>"
                "<span>1 short story-driven animated video with real voice narration for EVERY single component (Journey, Two Addresses, DNS, PTR, SPF, DKIM, DMARC, Reports, ARC, BIMI, MTA-STS, BEC/Dangling DNS).</span></a>",
                '<a class="card" href="/lessons">'
                "<strong>Lessons 1–9 (Beginner Email Security Course)</strong>"
                "<span>Zero-background step-by-step lessons with animated video walkthroughs, analogies, ASCII diagrams, labeled snippets, and Reveal Answer check-ins.</span></a>",
                '<a class="card" href="/videos">'
                "<strong>Diagram Theater (Lessons 1–9)</strong>"
                "<span>Interactive protocol diagram walkthroughs for all 9 lessons.</span></a>",
            ]
            descriptions = {
                "qa": "25 crisp 30-second spoken answers aligned with progist.net (ProDMARC 7-stage flow, ProBIMI, ProDISCOVER, ProPATROL, SPF/DKIM/DMARC/ASM & escalations).",
                "labs": "3 realistic raw email header + dig/openssl troubleshooting labs with root-cause and customer summary.",
                "cheatsheet": "Quick-recall dig, openssl s_client, RBL check commands, and DNS panel gotchas.",
                "script": "03-email-sec-audit.sh source code for SPF lookup counting, DKIM, DMARC, MTA-STS & dangling CNAMEs.",
                "mock": "Round 1 (Technical) + Round 2 (CSM & Escalations) script with 1–5 scoring rubric.",
            }
            for slug, fname, label in DOCUMENTS:
                cards.append(
                    f'<a class="card" href="/doc/{slug}">'
                    f"<strong>{html.escape(label)} ({html.escape(fname)})</strong>"
                    f"<span>{html.escape(descriptions[slug])}</span></a>"
                )
            body = (
                "<h1>Nilay — ProDMARC Interview Prep</h1>"
                "<p><strong>Target Role:</strong> Cyber Security Consultant – ProDMARC Support (Progist Solutions LLP)<br>"
                "<strong>Interview:</strong> Tuesday 22nd at 11:30 AM (F2F) · 1st Floor, A Wing, Lodha iThink Techno Campus, Thane</p>"
                '<div class="card-grid">' + "\n".join(cards) + "</div>"
            )
            self._send_html(render_page("Home", "home", body))
            return

        if path == "/lessons" or path == "/lessons/":
            lessons = get_lessons()
            cards = []
            for idx, item in enumerate(lessons, start=1):
                goal_html = f"<span>{format_inline(item['goal'])}</span>" if item["goal"] else ""
                cards.append(
                    f'<a class="card" href="/lesson/{html.escape(item["slug"])}">'
                    f"<strong>{idx:02d}. {html.escape(item['title'])}</strong>"
                    f"{goal_html}</a>"
                )
            body = (
                "<h1>Beginner Email Security Lessons (01–09)</h1>"
                "<p>Tap any lesson to read step-by-step analogies, technical breakdowns, diagrams, and interactive check-ins.</p>"
                '<div class="card-grid">' + "\n".join(cards) + "</div>"
            )
            self._send_html(render_page("Lessons", "lessons", body))
            return

        if path == "/watch" or path == "/watch/":
            body = (
                "<h1>12 Component Explainer Videos (With Voiceover)</h1>"
                "<p>Pick any component chip below and tap <strong>▶ Play Video</strong>. Each 40–55s video explains one single component in plain story language first.</p>"
                '<div data-component-theater="1"></div>'
            )
            self._send_html(render_page("12 Component Videos", "watch", body))
            return

        if path == "/videos" or path == "/videos/":
            lessons = get_lessons()
            blocks = []
            for idx, item in enumerate(lessons, start=1):
                slug = html.escape(item["slug"])
                blocks.append(
                    f'<section style="margin-bottom:28px;">'
                    f'<h2>{idx:02d}. {html.escape(item["title"])}</h2>'
                    f'<div data-lesson-video="{slug}"></div>'
                    f'<p><a class="lesson-nav-btn" href="/lesson/{slug}">Open Full Lesson {idx:02d} →</a></p>'
                    f"</section>"
                )
            body = (
                "<h1>Animated Email Security Videos (01–09)</h1>"
                "<p>Tap <strong>▶ Play</strong> on any video below for an animated step-by-step walkthrough (tap <strong>🔊 Voice</strong> for iPhone audio narration).</p>"
                + "\n".join(blocks)
            )
            self._send_html(render_page("Videos", "videos", body))
            return

        if path.startswith("/lesson/"):
            slug = path[len("/lesson/"):].strip("/")
            lessons = get_lessons()
            idx_map = {item["slug"]: idx for idx, item in enumerate(lessons)}
            if slug in idx_map:
                idx = idx_map[slug]
                item = lessons[idx]
                raw = item["path"].read_text(encoding="utf-8")
                video_box = f'<div data-lesson-video="{html.escape(slug)}"></div>'
                body = video_box + markdown_to_html(raw)
                if idx > 0:
                    prev_item = lessons[idx - 1]
                    prev_btn = (
                        f'<a class="lesson-nav-btn" href="/lesson/{html.escape(prev_item["slug"])}">'
                        f"← Previous Lesson</a>"
                    )
                else:
                    prev_btn = '<span class="lesson-nav-btn disabled">← Previous Lesson</span>'
                all_btn = '<a class="lesson-nav-btn" href="/lessons">All Lessons</a>'
                if idx < len(lessons) - 1:
                    next_item = lessons[idx + 1]
                    next_btn = (
                        f'<a class="lesson-nav-btn primary" href="/lesson/{html.escape(next_item["slug"])}">'
                        f"Next Lesson →</a>"
                    )
                else:
                    next_btn = '<span class="lesson-nav-btn disabled">Next Lesson →</span>'
                body += f'<div class="lesson-nav">{prev_btn}{all_btn}{next_btn}</div>'
                self._send_html(render_page(item["title"], slug, body))
                return

        if path.startswith("/doc/"):
            slug = path[len("/doc/"):].strip("/")
            if slug in DOC_MAP:
                fname, label = DOC_MAP[slug]
                fpath = BASE_DIR / fname
                if fpath.is_file():
                    raw = fpath.read_text(encoding="utf-8")
                    if fname.endswith(".sh"):
                        body = f"<h1>{html.escape(fname)}</h1><pre><code>{html.escape(raw)}</code></pre>"
                    else:
                        body = markdown_to_html(raw)
                    self._send_html(render_page(label, slug, body))
                    return

        self.send_response(404)
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.end_headers()
        self.wfile.write(b"Not Found")

    def _send_html(self, payload: bytes):
        self._send_bytes(payload, "text/html; charset=utf-8")

    def _send_bytes(self, payload: bytes, content_type: str):
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(payload)

    def _send_audio(self, apath: Path):
        data = apath.read_bytes()
        total = len(data)
        range_hdr = self.headers.get("Range")
        if range_hdr and range_hdr.startswith("bytes="):
            spec = range_hdr[6:].split(",")[0].strip()
            start_s, end_s = spec.split("-", 1)
            start = int(start_s) if start_s else 0
            end = int(end_s) if end_s else total - 1
            end = min(end, total - 1)
            if 0 <= start <= end < total:
                chunk = data[start:end + 1]
                self.send_response(206)
                self.send_header("Content-Type", "audio/mp4")
                self.send_header("Accept-Ranges", "bytes")
                self.send_header("Content-Range", f"bytes {start}-{end}/{total}")
                self.send_header("Content-Length", str(len(chunk)))
                self.end_headers()
                self.wfile.write(chunk)
                return
        self.send_response(200)
        self.send_header("Content-Type", "audio/mp4")
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(total))
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, fmt, *args):
        sys.stderr.write(f"[HTTP] {self.address_string()} - {fmt % args}\n")


class ReusableTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True
    daemon_threads = True


if __name__ == "__main__":
    with ReusableTCPServer((HOST, PORT), PrepHandler) as httpd:
        print(f"Serving ProDMARC Interview Prep on http://{HOST}:{PORT}", flush=True)
        httpd.serve_forever()
