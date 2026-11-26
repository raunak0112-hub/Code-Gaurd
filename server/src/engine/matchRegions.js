
import { normalize } from "./normalize.js";
import { generateHashes } from "./hash.js";
import { winnow } from "./winnow.js";

export function findMatchingRegions(
    sourceA,
    sourceB,
    k = 5,
    w = 4,
    mode = "relaxed",
    minMatch = k + w - 1
) {
    const tokensA = normalize(sourceA, mode);
    const tokensB = normalize(sourceB, mode);

    const fingerprintsA = winnow(
        generateHashes(tokensA, k), w
    );

    const fingerprintsB = winnow(
        generateHashes(tokensB, k), w
    );

    // Map each hash to its positions in File B
    const hashMap = new Map();

    for (const fp of fingerprintsB) {
        if (!hashMap.has(fp.hash)) {
            hashMap.set(fp.hash, []);
        }

        hashMap.get(fp.hash).push(fp.position);
    }

    const regions = [];

    // Track already processed matching alignments
    const covered = new Map();

    for (const fp of fingerprintsA) {

        const positionsB = hashMap.get(fp.hash) || [];

        for (const positionB of positionsB) {

            const positionA = fp.position;

            // Verify actual tokens to avoid hash collisions
            let valid = true;

            for (let i = 0; i < k; i++) {
                if (
                    tokensA[positionA + i].normalized !==
                    tokensB[positionB + i].normalized
                ) {
                    valid = false;
                    break;
                }
            }

            if (!valid) continue;

            const diagonal = positionA - positionB;

            // Skip regions already discovered
            if (
                covered.has(diagonal) &&
                positionA + k - 1 <= covered.get(diagonal)
            ) {
                continue;
            }

            let startA = positionA;
            let startB = positionB;

            let endA = positionA + k - 1;
            let endB = positionB + k - 1;

            // Extend matching region to the left
            while (
                startA > 0 &&
                startB > 0 &&
                tokensA[startA - 1].normalized ===
                tokensB[startB - 1].normalized
            ) {
                startA--;
                startB--;
            }

            // Extend matching region to the right
            while (
                endA + 1 < tokensA.length &&
                endB + 1 < tokensB.length &&
                tokensA[endA + 1].normalized ===
                tokensB[endB + 1].normalized
            ) {
                endA++;
                endB++;
            }

            covered.set(diagonal, endA);

            const tokenCount = endA - startA + 1;

            // Ignore very small matching regions
            if (tokenCount < minMatch) continue;

            regions.push({
                fileA: {
                    startLine: tokensA[startA].line,
                    endLine: tokensA[endA].line,
                    startToken: startA,
                    endToken: endA
                },

                fileB: {
                    startLine: tokensB[startB].line,
                    endLine: tokensB[endB].line,
                    startToken: startB,
                    endToken: endB
                },

                tokenCount,
                mode
            });
        }
    }

    // Return longest matching regions first
    return regions.sort(
        (a, b) => b.tokenCount - a.tokenCount
    );
}
