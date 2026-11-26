
import { normalize } from "./normalize.js";
import { findMatchingRegions } from "./matchRegions.js";

// Count unique tokens using Merge Intervals
export function countUniqueTokens(intervals) {
    if (intervals.length === 0) return 0;

    const sorted = [...intervals].sort(
        (a, b) => a[0] - b[0]
    );

    let [start, end] = sorted[0];
    let total = 0;

    for (let i = 1; i < sorted.length; i++) {
        const [nextStart, nextEnd] = sorted[i];

        if (nextStart <= end + 1) {
            // Merge overlapping or adjacent intervals
            end = Math.max(end, nextEnd);
        } else {
            total += end - start + 1;

            start = nextStart;
            end = nextEnd;
        }
    }

    total += end - start + 1;

    return total;
}

// Calculate matched token coverage
export function calculateCoverage(
    sourceA,
    sourceB,
    k = 5,
    w = 4,
    mode = "relaxed"
) {
    const totalA = normalize(sourceA, mode).length;
    const totalB = normalize(sourceB, mode).length;

    const regions = findMatchingRegions(
        sourceA, sourceB, k, w, mode
    );

    const intervalsA = regions.map(region => [
        region.fileA.startToken,
        region.fileA.endToken
    ]);

    const intervalsB = regions.map(region => [
        region.fileB.startToken,
        region.fileB.endToken
    ]);

    const matchedA = countUniqueTokens(intervalsA);
    const matchedB = countUniqueTokens(intervalsB);

    const comparable = totalA >= k && totalB >= k;

    const coverageA = comparable
        ? (matchedA / totalA) * 100
        : null;

    const coverageB = comparable
        ? (matchedB / totalB) * 100
        : null;

    return {
        fileA: {
            totalTokens: totalA,
            matchedTokens: matchedA,
            coverage: coverageA
        },

        fileB: {
            totalTokens: totalB,
            matchedTokens: matchedB,
            coverage: coverageB
        },

        maxCoverage: comparable
            ? Math.max(coverageA, coverageB)
            : null,

        mode,
        regions
    };
}
