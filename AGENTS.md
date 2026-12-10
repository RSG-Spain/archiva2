# AGENTS.md — Guide for AI Agents Maintaining Archiva2

This repository powers **RSG-Spain Archiva2**, the interactive static archive of scientific communication posts produced by the RSG-Spain **Equipo de Comunicación Científica (ECC)**.

Use this guide whenever asked to sync new posts, organize Canva assets, update tags/authors, or modify the website.

---

## 1. Repository Structure & Conventions

* **Content directories (3 categories)**:
  * `Bioinforma2/` — Educational bioinformatics carousels (`YYYY-MM-DD Title/`)
  * `BioinfoPaths/` — Career, funding, and learning-path carousels (`YYYY-MM-DD Title/`)
  * `BioinfoComms/` — Research & paper highlights (`YYYY-MM-DD First Author (Short Topic)/`)
* **Slide files**: Inside each post folder, store slides named sequentially as `1.png`, `2.png`, …, `N.png` (or `.jpg`/`.webp` matching actual image magic bytes). `1.*` is always the cover.
* **Curated metadata (`metadata.json`)**: Maps each post's deterministic slug `id` (e.g. `bioinforma2-2026-05-20-de-bash-a-nextflow`) to:
  * `tags`: array of **1–2** topic strings
  * `authors`: array of canonical ECC post author full names
  * `date` *(optional)*: `YYYY-MM-DD` override for legacy folders without a date prefix
* **Generator (`generate_posts.py`)**: Scans `Bioinforma2/`, `BioinfoComms/`, and `BioinfoPaths/`, merges `metadata.json` (falling back to keyword-inferred tags for any unmapped post), extracts `paperAuthor` for `BioinfoComms` from the folder title, and writes `posts.json`.
* **Frontend (`index.html`, `style.css`, `script.js`)**: Pure static Vanilla JS + Swiper.js v11 (no build step). Deployed automatically to GitHub Pages on push to `main` via `.github/workflows/update_content.yml`.
* **Automated Buffer Sync (`scripts/sync_from_buffer.py` + `.github/workflows/sync_buffer.yml`)**: Runs weekly (Thursdays 08:00 UTC) and on demand via `workflow_dispatch`, polling Buffer's GraphQL API (`https://api.buffer.com`) for newly published Instagram carousels, downloading slides, extracting title/authors/tags (via Gemini multimodal API when `GEMINI_API_KEY` is set, or deterministic caption/keyword rules otherwise), updating `metadata.json` + `.buffer_sync_state.json`, regenerating `posts.json`, and opening a Pull Request for quick review.

---

## 2. End-to-End Workflow for Adding New Posts

### Step 1: Audit the Team Canva Workspace
The user will typically open an authenticated Canva session in the browser.

* **Root folder**: `Projects > Equipo de Comunicación Científica (ECC)` (`https://www.canva.com/folder/FAFHeHwr9hA`)
  * Active `Bioinforma2`: `ECC > Bioinforma2` (`FAFyxKmXlBI`)
  * Active `BioinfoPaths`: `ECC > BioinfoPaths` (`FAHG2GSwZH4`)
  * Active `BioinfoComms`: `ECC > Archivo > BioinfoComms` (`FAF4gMy_iBg`) *(check `ECC` root too if moved)*
  * Story templates / IG Story promos: `ECC > Stories` (`FAHdO6a3zzA`)
  * Calendar-year archives: `ECC > Archivo > YYYY/` (e.g. `2025/`, `2022-2024/`)
* **Organization rules**:
  * Keep current calendar year's posts in their active folders; move previous calendar years into `ECC > Archivo > YYYY/<Category>/`.
  * Move `*_Story` / vertical promo designs to `ECC > Stories/`.
  * Standardize every published post title in Canva to `YYYY-MM-DD Title` (or `YYYY-MM-DD First Author (Topic)` for `BioinfoComms`) **before** downloading.
  * Never delete designs or move unpublished half-drafts into the repo.
