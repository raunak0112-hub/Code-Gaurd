
import { batchCompareWithBase } from "./src/services/batchCompareWithBase.js";

const useBaseCode = process.argv.includes("--base-code");
const original = `
int factorial(int n) {
    int result = 1;

    for (int i = 1; i <= n; i++) {
        result = result * i;
    }

    return result;
}
`;

const renamed = `
int fact(int x) {
    int ans = 1;

    for (int j = 1; j <= x; j++) {
        ans = ans * j;
    }

    return ans;
}
`;

const commented = `
int factorial(int n) {
    // Initialize result
    int result = 1;

    // Calculate factorial
    for (int i = 1; i <= n; i++) {
        result = result * i;
    }

    // Return final answer
    return result;
}
`;

const whitespace = `
int factorial(int n){
int result=1;
for(int i=1;i<=n;i++){
result=result*i;}
return result;}
`;

const embedded = `
int square(int x) {
    return x * x;
}

${renamed}

int cube(int x) {
    return x * x * x;
}
`;

const whileLoop = `
int factorial(int n) {
    int result = 1;
    int i = 1;

    while (i <= n) {
        result = result * i;
        i++;
    }

    return result;
}
`;

const binarySearch = `
int binarySearch(int arr[], int n, int target) {
    int left = 0;
    int right = n - 1;

    while (left <= right) {
        int mid = left + (right - left) / 2;

        if (arr[mid] == target)
            return mid;

        if (arr[mid] < target)
            left = mid + 1;
        else
            right = mid - 1;
    }

    return -1;
}
`;

const bubbleSort = `
void bubbleSort(int arr[], int n) {
    for (int i = 0; i < n - 1; i++) {
        for (int j = 0; j < n - i - 1; j++) {
            if (arr[j] > arr[j + 1]) {
                int temp = arr[j];
                arr[j] = arr[j + 1];
                arr[j + 1] = temp;
            }
        }
    }
}
`;

const boilerplate = `
#include <bits/stdc++.h>
using namespace std;

#define ll long long
#define pb push_back

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;

    vector<int> arr(n);

    for (int i = 0; i < n; i++) {
        cin >> arr[i];
    }
`;

const templateA = boilerplate + `
    sort(arr.begin(), arr.end());

    for (int x : arr) {
        cout << x << " ";
    }

    return 0;
}
`;

const templateB = boilerplate + `
    int maximum = arr[0];

    for (int x : arr) {
        if (x > maximum) {
            maximum = x;
        }
    }

    cout << maximum;

    return 0;
}
`;

const sumA = `
int sumArray(int arr[], int n) {
    int total = 0;

    for (int i = 0; i < n; i++) {
        total += arr[i];
    }

    return total;
}
`;

const sumB = `
int calculateSum(int nums[], int size) {
    int answer = 0;

    for (int j = 0; j < size; j++) {
        answer += nums[j];
    }

    return answer;
}
`;

const tests = [
    {
        name: "Exact copy",
        a: original,
        b: original,
        expected: true
    },
    {
        name: "Variable renaming",
        a: original,
        b: renamed,
        expected: true
    },
    {
        name: "Comment insertion",
        a: original,
        b: commented,
        expected: true
    },
    {
        name: "Whitespace changes",
        a: original,
        b: whitespace,
        expected: true
    },
    {
        name: "Embedded copied function",
        a: original,
        b: embedded,
        expected: true
    },
    {
        name: "For loop changed to while",
        a: original,
        b: whileLoop,
        expected: true
    },
    {
        name: "Factorial vs binary search",
        a: original,
        b: binarySearch,
        expected: false
    },
    {
        name: "Factorial vs bubble sort",
        a: original,
        b: bubbleSort,
        expected: false
    },
    {
        name: "Binary search vs bubble sort",
        a: binarySearch,
        b: bubbleSort,
        expected: false
    },
    {
        name: "Shared boilerplate",
        a: templateA,
        b: templateB,
        expected: false
    },
    {
        name: "Simulated independent sum solutions",
        a: sumA,
        b: sumB,
        expected: false
    }
];

const settings = {
    k: 5,
    w: 4,
    threshold: 75
};

let TP = 0;
let TN = 0;
let FP = 0;
let FN = 0;

const rows = [];

for (const test of tests) {
    const files = [
        {
            id: 1,
            name: "A.cpp",
            source: test.a,
            size: Buffer.byteLength(test.a)
        },
        {
            id: 2,
            name: "B.cpp",
            source: test.b,
            size: Buffer.byteLength(test.b)
        }
    ];

    const result = batchCompareWithBase(files, {
    ...settings,
    baseCode:
        useBaseCode &&
        test.name === "Shared boilerplate"
            ? boilerplate
            : ""
    });
    const pair = result.pairs[0];

    const actual = pair.flagged;

    if (actual && test.expected) TP++;
    else if (!actual && !test.expected) TN++;
    else if (actual && !test.expected) FP++;
    else FN++;

    rows.push({
        Test: test.name,
        Expected: test.expected ? "Flagged" : "Clean",
        Actual: actual ? "Flagged" : "Clean",
        Score: pair.reviewScore == null
            ? "N/A"
            : pair.reviewScore.toFixed(2) + "%",
        Longest: pair.longestMatch,
        Result: actual === test.expected
            ? "PASS"
            : "FAIL"
    });
}

const divide = (a, b) => b === 0 ? 0 : a / b;

const accuracy = divide(TP + TN, tests.length);
const precision = divide(TP, TP + FP);
const recall = divide(TP, TP + FN);
const f1 = divide(
    2 * precision * recall,
    precision + recall
);

console.log(
    useBaseCode
        ? "\nCODEGUARD EVALUATION — WITH BASE CODE\n"
        : "\nCODEGUARD EVALUATION — BASELINE\n"
);

console.table(rows);

console.log("\nCONFUSION MATRIX\n");

console.table([
    {
        Category: "True Positive",
        Count: TP
    },
    {
        Category: "True Negative",
        Count: TN
    },
    {
        Category: "False Positive",
        Count: FP
    },
    {
        Category: "False Negative",
        Count: FN
    }
]);

console.log("\nEVALUATION METRICS\n");

console.table({
    Accuracy: (accuracy * 100).toFixed(2) + "%",
    Precision: (precision * 100).toFixed(2) + "%",
    Recall: (recall * 100).toFixed(2) + "%",
    F1Score: (f1 * 100).toFixed(2) + "%"
});
