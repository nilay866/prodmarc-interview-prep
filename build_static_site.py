#!/usr/bin/env python3
"""Export the entire ProDMARC Interview Prep web reader to static HTML/JS/audio in ./docs for GitHub Pages."""

import html
import re
import shutil
from pathlib import Path

import serve

BASE_DIR = Path(__file__).resolve().parent
DOCS_DIR = BASE_DIR / "docs"


def rewrite_for_depth(html_str: str, depth: int) -> str:
    """Rewrite root-relative paths from serve.py so static files work under GitHub Pages subpaths."""
    prefix = "../" * depth if depth > 0 else "./"

    # Script tags
    html_str = html_str.replace('src="/lesson-videos.js"', f'src="{prefix}lesson-videos.js"')
    html_str = html_str.replace('src="/component-videos.js"', f'src="{prefix}component-videos.js"')

    # Set data-base-path on component theater so fetch/audio work under /<repo>/watch/
    base_attr = prefix.rstrip("/") or "."
    html_str = html_str.replace(
        '<div data-component-theater="1"></div>',
        f'<div data-component-theater="1" data-base-path="{base_attr}"></div>',
    )

    # Rewrite internal hrefs
    replacements = [
        ('href="/"', f'href="{prefix}index.html"'),
        ('href="/watch"', f'href="{prefix}watch/index.html"'),
        ('href="/lessons"', f'href="{prefix}lessons/index.html"'),
        ('href="/videos"', f'href="{prefix}videos/index.html"'),
    ]
    for old, new in replacements:
        html_str = html_str.replace(old, new)

    html_str = re.sub(
        r'href="/lesson/([^"/]+)"',
        rf'href="{prefix}lesson/\1/index.html"',
        html_str,
    )
    html_str = re.sub(
        r'href="/doc/([^"/]+)"',
        rf'href="{prefix}doc/\1/index.html"',
        html_str,
    )
    return html_str


def write_html(rel_path: str, page_bytes: bytes, depth: int) -> None:
    out_path = DOCS_DIR / rel_path
    out_path.parent.mkdir(parents=True, exist_ok=True)
    rendered = rewrite_for_depth(page_bytes.decode("utf-8"), depth)
    out_path.write_text(rendered, encoding="utf-8")


