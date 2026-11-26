//This service connects all our engine modules and compares every unique pair of uploaded files.
import {
    prepareSubmission,
    comparePrepared
} from "../engine/compare.js";

import {
    calculateCoverage
} from "../engine/coverage.js";

export function batchCompare(
    files,
    { k = 5, w = 4, threshold = 75 } = {}
) {
    const startTime = performance.now();

    // Generate fingerprints once per submission
    const prepared = files.map(file => ({
        ...file,
        fingerprints: prepareSubmission(file.source, k, w)
    }));

    const pairs = [];

    for (let i = 0; i < prepared.length; i++) {
        for (let j = i + 1; j < prepared.length; j++) {

            const fileA = prepared[i];
            const fileB = prepared[j];

            const similarity = comparePrepared(
                fileA.fingerprints,
                fileB.fingerprints
            );

            const coverage = calculateCoverage(
                fileA.source,
                fileB.source,
                k,
                w
            );

            const longestMatch =
                coverage.regions[0]?.tokenCount || 0;

            const scores = [
                similarity.final.jaccard,
                similarity.final.containment,
                coverage.maxCoverage
            ].filter(Number.isFinite);

            const reviewScore = scores.length
                ? Math.max(...scores)
                : null;

            const flagged =
                reviewScore !== null &&
                reviewScore >= threshold &&
                longestMatch >= 25;

            pairs.push({
                id: `${fileA.id}-${fileB.id}`,

                fileAId: fileA.id,
                fileBId: fileB.id,

                fileA: fileA.name,
                fileB: fileB.name,

                similarity,

                coverage: {
                    fileA: coverage.fileA,
                    fileB: coverage.fileB,
                    maxCoverage: coverage.maxCoverage
                },

                regions: coverage.regions,
                longestMatch,
                reviewScore,
                flagged
            });
        }
    }

    // Rank the pairs by review score
    pairs.sort(
        (a, b) =>
            (b.reviewScore ?? -1) -
            (a.reviewScore ?? -1)
    );

    return {
        summary: {
            totalFiles: files.length,
            totalComparisons: pairs.length,
            flaggedPairs: pairs.filter(p => p.flagged).length,

            executionTimeMs: Math.round(
                performance.now() - startTime
            )
        },

        settings: {
            k,
            w,
            threshold
        },

        files,
        pairs
    };
}
