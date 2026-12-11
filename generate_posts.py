import json
import os
import re
import unicodedata

try:
    from PIL import Image
except ImportError:
    Image = None


CATEGORIES = [
    ("bioinforma2", "Bioinforma2"),
    ("bioinfocomms", "BioinfoComms"),
    ("bioinfopaths", "BioinfoPaths"),
]

IMAGE_EXTENSIONS = (".png", ".jpg", ".jpeg", ".webp")
METADATA_FILE = "metadata.json"
THUMB_DIR = "thumbnails"
THUMB_MAX_WIDTH = 520
THUMB_QUALITY = 82

# Fallback keyword-to-tag rules for future posts not yet listed in metadata.json
FALLBACK_TAG_RULES = [
    ("Nextflow", r"\bnextflow\b|\bsnakemake\b|\bpipeline"),
    ("Docker", r"\bdocker\b|\bsingularity\b|\bapptainer\b|\bcontenedor"),
    ("VS Code", r"\bvs\s*code\b|\bvisual studio\b"),
    ("Git & GitHub", r"\bgit\b|\bgithub\b"),
    ("Linux & Bash", r"\blinux\b|\bbash\b|\bssh\b|\bawk\b|\bgrep\b|\bsed\b"),
    ("HPC & Servidores", r"\bhpc\b|\bcluster|\bslurm\b|\bservidor"),
    ("R", r"\brenv\b|\bshiny\b|\bggplot|\ben r\b|\br y python\b"),
    ("Python", r"\bpython\b|\bcolab|\brosalind\b"),
    ("IA & ML", r"\bia\b|\bai\b|\bmachine learning\b|\bdeep learning\b|\bllm|\balphafold\b|\bchatgpt\b"),
    ("Single-Cell", r"\bsingle[\s-]*cell\b|\bscrna|\bcitometr"),
    ("Espacial", r"\bespacial\b|\bspatial\b"),
    ("Transcriptómica", r"\btranscriptom|\brna[\s-]*seq\b"),
    ("Epigenómica", r"\bmetilaci|\bepigen"),
    ("Metabolómica", r"\bmetabolom"),
    ("Proteínas", r"\bprote[ií]n|\banticuerpo|\bantibi[oó]tico|\bamp"),
    ("Inmunología", r"\brepertorio|\binmuno|\banticuerpo"),
    ("Microbioma", r"\bmetagenom|\bmicrobio|\bmicrobiota|\bkefir|\banaerobia"),
    ("Secuenciación", r"\bngs\b|\bsecuenciaci|\blong[\s-]*read"),
    ("Genómica", r"\bgenom|\bgwas\b|\bfasta\b|\bvariante|\bgen\b|\bgenes\b|\bscaffold|\bfilogen"),
    ("Estadística", r"\bpca\b|\bnormalizaci|\bdimensional|\bestad[ií]st|\bgwas\b"),
    ("Visualización", r"\bvisualiz|\bcolor|\bpaleta|\bfigura|\binkscape\b|\bshiny\b"),
    ("Reproducibilidad", r"\breproducib|\bquarto\b|\bbenchmark\b|\bmodular"),
    ("Carrera & Recursos", r"\bbeca|\bdoctorado|\blaboratorio|\baprender|\brecurso"),
]


def slugify(text: str) -> str:
    """Create a clean, URL-safe slug from text."""
    normalized = unicodedata.normalize("NFD", text)
    ascii_text = normalized.encode("ascii", "ignore").decode("ascii")
    slug = re.sub(r"[^a-zA-Z0-9]+", "-", ascii_text.lower()).strip("-")
    return slug or "post"


def normalize_ascii(text: str) -> str:
    normalized = unicodedata.normalize("NFD", text.lower())
    return "".join(ch for ch in normalized if unicodedata.category(ch) != "Mn")


def load_metadata() -> dict:
    if not os.path.exists(METADATA_FILE):
        return {}
    with open(METADATA_FILE, "r", encoding="utf-8") as f:
        return json.load(f)


def infer_fallback_tags(category_key: str, title: str):
    """Auto-assign up to 2 tags for new posts not yet curated in metadata.json."""
    norm = normalize_ascii(title)
    tags = []
    for tag, pattern in FALLBACK_TAG_RULES:
        if re.search(pattern, norm):
            tags.append(tag)
        if len(tags) >= 2:
            break
    if not tags:
        if category_key == "bioinfopaths":
            tags = ["Carrera & Recursos"]
        elif category_key == "bioinfocomms":
            tags = ["Genómica"]
        else:
            tags = ["Fundamentos"]
    return tags[:2]


def image_sort_key(filename: str):
    """Sort slide filenames robustly across numbered files and Canva v2 named slides."""
    stem = os.path.splitext(filename)[0].strip()
    lower = stem.lower()

    if stem.isdigit():
        return (0, int(stem), lower)

    norm = normalize_ascii(lower)
    nums = [int(n) for n in re.findall(r"\d+", norm)]

    if norm.startswith("titulo") or norm.startswith("portada") or norm.startswith("cover"):
        return (1, nums[0] if nums else 0, nums[1] if len(nums) > 1 else 0, lower)
    if norm.startswith("contenido") or norm.startswith("slide"):
        return (2, nums[0] if nums else 1, nums[1] if len(nums) > 1 else 0, lower)
    if norm.startswith("outro") or norm.startswith("cierre") or norm.startswith("creditos"):
        return (4, nums[0] if nums else 0, lower)

    if nums:
        return (3, nums[0], lower)
    return (3, 10**9, lower)


