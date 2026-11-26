
export function excludeBaseCode(source, baseCode) {
    if (!baseCode?.trim()) {
        return {
            source,
            excludedLines: 0,
            applied: false
        };
    }

    const sourceLines = source.split("\n");

    const baseLines = baseCode
        .split("\n")
        .map(line => line.trim())
        .filter(line => line.length > 0);

    let sourceIndex = 0;
    let baseIndex = 0;

    // Match the supplied starter-code prefix
    while (
        sourceIndex < sourceLines.length &&
        baseIndex < baseLines.length
    ) {
        const currentLine =
            sourceLines[sourceIndex].trim();

        // Ignore blank lines
        if (!currentLine) {
            sourceIndex++;
            continue;
        }

        // Do not exclude partially matching templates
        if (currentLine !== baseLines[baseIndex]) {
            return {
                source,
                excludedLines: 0,
                applied: false
            };
        }

        sourceIndex++;
        baseIndex++;
    }

    // Check whether the complete template matched
    if (baseIndex !== baseLines.length) {
        return {
            source,
            excludedLines: 0,
            applied: false
        };
    }

    // Blank out template lines instead of deleting them
    const filteredLines = sourceLines.map(
        (line, index) =>
            index < sourceIndex ? "" : line
    );

    return {
        source: filteredLines.join("\n"),
        excludedLines: sourceIndex,
        applied: true
    };
}
