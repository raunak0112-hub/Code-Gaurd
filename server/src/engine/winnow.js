export function winnow(hashes, w = 4) {
    if (!Number.isInteger(w) || w <= 0) {
        throw new Error("w must be a positive integer");
    }

    if (hashes.length === 0) {
        return [];
    }

    // Handle short submissions
    w = Math.min(w, hashes.length);

    const fingerprints = [];

    // Monotonic deque storing hash indices
    const deque = [];
    let head = 0;

    let lastSelected = -1;

    for (let i = 0; i < hashes.length; i++) {

        // 1. Remove indices outside the window
        while (
            head < deque.length &&
            deque[head] <= i - w
        ) {
            head++;
        }

        // 2. Maintain increasing hash order
        // >= ensures rightmost minimum selection
        while (
            deque.length > head &&
            hashes[deque[deque.length - 1]].hash
                >= hashes[i].hash
        ) {
            deque.pop();
        }

        // 3. Add the current index
        deque.push(i);

        // 4. Select minimum once window is complete
        if (i >= w - 1) {
            const minIndex = deque[head];

            // Avoid selecting the same position twice
            if (minIndex !== lastSelected) {
                fingerprints.push({
                    ...hashes[minIndex]
                });

                lastSelected = minIndex;
            }
        }
    }

    return fingerprints;
}