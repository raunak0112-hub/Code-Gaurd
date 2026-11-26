# CodeGuard — TODO

## Phase 0: Planning (Day 1)
- [ ] Finalize project name and one-paragraph problem statement
- [ ] Create GitHub repo, set up folder structure
- [ ] Set up Docker Compose for Redis + MongoDB

## Phase 1: Detection Engine (Days 2-5)  <- most important
- [ ] Regex tokenizer for C++ / Java / Python (strip comments, split tokens)
- [ ] Normalizer (identifiers -> ID, numbers -> NUM, strings -> STR)
- [ ] k-gram generator + 32-bit rolling hash
- [ ] Winnowing fingerprint selection (keep token positions)
- [ ] Similarity: Jaccard + containment
- [ ] Matched region extraction (map fingerprints back to line numbers)
- [ ] Unit tests: identical file = 100%, renamed variables = high, unrelated = low
- [ ] Boilerplate / template ignore list

## Phase 2: Backend (Days 6-9)
- [ ] Express server + MongoDB models (Submission, Job, Result)
- [ ] File upload endpoint (multiple files + ZIP) with Multer
- [ ] BullMQ queue and worker for pairwise comparison
- [ ] Job status endpoint (queued / running / done)
- [ ] Results endpoint (pairs, scores, matched regions)
- [ ] Optional: worker_threads for parallel comparison
- [ ] Input validation, file size and type limits, error handling

## Phase 3: Frontend (Days 10-14)
- [ ] Upload page with progress
- [ ] Results page: ranked suspicious pairs table
- [ ] Similarity heatmap (Recharts / D3)
- [ ] Side-by-side Monaco view with highlighted matches
- [ ] Threshold / k / window controls
- [ ] Cluster graph of suspicious groups (optional)

## Phase 4: Evaluation (Days 15-16)
- [ ] Build test dataset (originals, modified copies, unrelated files)
- [ ] Write evaluation script (precision, recall, F1)
- [ ] Tune k and window size; record results table
- [ ] Take screenshots for report and presentation

## Phase 5: Extras (if time permits)
- [ ] Gemini explanation for top flagged pairs
- [ ] PDF / CSV report export
- [ ] tree-sitter upgrade for AST-aware tokens
- [ ] Authentication

## Phase 6: Documentation and Presentation (Days 17-18)
- [ ] Finalize README with architecture diagram
- [ ] Write project report (problem, literature, design, results, limitations)
- [ ] Prepare PPT: problem, flow, stack, demo, results, future work
- [ ] Prepare viva answers: why Winnowing, why Node, how normalization works, how accuracy was tested
- [ ] Dry-run the live demo with sample data
