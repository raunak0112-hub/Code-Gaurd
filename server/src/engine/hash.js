const BASE = 31;

// Convert an individual token into a 32-bit integer
export function hashToken(token) {
    let hash = 0;

    for (let i = 0; i < token.length; i++) {
        hash = (
            Math.imul(hash, BASE) +
            token.charCodeAt(i)
        ) >>> 0;
    }

    return hash;
}

// Generate hashes for all overlapping k-grams
export function generateHashes(tokens, k = 5) {
    if (!Number.isInteger(k) || k <= 0) {
        throw new Error("k must be a positive integer");
    }

    if (tokens.length < k) {
        return [];
    }

    const values = tokens.map(
        token => hashToken(token.normalized)
    );

    const hashes = [];

    let hash = 0;
    let power = 1;

    // Calculate BASE^(k-1)
    for (let i = 0; i < k - 1; i++) {
        power = Math.imul(power, BASE) >>> 0;
    }

    // Calculate hash of the first k-gram
    for (let i = 0; i < k; i++) {
        hash = (
            Math.imul(hash, BASE) + values[i]
        ) >>> 0;
    }

    hashes.push({
        hash,
        position: 0,
        startLine: tokens[0].line,
        endLine: tokens[k - 1].line
    });

    // Calculate remaining hashes using rolling hash
    for (let i = k; i < values.length; i++) {

        // Remove outgoing token
        hash = (
            hash -
            Math.imul(values[i - k], power)
        ) >>> 0;

        // Shift and add incoming token
        hash = (
            Math.imul(hash, BASE) + values[i]
        ) >>> 0;

        const position = i - k + 1;

        hashes.push({
            hash,
            position,
            startLine: tokens[position].line,
            endLine: tokens[i].line
        });
    }

    return hashes;
}
