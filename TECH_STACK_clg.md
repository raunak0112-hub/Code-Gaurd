# CodeGuard — Detailed Tech Stack

## 1. Detection Engine (core of the project)
| Component | Choice | Why |
|---|---|---|
| Language | Node.js (JavaScript) | One language across the project; same accuracy as Python for fingerprinting |
| Tokenizer | Custom regex tokenizer (v1), `web-tree-sitter` (v2) | Regex is quick to build; tree-sitter gives real ASTs and avoids Windows native build issues |
| Normalization | Custom | Replace identifiers/literals, strip comments and whitespace to defeat renaming and formatting changes |
| Hashing | 32-bit rolling hash via `Math.imul` | Avoids BigInt slowness while keeping collisions low |
| Fingerprinting | Winnowing (k-grams, window w) | Same family as MOSS; guarantees detection of matches above a minimum length |
| Similarity | Jaccard + containment | Simple, explainable, fast with `Set` |
| Optional second method | Greedy String Tiling or AST subtree hashing | Cross-checks Winnowing results |
| Parallelism | `worker_threads` / BullMQ workers | Pairwise comparison is CPU-heavy and must not block the event loop |

Suggested starting parameters: k = 5 tokens, w = 4. Tune using the evaluation set.

## 2. Backend
| Component | Choice | Why |
|---|---|---|
| Runtime / framework | Node.js, Express | Familiar, minimal |
| File upload | Multer, `adm-zip` or `unzipper` | Multiple files and ZIP batches |
| Job queue | BullMQ + Redis | Background processing, retries, progress tracking |
| Database | MongoDB + Mongoose | Flexible storage for submissions, fingerprints, results |
| Validation | Zod or Joi | Validate uploads and parameters |
| Config | dotenv | Environment variables |

## 3. Frontend
| Component | Choice | Why |
|---|---|---|
| Framework | React + Vite | Fast dev setup |
| Styling | Tailwind CSS | Quick, clean UI |
| Code viewer | `@monaco-editor/react` (diff editor) | Side-by-side view with highlighted matches |
| Charts | Recharts or D3 | Similarity heatmap, score distribution |
| Graph (optional) | `react-force-graph` | Clusters of suspicious submissions |
| HTTP | Axios / fetch, polling or Socket.IO for job progress | Live status |

## 4. Optional AI Layer
| Component | Choice | Why |
|---|---|---|
| LLM | Gemini API | Explain why top flagged pairs look similar; never used for the main scoring |
| Future semantic layer | CodeBERT / UniXcoder embeddings (Python microservice or transformers.js) | Catches semantic similarity fingerprinting cannot |

## 5. Testing and Evaluation
| Component | Choice |
|---|---|
| Unit tests | Jest or Vitest |
| Dataset | 10-15 own solutions + modified copies + unrelated solutions |
| Metrics | Precision, recall, F1 at multiple thresholds (custom Node script) |

## 6. DevOps
| Component | Choice |
|---|---|
| Containers | Docker, Docker Compose (Redis, MongoDB, server, client) |
| Version control | Git + GitHub |
| Deployment (optional) | Render / Railway for backend, Vercel for frontend |

## 7. Summary Line for Viva
"Node.js, Express, BullMQ with Redis and MongoDB on the backend; React with Monaco on the frontend; a custom tokenizer and Winnowing engine for detection."
