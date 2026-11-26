
import { normalize } from "./normalize.js";
import { generateHashes } from "./hash.js";
import { winnow } from "./winnow.js";

// Compare two fingerprint collections
export function compareFingerprints(fingerprintsA, fingerprintsB) {
    const setA = new Set(
        fingerprintsA.map(f => f.hash)
    );

    const setB = new Set(
        fingerprintsB.map(f => f.hash)
    );

    // Insufficient fingerprints for comparison
    if (setA.size === 0 || setB.size === 0) {
        return {
            jaccard: null,
            containment: null,
            common: 0,
            totalA: setA.size,
            totalB: setB.size
        };
    }

    // Iterate through the smaller set
    const [smaller, larger] = setA.size <= setB.size
        ? [setA, setB]
        : [setB, setA];

    let common = 0;

    for (const hash of smaller) {
        if (larger.has(hash)) {
            common++;
        }
    }

    const union = setA.size + setB.size - common;

    const jaccard = (common / union) * 100;

    const containment = (
        common / smaller.size
    ) * 100;

    return {
        jaccard,
        containment,
        common,
        totalA: setA.size,
        totalB: setB.size
    };
}

// Generate fingerprints in both modes
export function prepareSubmission(source, k = 5, w = 4) {
    const relaxedTokens = normalize(source, "relaxed");
    const strictTokens = normalize(source, "strict");

    return {
        relaxed: winnow(
            generateHashes(relaxedTokens, k), w
        ),

        strict: winnow(
            generateHashes(strictTokens, k), w
        )
    };
}

// Weighted scoring helper
function weightedScore(relaxed, strict) {
    if (relaxed === null || strict === null) {
        return null;
    }

    return 0.4 * relaxed + 0.6 * strict;
}

// Compare two already prepared submissions
export function comparePrepared(fileA, fileB) {

    const relaxed = compareFingerprints(
        fileA.relaxed,
        fileB.relaxed
    );

    const strict = compareFingerprints(
        fileA.strict,
        fileB.strict
    );

    return {
        relaxed,
        strict,

        final: {
            jaccard: weightedScore(
                relaxed.jaccard,
                strict.jaccard
            ),

            containment: weightedScore(
                relaxed.containment,
                strict.containment
            )
        }
    };
}

// Complete comparison pipeline
export function compareCode(sourceA, sourceB, k = 5, w = 4) {

    const fileA = prepareSubmission(sourceA, k, w);
    const fileB = prepareSubmission(sourceB, k, w);

    return comparePrepared(fileA, fileB);
}
