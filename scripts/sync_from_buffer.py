#!/usr/bin/env python3
"""
Sync newly published RSG-Spain carousel posts from Buffer (Instagram channel)
into Archiva2, extract canonical title/authors/tags, update metadata.json,
and regenerate posts.json.

Environment variables:
  BUFFER_API_KEY   (required) Buffer Personal API Key from publish.buffer.com/settings/api
  GEMINI_API_KEY   (optional) Free Gemini API key for multimodal title/author/tag extraction
                              from Slide 1 + Last Slide + caption (falls back to regex/rules)
  BUFFER_CHANNEL_ID (optional) Override auto-discovered Instagram channel ID
  GEMINI_MODEL      (optional) Default: gemini-2.5-flash
"""

import argparse
import base64
import json
import os
import re
import subprocess
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT_DIR)

import generate_posts  # noqa: E402

BUFFER_API_URL = "https://api.buffer.com"
STATE_FILE = os.path.join(ROOT_DIR, ".buffer_sync_state.json")
METADATA_FILE = os.path.join(ROOT_DIR, "metadata.json")
SUMMARY_FILE = os.path.join(ROOT_DIR, ".buffer_sync_summary.md")

CATEGORY_MAP = {
    "bioinforma2": ("bioinforma2", "Bioinforma2"),
    "bioinfocomms": ("bioinfocomms", "BioinfoComms"),
    "bioinfopaths": ("bioinfopaths", "BioinfoPaths"),
}

MIN_CAROUSEL_IMAGES = 3


def graphql_request(api_key: str, query: str, variables: dict | None = None) -> dict:
    payload = {"query": query}
    if variables:
        payload["variables"] = variables
    req = urllib.request.Request(
        BUFFER_API_URL,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "User-Agent": "RSG-Spain-Archiva2-Sync/1.0",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            body = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"Buffer API HTTP {exc.code}: {detail}") from exc

    if body.get("errors"):
        raise RuntimeError(f"Buffer GraphQL errors: {json.dumps(body['errors'])}")
    return body.get("data", {})


def discover_org_and_channel(api_key: str, override_channel_id: str = "") -> tuple[str, str, str]:
    org_data = graphql_request(
        api_key,
        "query GetOrganizations { account { organizations { id name } } }",
    )
    orgs = org_data.get("account", {}).get("organizations", [])
    if not orgs:
        raise RuntimeError("No organizations found for this BUFFER_API_KEY.")

    for org in orgs:
        org_id = org["id"]
        ch_data = graphql_request(
            api_key,
            """
            query GetChannels($orgId: OrganizationId!) {
              channels(input: { organizationId: $orgId }) {
                id
                name
                displayName
                service
              }
            }
            """,
            {"orgId": org_id},
        )
        channels = ch_data.get("channels", [])
        if override_channel_id:
            for ch in channels:
                if ch["id"] == override_channel_id:
                    return org_id, ch["id"], ch.get("name") or ch.get("displayName") or ch["id"]
        for ch in channels:
            if (ch.get("service") or "").lower() == "instagram":
                return org_id, ch["id"], ch.get("name") or ch.get("displayName") or ch["id"]

    raise RuntimeError("No Instagram channel found in your Buffer account.")


def fetch_sent_posts(api_key: str, org_id: str, channel_id: str, limit: int = 25) -> list[dict]:
    data = graphql_request(
        api_key,
        """
        query GetSentPosts($orgId: OrganizationId!, $channelId: ChannelId!, $first: Int!) {
          posts(
            first: $first
            input: {
              organizationId: $orgId
              filter: {
                channelIds: [$channelId]
                status: [sent]
              }
              sort: [{ field: dueAt, direction: desc }]
            }
          ) {
            edges {
              node {
                id
                text
                status
                dueAt
                sentAt
                assets {
                  id
                  type
                  mimeType
                  source
                }
              }
            }
          }
        }
        """,
        {"orgId": org_id, "channelId": channel_id, "first": limit},
    )
    edges = data.get("posts", {}).get("edges", [])
    return [edge["node"] for edge in edges if edge.get("node")]


def detect_ext(data: bytes) -> tuple[str, str]:
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return ".png", "image/png"
    if data[:2] == b"\xff\xd8":
        return ".jpg", "image/jpeg"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return ".webp", "image/webp"
    return ".png", "image/png"