def main() -> None:
    if DOCS_DIR.exists():
        shutil.rmtree(DOCS_DIR)
    DOCS_DIR.mkdir(parents=True, exist_ok=True)

    # Copy static assets
    for fname in ("lesson-videos.js", "component-videos.js", "component-manifest.json"):
        shutil.copy2(BASE_DIR / fname, DOCS_DIR / fname)
    shutil.copytree(BASE_DIR / "audio", DOCS_DIR / "audio")
    (DOCS_DIR / ".nojekyll").write_text("", encoding="utf-8")

    # 1. Home page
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
    for slug, fname, label in serve.DOCUMENTS:
        cards.append(
            f'<a class="card" href="/doc/{slug}">'
            f"<strong>{html.escape(label)} ({html.escape(fname)})</strong>"
            f"<span>{html.escape(descriptions[slug])}</span></a>"
        )
    home_body = (
        "<h1>Nilay — ProDMARC Interview Prep</h1>"
        "<p><strong>Target Role:</strong> Cyber Security Consultant – ProDMARC Support (Progist Solutions LLP)<br>"
        "<strong>Interview:</strong> Tuesday 22nd at 11:30 AM (F2F) · 1st Floor, A Wing, Lodha iThink Techno Campus, Thane</p>"
        '<div class="card-grid">' + "\n".join(cards) + "</div>"
    )
    write_html("index.html", serve.render_page("Home", "home", home_body), depth=0)

    # 2. Watch (12 Component Videos)
    watch_body = (
        "<h1>12 Component Explainer Videos (With Voiceover)</h1>"
        "<p>Pick any component chip below and tap <strong>▶ Play Video</strong>. Each 40–55s video explains one single component in plain story language first.</p>"
        '<div data-component-theater="1"></div>'
    )
    write_html("watch/index.html", serve.render_page("12 Component Videos", "watch", watch_body), depth=1)

    # 3. Lessons index & individual lesson pages
    lessons = serve.get_lessons()
    l_cards = []
    for idx, item in enumerate(lessons, start=1):
        goal_html = f"<span>{serve.format_inline(item['goal'])}</span>" if item["goal"] else ""
        l_cards.append(
            f'<a class="card" href="/lesson/{html.escape(item["slug"])}">'
            f"<strong>{idx:02d}. {html.escape(item['title'])}</strong>"
            f"{goal_html}</a>"
        )
    lessons_body = (
        "<h1>Beginner Email Security Lessons (01–09)</h1>"
        "<p>Tap any lesson to read step-by-step analogies, technical breakdowns, diagrams, and interactive check-ins.</p>"
        '<div class="card-grid">' + "\n".join(l_cards) + "</div>"
    )
    write_html("lessons/index.html", serve.render_page("Lessons", "lessons", lessons_body), depth=1)

    # 4. Videos diagram theater
    v_blocks = []
    for idx, item in enumerate(lessons, start=1):
        slug = html.escape(item["slug"])
        v_blocks.append(
            f'<section style="margin-bottom:28px;">'
            f'<h2>{idx:02d}. {html.escape(item["title"])}</h2>'
            f'<div data-lesson-video="{slug}"></div>'
            f'<p><a class="lesson-nav-btn" href="/lesson/{slug}">Open Full Lesson {idx:02d} →</a></p>'
            f"</section>"
        )
    videos_body = (
        "<h1>Animated Email Security Videos (01–09)</h1>"
        "<p>Tap <strong>▶ Play</strong> on any video below for an animated step-by-step walkthrough (tap <strong>🔊 Voice</strong> for iPhone audio narration).</p>"
        + "\n".join(v_blocks)
    )
    write_html("videos/index.html", serve.render_page("Videos", "videos", videos_body), depth=1)

    # 5. Individual lessons
    for idx, item in enumerate(lessons):
        slug = item["slug"]
        raw = item["path"].read_text(encoding="utf-8")
        video_box = f'<div data-lesson-video="{html.escape(slug)}"></div>'
        body = video_box + serve.markdown_to_html(raw)
        if idx > 0:
            prev_item = lessons[idx - 1]
            prev_btn = f'<a class="lesson-nav-btn" href="/lesson/{html.escape(prev_item["slug"])}">← Previous Lesson</a>'
        else:
            prev_btn = '<span class="lesson-nav-btn disabled">← Previous Lesson</span>'
        all_btn = '<a class="lesson-nav-btn" href="/lessons">All Lessons</a>'
        if idx < len(lessons) - 1:
            next_item = lessons[idx + 1]
            next_btn = f'<a class="lesson-nav-btn primary" href="/lesson/{html.escape(next_item["slug"])}">Next Lesson →</a>'
        else:
            next_btn = '<span class="lesson-nav-btn disabled">Next Lesson →</span>'
        body += f'<div class="lesson-nav">{prev_btn}{all_btn}{next_btn}</div>'
        write_html(f"lesson/{slug}/index.html", serve.render_page(item["title"], slug, body), depth=2)

    # 6. Documents
    for slug, fname, label in serve.DOCUMENTS:
        raw = (BASE_DIR / fname).read_text(encoding="utf-8")
        if fname.endswith(".sh"):
            body = f"<h1>{html.escape(fname)}</h1><pre><code>{html.escape(raw)}</code></pre>"
        else:
            body = serve.markdown_to_html(raw)
        write_html(f"doc/{slug}/index.html", serve.render_page(label, slug, body), depth=2)

    print(f"Static GitHub Pages site built in {DOCS_DIR}")


if __name__ == "__main__":
    main()