* **Watch out for Canva edge cases**:
  * **Misleading titles**: Team members sometimes duplicate old designs (`Copy of ...`) or use tentative dates (`25_nov_26_...`). Always inspect Slide 1 and total page count for any ambiguous title before renaming or exporting.
  * **Stray trailing pages**: Check the last slide of exported posts (e.g., leftover template elements or floating author photos) and remove stray blank/artifact pages before committing.
  * **Canva v2 named slides**: Designs built from the v2 template export as `Título 1.png`, `Título 2 (alt.).png`, `Contenido.png`, `Contenido (2).png`, `Outro.png`. **Extract using `zipfile.ZipFile.infolist()` order** (which preserves exact Canva page order) and normalize filenames to `1.png` … `N.png`.
  * **Default MP4 export**: Imported PowerPoints or animated designs may default to `MP4 Video` in Canva's Download dialog — explicitly switch file type to **PNG (all pages, 1x)**.

### Step 2: Cross-Check Buffer for Dates, Missing Posts & Captions
Always inspect **Buffer** (`https://publish.buffer.com`) across **Instagram (`rsg_spain`)**, **LinkedIn (`RSG-Spain`)**, and **Twitter/X (`RSGSpain`)** — checking **Sent** (from the date of the last post in the repo up to today) as well as **Queue / Drafts** if looking for scheduled upcoming posts.

1. **Resolve exact publication dates** for any undated or misdated Canva designs.
2. **Identify Buffer-only posts** — posts created in personal Canva/PowerPoint accounts and published directly through Buffer that do **not** exist in the shared ECC Canva folders.
3. **Download Buffer-only posts**:
   * Prefer **Instagram (`rsg_spain`) → Sent**, because Instagram stores individual full-resolution slides for every carousel (whereas LinkedIn often uses a PDF `Document preview`).
   * Extract the ordered full-resolution image URLs from Buffer's Lightbox / DOM (typically unsigned S3 URLs on `buffer-media-uploads.s3.amazonaws.com` or `buffer-updates-media-backfill-bucket.s3.amazonaws.com`).
   * Download all slides in exact order `1`…`N`, detect actual file format via magic bytes (`\x89PNG` → `.png`, `\xff\xd8` → `.jpg`, `RIFF…WEBP` → `.webp`), and save into the corresponding `<Category>/YYYY-MM-DD Title/` folder.
   * Skip pure reposts that only corrected a partial social-media upload when the repo already contains the complete slide set.

### Step 3: Exhaustive Author & Topic Extraction (`metadata.json`)

#### A. Authors (be exhaustive!)
Check sources in this exact priority order so no credited author is missed:
1. **Last slide (Outro / `Créditos` / `Post Credits`)**: Primary source for all modern `Bioinforma2`, `BioinfoPaths`, and `BioinfoComms` posts.
   * Watch for **multiple co-authors** (two portraits/names on the same outro).
   * Watch for unfilled placeholder text (e.g., `[Tu nombre y cara aquí]`) paired with a recognizable author portrait.
2. **Penultimate (`-2`) or internal credits slides**: Older/custom templates sometimes place `Créditos` right before a generic CTA slide.
3. **Buffer captions (LinkedIn AND Instagram)**: Check the full text of both channels for `"Post:"`, `"Idea:"`, `"Créditos del post:"`, or author mentions — captions frequently supply full names when slides omit them or when Canva titles only have a first name.
4. **Canva Design Details / Owner / Collaborators / Title**: Fallback for older posts where neither slides nor Buffer captions credit the author.
5. **Normalization & `BioinfoComms` distinction**:
   * Always reuse the **canonical full name** already present in `metadata.json` (e.g. `Raquel Villar Roca`, `Mónica Cabrera-Pasadas`, `Jorge Cervera García`, `Fabián Robledo`, `Laia Diez-Ahijado`) to avoid duplicate author entries.
   * For `BioinfoComms`, put the **ECC post creator(s)** in `metadata.json` → `authors`. The featured paper's lead researcher is parsed automatically into `paperAuthor` from the folder name (`YYYY-MM-DD Author (Topic)`).