def download_bytes(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.read()


def detect_category_from_text(text: str) -> str | None:
    lower = (text or "").lower()
    if "#bioinfopaths" in lower or "bioinfopaths" in lower:
        return "bioinfopaths"
    if "#bioinfocomms" in lower or "bioinfocomms" in lower:
        return "bioinfocomms"
    if "#bioinforma2" in lower or "bioinforma2" in lower:
        return "bioinforma2"
    return None


def load_canonical_vocab(metadata: dict) -> tuple[list[str], list[str]]:
    tags = sorted({t for entry in metadata.values() for t in entry.get("tags", [])})
    authors = sorted({a for entry in metadata.values() for a in entry.get("authors", [])})
    return tags, authors


def extract_author_from_caption(text: str, canonical_authors: list[str]) -> list[str]:
    authors = []
    for line in (text or "").splitlines():
        m = re.match(r"^\s*(?:post|cr[eé]ditos(?:\s+del\s+post)?|autor(?:a|es|ía)?|idea)\s*:\s*(.+)$", line, re.I)
        if not m:
            continue
        raw = m.group(1).strip().rstrip(".")
        for part in re.split(r",|\sy\s|&", raw):
            name = part.strip().lstrip("@").strip()
            if not name or len(name) < 3 or "http" in name.lower():
                continue
            # Match canonical full name if prefix matches
            norm_name = generate_posts.normalize_ascii(name)
            matched = next(
                (ca for ca in canonical_authors if generate_posts.normalize_ascii(ca).startswith(norm_name)),
                name,
            )
            if matched not in authors:
                authors.append(matched)
    return authors


def sanitize_folder_title(title: str) -> str:
    clean = re.sub(r"[/\\:*?\"<>|\r\n]+", " ", title or "").strip()
    clean = re.sub(r"\s{2,}", " ", clean).strip(" .-_")
    return clean[:90] or "Nuevo post"


def extract_title_fallback(text: str, category_key: str) -> str:
    for line in (text or "").splitlines():
        line = re.sub(r"#\S+", "", line).strip()
        line = re.sub(r"[^\w\sáéíóúÁÉÍÓÚñÑüÜ()¿?¡!.,-]", "", line).strip()
        if len(line) >= 8:
            return sanitize_folder_title(line[:70])
    return f"Nuevo {CATEGORY_MAP[category_key][1]}"


def extract_metadata_with_gemini(
    api_key: str,
    model: str,
    caption: str,
    first_slide: tuple[bytes, str],
    last_slide: tuple[bytes, str],
    canonical_tags: list[str],
    canonical_authors: list[str],
) -> dict | None:
    prompt = f"""You are maintaining RSG-Spain Archiva2, an archive of Spanish bioinformatics carousels.
Inspect the attached Slide 1 (cover), Last Slide (credits/outro), and the Instagram caption below.

Return ONLY valid JSON with these exact keys:
{{
  "is_archiva_post": true or false,
  "category": "Bioinforma2" | "BioinfoPaths" | "BioinfoComms",
  "title": "Short clean Spanish folder title (no date prefix, no emojis, no quotes). For BioinfoComms use: First Author (Short Topic)",
  "authors": ["Canonical full name(s) of the ECC post creator(s) from the Last Slide credits and/or caption 'Post:' / 'Idea:' lines. Empty array [] if none found."],
  "tags": ["1 or 2 tags strictly chosen from the allowed list below"]
}}

Rules:
- Set "is_archiva_post": false if this is an event promo, volunteer call, holiday greeting, or repost of an older post.
- Identify category from the slide banner (BIOINFORMA2 / BIOINFOPATHS / BIOINFOCOMMS) and caption hashtags.
- For BioinfoComms, "authors" must be the ECC post creator (Post Credits), NOT the featured paper author (who goes in the title).
- Reuse exact canonical author spellings when matching existing authors: {json.dumps(canonical_authors, ensure_ascii=False)}
- Choose strictly 1 to 2 tags from this allowed taxonomy: {json.dumps(canonical_tags, ensure_ascii=False)}

Caption:
\"\"\"{caption}\"\"\"
"""

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    payload = {
        "contents": [
            {
                "parts": [
                    {"text": prompt},
                    {
                        "inline_data": {
                            "mime_type": first_slide[1],
                            "data": base64.b64encode(first_slide[0]).decode("ascii"),
                        }
                    },
                    {
                        "inline_data": {
                            "mime_type": last_slide[1],
                            "data": base64.b64encode(last_slide[0]).decode("ascii"),
                        }
                    },
                ]
            }
        ],
        "generationConfig": {
            "temperature": 0.1,
            "responseMimeType": "application/json",
        },
    }

    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=45) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        text_out = data["candidates"][0]["content"]["parts"][0]["text"]
        parsed = json.loads(text_out)
        return parsed if isinstance(parsed, dict) else None
    except Exception as exc:
        print(f"  [warn] Gemini extraction failed ({exc}); falling back to deterministic rules.")
        return None