def extract_paper_author(category_key: str, title: str) -> str:
    """Extract featured research paper author for BioinfoComms posts."""
    if category_key != "bioinfocomms":
        return ""
    m = re.match(r"^BioinfoComms\s+\d+\s+([^(]+?)(?:\s*\(.*\))?$", title, re.IGNORECASE)
    if m:
        return m.group(1).strip()
    m = re.match(r"^([^(]+?)\s*\(.+\)$", title)
    if m:
        return m.group(1).strip()
    return ""


def post_sort_key(post: dict):
    """Sort newest dated posts first; undated legacy posts sorted by number descending."""
    if post["date"]:
        return (1, post["date"], 0, post["title"].lower())
    m = re.search(r"\d+", post["title"])
    num = int(m.group()) if m else 0
    return (0, "", num, post["title"].lower())


def generate_cover_thumbnail(post_id: str, cover_path: str) -> str:
    """Create or reuse a lightweight WebP cover thumbnail for fast card loading."""
    if Image is None:
        return ""

    os.makedirs(THUMB_DIR, exist_ok=True)
    thumb_rel = f"{THUMB_DIR}/{post_id}.webp"

    if os.path.exists(thumb_rel):
        if os.path.getmtime(thumb_rel) >= os.path.getmtime(cover_path):
            return thumb_rel

    try:
        with Image.open(cover_path) as im:
            im = im.convert("RGB")
            if im.width > THUMB_MAX_WIDTH:
                ratio = THUMB_MAX_WIDTH / float(im.width)
                new_h = max(1, int(round(im.height * ratio)))
                im = im.resize((THUMB_MAX_WIDTH, new_h), Image.Resampling.LANCZOS)
            im.save(thumb_rel, format="WEBP", quality=THUMB_QUALITY, method=6)
        return thumb_rel
    except Exception as exc:
        print(f"Warning: could not create thumbnail for {cover_path}: {exc}")
        return ""


def get_posts_from_dir(category_key: str, base_dir: str, metadata: dict):
    """Scan a category directory and build structured post entries."""
    posts = []
    if not os.path.exists(base_dir):
        print(f"Warning: Directory {base_dir} does not exist.")
        return posts

    dirs = [
        d
        for d in os.listdir(base_dir)
        if os.path.isdir(os.path.join(base_dir, d)) and not d.startswith(".")
    ]

    for d in dirs:
        full_path = os.path.join(base_dir, d)
        files = [
            f
            for f in os.listdir(full_path)
            if f.lower().endswith(IMAGE_EXTENSIONS) and not f.startswith(".")
        ]
        if not files:
            continue

        files.sort(key=image_sort_key)

        match = re.match(r"^(\d{4}-\d{2}-\d{2})\s*(?:-\s*)?(.*)$", d)
        if match:
            date = match.group(1)
            title = match.group(2).strip()
            year = int(date[:4])
        else:
            date = ""
            title = d.strip()
            year = None

        post_id = f"{category_key}-{slugify(d)}"
        meta = metadata.get(post_id, {})

        # Allow metadata.json to supply a date for legacy folders lacking YYYY-MM-DD
        if not date and meta.get("date"):
            date = meta["date"]
            year = int(date[:4])

        tags = meta.get("tags") or infer_fallback_tags(category_key, title)
        tags = tags[:2]
        authors = meta.get("authors", [])
        paper_author = extract_paper_author(category_key, title)

        cover_file = files[0]
        thumb_path = generate_cover_thumbnail(post_id, os.path.join(full_path, cover_file))

        posts.append(
            {
                "id": post_id,
                "category": category_key,
                "folder": f"{base_dir}/{d}",
                "title": title,
                "authors": authors,
                "paperAuthor": paper_author,
                "tags": tags,
                "date": date,
                "year": year,
                "slideCount": len(files),
                "images": files,
                "cover": cover_file,
                "thumb": thumb_path,
            }
        )

    posts.sort(key=post_sort_key, reverse=True)
    return posts


if __name__ == "__main__":
    metadata = load_metadata()
    all_data = {
        key: get_posts_from_dir(key, directory, metadata)
        for key, directory in CATEGORIES
    }

    with open("posts.json", "w", encoding="utf-8") as f:
        json.dump(all_data, f, indent=2, ensure_ascii=False)

    all_posts = [p for plist in all_data.values() for p in plist]
    unique_tags = sorted({t for p in all_posts for t in p["tags"]})
    unique_authors = sorted({a for p in all_posts for a in p["authors"]})
    summary = ", ".join(f"{len(all_data[k])} {d}" for k, d in CATEGORIES)
    print(
        f"Generated posts.json with {len(all_posts)} posts ({summary}), "
        f"{len(unique_tags)} tags, {len(unique_authors)} credited authors."
    )
