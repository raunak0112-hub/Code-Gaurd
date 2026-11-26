
import { compareCode } from "./server/src/engine/compare.js";

import {
    calculateCoverage
} from "./server/src/engine/coverage.js";

const codeA = `
int factorial(int n) {
    int result = 1;

    for (int i = 1; i <= n; i++) {
        result = result * i;
    }

    return result;
}
`;

const codeB = `
int square(int n) {
    return n * n;
}

int fact(int x) {
    int ans = 1;

    for (int j = 1; j <= x; j++) {
        ans = ans * j;
    }

    return ans;
}

int cube(int n) {
    return n * n * n;
}
`;

const similarity = compareCode(codeA, codeB);
const coverage = calculateCoverage(codeA, codeB);

console.log("\nFingerprint Similarity:");

console.table({
    Relaxed: similarity.relaxed,
    Strict: similarity.strict,
    Final: similarity.final
});

console.log("\nMatched Token Coverage:");

console.table({
    FileA: coverage.fileA,
    FileB: coverage.fileB
});

console.log("Maximum coverage:", coverage.maxCoverage);

console.log("\nMatched Regions:");

console.log(JSON.stringify(coverage.regions, null, 2));