def main():
    parser = argparse.ArgumentParser(description="Sync new published posts from Buffer into Archiva2.")
    parser.add_argument("--since", help="Override minimum publish date (YYYY-MM-DD, exclusive).")
    parser.add_argument("--dry-run", action="store_true", help="Inspect without writing files.")
    parser.add_argument("--limit", type=int, default=25, help="Max recent sent posts to inspect.")
    args = parser.parse_args()

    buffer_key = os.environ.get("BUFFER_API_KEY", "").strip()
    if not buffer_key:
        raise SystemExit("Error: BUFFER_API_KEY environment variable is required.")

    gemini_key = os.environ.get("GEMINI_API_KEY", "").strip()
    gemini_model = os.environ.get("GEMINI_MODEL", "gemini-2.5-flash").strip()
    channel_override = os.environ.get("BUFFER_CHANNEL_ID", "").strip()

    state = {"last_synced_date": "2026-12-09", "processed_post_ids": []}
    if os.path.exists(STATE_FILE):
        with open(STATE_FILE, "r", encoding="utf-8") as f:
            state = json.load(f)

    since_date = args.since or state.get("last_synced_date", "2026-12-09")
    processed_ids = set(state.get("processed_post_ids", []))

    with open(METADATA_FILE, "r", encoding="utf-8") as f:
        metadata = json.load(f)
    canonical_tags, canonical_authors = load_canonical_vocab(metadata)

    org_id, channel_id, channel_name = discover_org_and_channel(buffer_key, channel_override)
    print(f"Connected to Buffer org={org_id}, Instagram channel={channel_name} ({channel_id})")

    posts = fetch_sent_posts(buffer_key, org_id, channel_id, limit=args.limit)
    print(f"Fetched {len(posts)} recent sent posts from Buffer (filtering > {since_date}).")

    added = []
    newest_seen_date = since_date

    # Process oldest-first so state & order stay clean
    for post in reversed(posts):
        post_id = post.get("id", "")
        if not post_id or post_id in processed_ids:
            continue

        ts = post.get("sentAt") or post.get("dueAt") or ""
        if not ts:
            continue
        post_date = ts[:10]
        if post_date <= since_date:
            continue

        image_assets = [
            a for a in (post.get("assets") or [])
            if (a.get("type") or "").upper() == "IMAGE" and a.get("source")
        ]
        if len(image_assets) < MIN_CAROUSEL_IMAGES:
            print(f"  [skip] {post_date} ({post_id}): only {len(image_assets)} image(s) (not a carousel).")
            processed_ids.add(post_id)
            continue

        caption = post.get("text") or ""
        if "#archiva2" in caption.lower():
            print(f"  [skip] {post_date} ({post_id}): tagged with #Archiva2 (meta/promo post).")
            processed_ids.add(post_id)
            continue

        hinted_cat = detect_category_from_text(caption)
        if not hinted_cat and not gemini_key:
            print(f"  [skip] {post_date} ({post_id}): no series hashtag and no GEMINI_API_KEY.")
            continue

        # Download first and last slides first (for optional Gemini analysis)
        print(f"  [check] {post_date} ({post_id}): {len(image_assets)} slides...")
        slide_payloads = []
        for asset in image_assets:
            raw = download_bytes(asset["source"])
            ext, mime = detect_ext(raw)
            slide_payloads.append((raw, ext, mime))

        ai_result = None
        if gemini_key:
            ai_result = extract_metadata_with_gemini(
                gemini_key,
                gemini_model,
                caption,
                (slide_payloads[0][0], slide_payloads[0][2]),
                (slide_payloads[-1][0], slide_payloads[-1][2]),
                canonical_tags,
                canonical_authors,
            )

        if ai_result is not None:
            if not ai_result.get("is_archiva_post", False):
                print(f"  [skip] {post_date} ({post_id}): Gemini classified as non-Archiva2 post.")
                processed_ids.add(post_id)
                continue
            cat_raw = (ai_result.get("category") or "").lower()
            cat_key, cat_dir = CATEGORY_MAP.get(cat_raw, CATEGORY_MAP.get(hinted_cat or "bioinforma2"))
            title = sanitize_folder_title(ai_result.get("title") or extract_title_fallback(caption, cat_key))
            authors = [a.strip() for a in (ai_result.get("authors") or []) if isinstance(a, str) and a.strip()]
            raw_tags = [t for t in (ai_result.get("tags") or []) if t in canonical_tags]
            tags = raw_tags[:2] if raw_tags else generate_posts.infer_fallback_tags(cat_key, f"{title} {caption}")
        else:
            if not hinted_cat:
                print(f"  [skip] {post_date} ({post_id}): could not determine category.")
                continue
            cat_key, cat_dir = CATEGORY_MAP[hinted_cat]
            title = extract_title_fallback(caption, cat_key)
            authors = extract_author_from_caption(caption, canonical_authors)
            tags = generate_posts.infer_fallback_tags(cat_key, f"{title} {caption}")

        folder_name = f"{post_date} {title}"
        folder_path = os.path.join(ROOT_DIR, cat_dir, folder_name)
        slug_id = f"{cat_key}-{generate_posts.slugify(folder_name)}"

        if os.path.exists(folder_path) or slug_id in metadata:
            print(f"  [skip] Already exists: {cat_dir}/{folder_name}")
            processed_ids.add(post_id)
            continue

        print(f"  [ADD] {cat_dir}/{folder_name} | slides={len(slide_payloads)} | tags={tags} | authors={authors}")
        if not args.dry_run:
            os.makedirs(folder_path, exist_ok=True)
            for idx, (raw, ext, _) in enumerate(slide_payloads, 1):
                with open(os.path.join(folder_path, f"{idx}{ext}"), "wb") as img_f:
                    img_f.write(raw)

            metadata[slug_id] = {
                "tags": tags[:2],
                "authors": authors,
            }

        processed_ids.add(post_id)
        if post_date > newest_seen_date:
            newest_seen_date = post_date

        added.append(
            {
                "category": cat_dir,
                "folder": f"{cat_dir}/{folder_name}",
                "slug": slug_id,
                "slides": len(slide_payloads),
                "tags": tags[:2],
                "authors": authors,
                "date": post_date,
            }
        )

    if not added:
        print("No new Archiva2 posts to sync.")
        if os.path.exists(SUMMARY_FILE):
            os.remove(SUMMARY_FILE)
        return

    if args.dry_run:
        print(f"Dry run complete: {len(added)} post(s) would be added.")
        return

    # Save updated metadata.json (newest entries at top for readability)
    with open(METADATA_FILE, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2, ensure_ascii=False)
        f.write("\n")

    # Save sync state
    state["last_synced_date"] = newest_seen_date
    state["processed_post_ids"] = sorted(processed_ids)
    with open(STATE_FILE, "w", encoding="utf-8") as f:
        json.dump(state, f, indent=2, ensure_ascii=False)
        f.write("\n")

    # Regenerate posts.json
    subprocess.run([sys.executable, os.path.join(ROOT_DIR, "generate_posts.py")], check=True, cwd=ROOT_DIR)

    # Write PR summary markdown
    lines = [
        "## New posts synced automatically from Buffer",
        "",
        f"Synced **{len(added)}** new post(s) on `{datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}`.",
        "",
        "| Date | Category | Folder | Slides | Tags | Authors |",
        "|---|---|---|---|---|---|",
    ]
    for item in added:
        tags_str = ", ".join(f"`{t}`" for t in item["tags"])
        authors_str = ", ".join(item["authors"]) if item["authors"] else "_(none detected — review `metadata.json`)_"
        lines.append(
            f"| `{item['date']}` | {item['category']} | `{item['folder']}` | {item['slides']} | {tags_str} | {authors_str} |"
        )
    lines.extend(
        [
            "",
            "### Quick review checklist before merging",
            "- [ ] Verify folder title & category look right",
            "- [ ] Verify `tags` (1–2) and `authors` in `metadata.json`",
            "- [ ] Merge to `main` to deploy automatically to GitHub Pages",
        ]
    )
    with open(SUMMARY_FILE, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")

    print(f"Successfully synced {len(added)} new post(s) and updated posts.json.")


if __name__ == "__main__":
    main()
