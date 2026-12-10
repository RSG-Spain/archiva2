# RSG-Spain Archiva2

This repository hosts the RSG-Spain Scientific Communication Team (ECC) archive of posts from **2022–2026**, featuring **Bioinforma2**, **BioinfoComms**, and **BioinfoPaths**. The website is designed to be **interactive, scalable, and self-updating**.

## ✨ Features

* **Three Categories + Unified View**: Browse **Todos**, **Bioinforma2**, **BioinfoComms**, and **BioinfoPaths** with live post counts and dynamic category theming.
* **Dual Browsing Modes**: Switch between the signature **3D Coverflow Carousel** and a responsive **Editorial Grid** (preference saved locally).
* **Smart Search, Tags & Authors**: Accent-insensitive search across titles, topics, authors, dates, and categories (`/` shortcut), collapsible **Temas** (1–2 curated tags per post with live counts) and **Autores** filters on the top bar, year filter pills, and chronological sorting.
* **Dual Post Reader**: Read carousels either slide-by-slide (with keyboard `←`/`→`, swipe support, and thumbnail filmstrip) or in vertical scroll mode.
* **Direct Share Links**: Open any post and copy its `#post=<slug>` permalink to share directly.

## 🚀 How It Works

The website uses a **GitHub Actions workflow** (`.github/workflows/update_content.yml`) to automatically update whenever you add new content. You **do not** need to edit HTML or JavaScript to add new posts—just upload the folder containing the post images into `Bioinforma2/`, `BioinfoComms/`, or `BioinfoPaths/`.

## 📂 Adding New Posts

1. **Prepare your content**: Create a folder named `YYYY-MM-DD Title` (for `BioinfoComms`, include the author: `YYYY-MM-DD Author (Topic)`). Inside, place your slides exported from Canva (`1.png`, `2.png`, … or Canva v2 named slides).
   ```text
   YYYY-MM-DD Title
   ├── 1.png
   ├── 2.png
   ├── 3.png
   └── ...
   ```
2. **Choose the category**:
   * Educational posts → `Bioinforma2/`
   * Research & paper highlights → `BioinfoComms/`
   * Career & learning paths → `BioinfoPaths/`
3. **Upload to GitHub**: Commit and push your changes to the `main` branch.

The automated workflow will scan all three directories, regenerate `posts.json`, commit any updates, and deploy the site to GitHub Pages.

## 💻 Local Development

Because the website loads `posts.json` dynamically, serve it with a local HTTP server:

```bash
python3 generate_posts.py
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

## 📁 Project Structure

* `Bioinforma2/`: Educational bioinformatics posts.
* `BioinfoComms/`: Scientific communication & paper highlight posts.
* `BioinfoPaths/`: Career, funding, and learning-path posts.
* `index.html`, `style.css`, `script.js`: Static frontend (Vanilla JS + Swiper.js v11).
* `metadata.json`: Curated topic tags (1–2 per post) and credited authors merged into `posts.json` (new posts without an entry automatically get fallback tags inferred from their title).
* `generate_posts.py`: Scans all category folders, merges `metadata.json`, and generates `posts.json`.
* `.github/workflows/update_content.yml`: CI/CD pipeline for GitHub Pages.

---
*Made with ❤️ by the Scientific Communication Team (RSG-Spain)*
