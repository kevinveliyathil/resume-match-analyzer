# Resume Match Analyzer

A privacy-first, 100% client-side open-source web app that compares a resume against a target job description to surface skill gaps, keyword alignment, quantified impact metrics, and ATS readability feedback.

No accounts, no backend servers, and no tracking — your resume text and PDFs never leave your browser.

## Features

- **Multi-Signal Match Scoring (0–100%)**
  - **Skills & Keywords (45%):** Recognizes technical, data, cloud, and product skills with abbreviation/alias normalization (e.g., `JS` → `JavaScript`, `K8s` → `Kubernetes`, `ReactJS` → `React`, `Postgres` → `PostgreSQL`) and distinguishes required vs. preferred skills.
  - **Content Relevance (25%):** Computes normalized term-frequency cosine similarity across meaningful domain terms.
  - **Impact & Metrics (15%):** Detects quantified achievements (`%`, `$`, `x`, user counts) and strong action verbs.
  - **ATS Structure (15%):** Checks contact details, links, bullet formatting, word count range, and standard section headings.
- **Live Edit Mode & Score Delta:** Toggle auto-recalculation as you edit your resume or job description and watch your live score delta (`+X%`) update in real time.
- **Keyword Context Highlighting:** Inspect the exact job description lines where each missing or matched skill appears, or click any skill chip to jump straight to its context.
- **PDF, TXT & Markdown Upload:** Drag and drop a `.pdf`, `.txt`, or `.md` resume or paste text directly.
- **One-Click Sample Presets:** Test immediately with Frontend Engineer, Data Scientist, or Product Manager examples.
- **Actionable Recommendations & Export:** Prioritized suggestions plus downloadable Markdown and JSON reports.
- **Zero-Build Static Architecture:** Works directly on GitHub Pages with no bundler or server required.

## Quick Start

### Option 1: Open Locally

Because the app uses native ES modules (`<script type="module">`), serve the folder with any static HTTP server:

```bash
# Using Node.js
npx --yes serve .

# Or using Python
python -m http.server 8080
```

Then open `http://localhost:8080` (or the port printed by `serve`) in your browser.

### Option 2: Run Tests

Requires Node.js 18+ (zero npm dependencies needed):

```bash
npm test
```

## Project Structure

```text
resume-match-analyzer/
├── index.html               # Semantic app shell and results dashboard
├── styles.css               # Light/dark responsive design system
├── src/
│   ├── analyzer.js          # Core matching, scoring, and recommendation engine
│   ├── app.js               # UI controller, SVG gauge, and export handlers
│   ├── fileParser.js        # Client-side TXT/MD/PDF text extraction
│   ├── sampleData.js        # Sample resume & job description presets
│   └── skillsCatalog.js     # Extensible skills, aliases, verbs, and stopwords
├── tests/
│   └── analyzer.test.mjs    # Automated unit tests using node:test
├── .github/workflows/ci.yml # GitHub Actions test workflow
├── LICENSE                  # MIT License
└── README.md
```

## Contributing

Contributions are welcome! Good first contributions include:

- Adding new industry skills or aliases in `src/skillsCatalog.js`
- Improving section/metric heuristics in `src/analyzer.js`
- Adding new role presets in `src/sampleData.js`
- Expanding test coverage in `tests/analyzer.test.mjs`

Please run `npm test` before opening a pull request.

## License

This project is licensed under the [MIT License](LICENSE).