#### B. Topic Tags (**strictly 1–2 tags per post**)
* Analyze the **actual content** of each post — inspect the cover slide, internal slides, **and** Buffer caption text (do not rely solely on the folder title!). For example, a post titled *Reproducibilidad, modularidad, automatización* explicitly covers **Nextflow** on slide 8 and must be tagged with `Nextflow`.
* **Fast multimodal tip**: Use Python `Pillow` (`PIL`) to assemble contact sheets (e.g., 3×3 or 4×5 grids of slides) in a temporary scratch directory so you can visually inspect covers, outros, and internal text across many posts in just a few image reads.
* **Canonical tag taxonomy** (prefer reusing existing tags; avoid creating singleton tags unless at least 2 posts share the topic):
  * Tools & workflows: `R`, `Python`, `Linux & Bash`, `Nextflow`, `Docker`, `Git & GitHub`, `VS Code`, `HPC & Servidores`
  * Domains & omics: `Genómica`, `Transcriptómica`, `Single-Cell`, `Espacial`, `Epigenómica`, `Metabolómica`, `Proteínas`, `Inmunología`, `Microbioma`, `Secuenciación`
  * Methods & cross-cutting: `IA & ML`, `Estadística`, `Visualización`, `Reproducibilidad`, `Fundamentos`, `Productividad`, `Carrera & Recursos`, `Comunidad`

### Step 4: Regenerate Data & Verify Locally
1. Add the new post entries to `metadata.json` (matching the slug `id` generated by `generate_posts.py`).
2. Run:
   ```bash
   python3 generate_posts.py
   ```
3. Verify integrity:
   * Every post has `1 <= len(tags) <= 2` and non-empty valid images (`1.*`…`N.*`).
   * All author names match canonical spellings in `metadata.json`.
4. Start a local server and verify in the browser (desktop `1280×800` and mobile `390×844`):
   ```bash
   python3 -m http.server 8765
   ```
   Confirm 0 console errors, 0 failed image requests (404s), accurate counts in `Todos` / `Bioinforma2` / `BioinfoPaths` / `BioinfoComms`, working collapsible `Temas` & `Autores` filters, and clean modal reading.

### Step 5: Commit & Push
* Commit the new post directories, updated `metadata.json`, and updated `posts.json` to `main`.
* Pushing to `main` triggers `.github/workflows/update_content.yml`, which validates/updates `posts.json` and deploys to GitHub Pages.

---

## 3. Frontend Maintenance Guidelines

* **Cache busting**: Whenever modifying `style.css` or `script.js`, bump the `?v=...` query parameter in `index.html`.
* **Path encoding**: Always encode image paths per segment with `encodeURIComponent` (Spanish folder names contain accents, spaces, colons, and parentheses).
* **Category tab order**: Keep `Todos → Bioinforma2 → BioinfoPaths → BioinfoComms` synchronized between `index.html` (`#category-tabs`) and `script.js` (`CATEGORY_ORDER`).
* **Zero vertical shift**: Keep `#main-title` single-line (`white-space: nowrap` + fluid `clamp`), desktop `.controls-bar` single-row across all 4 tabs, and `.main-stage` top-aligned (`justify-content: flex-start`) so switching categories causes `0px` vertical movement.
* **Mobile & accessibility**: Keep search input at `16px` on mobile (prevents iOS Safari auto-zoom), keep the mobile modal full-screen (`100dvh` + `safe-area-inset`) with bottom thumb controls (`#mobile-prev-btn` / `#mobile-next-btn`) so nothing floats over slide artwork, and respect `prefers-reduced-motion`.
