# CodeGuard — Source Code Plagiarism Detector

A web-based tool that detects plagiarism in programming submissions (assignments, coding contests) using token normalization and the **Winnowing** fingerprinting algorithm (the approach behind MOSS). Built entirely in **Node.js**.

## Problem Statement
Manually checking programming submissions for plagiarism is slow and unreliable. Copiers easily fool naive text comparison by renaming variables, changing whitespace, editing comments or reordering functions. CodeGuard compares submissions at the token and structure level, so these cosmetic changes do not hide copying, and presents the results visually for quick review.

## Objectives
- Detect similarity between code submissions even after renaming, reformatting or reordering.
- Compare all submissions in a batch pairwise and rank suspicious pairs.
- Show matched regions side by side so a reviewer can verify the result.
- Process large batches in the background without blocking the UI.
- Measure accuracy (precision / recall) on a controlled test set.

## How It Works
```
Upload files -> Normalize -> Tokenize -> k-grams -> Hash -> Winnowing fingerprints
            -> Pairwise comparison -> Similarity score -> Report / UI
```
1. **Normalize:** remove comments and whitespace, replace identifiers with `ID`, literals with `NUM` / `STR`.
2. **Tokenize:** convert code into a token stream (regex tokenizer first, tree-sitter later).
3. **k-gram hashing:** slide a window of k tokens and hash each k-gram (rolling hash, 32-bit using `Math.imul`).
4. **Winnowing:** from each window of w hashes, select the minimum hash. The selected set is the file's fingerprint.
5. **Compare:** similarity = |A ∩ B| / |A ∪ B| (Jaccard) and containment |A ∩ B| / min(|A|, |B|).
6. **Report:** pairs above a threshold are flagged; matched token ranges are mapped back to source lines for highlighting.

## Architecture
```
React (Vite) + Monaco  -->  Express API  -->  BullMQ queue (Redis)  -->  Worker(s)
                                |                                          |
                                +----------------- MongoDB <---------------+
                                                   (submissions, fingerprints, results)
```

## Tech Stack
| Layer | Technology |
|---|---|
| Frontend | React, Vite, Tailwind CSS, Monaco Editor, Recharts / D3 |
| Backend | Node.js, Express, Multer |
| Queue | BullMQ + Redis |
| Database | MongoDB (Mongoose) |
| Detection engine | Custom JS: tokenizer, Winnowing, Jaccard, optional tree-sitter |
| Optional | Gemini API to explain top flagged pairs |
| Testing | Jest / Vitest, custom evaluation script |
| DevOps | Docker, Docker Compose |

See `TECH_STACK.md` for details and reasons for each choice.

## Features
- Upload multiple files or a ZIP of submissions
- Support for C++, Java, Python (and JS)
- Similarity heatmap (matrix of all pairs)
- Ranked list of suspicious pairs
- Side-by-side code view with matched regions highlighted
- Adjustable threshold, k and window size
- Ignore template / boilerplate code
- Optional AI explanation of flagged pairs
- Exportable report

## Project Structure
```
codeguard/
├── client/                 # React frontend
│   └── src/ (components, pages, api)
├── server/
│   ├── src/
│   │   ├── routes/         # upload, results, jobs
│   │   ├── models/         # Submission, Job, Result
│   │   ├── queue/          # BullMQ producers / workers
│   │   └── engine/         # core detection logic
│   │       ├── normalize.js
│   │       ├── tokenize.js
│   │       ├── winnow.js
│   │       ├── compare.js
│   │       └── matchRegions.js
│   └── tests/
├── eval/                   # test dataset + accuracy script
├── docker-compose.yml
├── README.md
├── TODO.md
└── TECH_STACK.md
```

## Setup
```bash
git clone <repo-url> && cd codeguard
docker compose up -d redis mongo      # start Redis and MongoDB
cd server && npm install && npm run dev
cd ../client && npm install && npm run dev
```
Create `server/.env`:
```
PORT=5000
MONGO_URI=mongodb://localhost:27017/codeguard
REDIS_URL=redis://localhost:6379
GEMINI_API_KEY=            # optional
```

## Evaluation Method
- Take 10-15 original solutions.
- Create modified copies: rename variables, reorder functions, change loop types, add dead code, change formatting.
- Include unrelated solutions to the same problem as negatives.
- Run CodeGuard and record similarity for each pair; compute precision, recall and F1 at several thresholds.

## Limitations
- Cannot detect purely semantic plagiarism (same logic, completely different structure).
- Very short programs produce false positives because standard solutions look alike.
- Accuracy depends on k and window size.

## Future Work
- Local embedding model (e.g. CodeBERT / UniXcoder) as a semantic similarity layer.
- AST subtree hashing for stronger structural matching.
- Cross-language detection.
- Integration with contest platforms or LMS.

## License
MIT (or as required by your institute)
