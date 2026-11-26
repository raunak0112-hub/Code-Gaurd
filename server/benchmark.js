import { readFileSync } from "node:fs";
import { performance } from "node:perf_hooks";

const API = "http://127.0.0.1:5001/api/analyze";

const samples = [1, 2, 3].map(i =>
    readFileSync(
        new URL(`./samples/student${i}.cpp`, import.meta.url),
        "utf8"
    )
);

async function request(url, options) {
    const res = await fetch(url, options);
    const data = await res.json();

    if (!res.ok) {
        throw new Error(data.message || `HTTP ${res.status}`);
    }

    return data;
}

const rows = [];

for (const n of [10, 20, 40, 60]) {
    console.log(`Testing ${n} submissions...`);

    const form = new FormData();

    for (let i = 0; i < n; i++) {
        form.append(
            "files",
            new Blob([samples[i % samples.length]]),
            `student_${i + 1}.cpp`
        );
    }

    form.append("k", "5");
    form.append("w", "4");
    form.append("threshold", "75");

    const start = performance.now();

    const { jobId } = await request(API, {
        method: "POST",
        body: form
    });

    const accepted = performance.now();

    while (true) {
        const job = await request(`${API}/${jobId}/status`);

        if (job.status === "done") break;

        if (job.status === "failed") {
            throw new Error(`Analysis failed: ${jobId}`);
        }

        if (performance.now() - start > 120000) {
            throw new Error("Benchmark timed out");
        }

        await new Promise(resolve => setTimeout(resolve, 250));
    }

    const result = await request(`${API}/${jobId}`);

    rows.push({
        Files: n,
        Comparisons: result.summary.totalComparisons,
        "Engine (ms)": result.summary.executionTimeMs,
        "API acceptance (ms)": Math.round(accepted - start),
        "Total time (ms)": Math.round(performance.now() - start),
        Flagged: result.summary.flaggedPairs
    });
}

console.log("\nCODEGUARD PERFORMANCE BENCHMARK\n");
console.table(rows);
