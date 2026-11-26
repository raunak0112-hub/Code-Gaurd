
import { batchCompare } from "./batchCompare.js";
import { excludeBaseCode } from "../engine/baseCode.js";
import { normalize } from "../engine/normalize.js";

export function batchCompareWithBase(
    files,
    settings = {}
) {
    const {
        baseCode = "",
        ...engineSettings
    } = settings;

    // Original behavior when no template is provided
    if (!baseCode.trim()) {
        return batchCompare(files, engineSettings);
    }

    const exclusionDetails = [];

    // Prepare filtered source files
    const filteredFiles = files.map(file => {
        const exclusion = excludeBaseCode(
            file.source,
            baseCode
        );

        // Avoid analyzing submissions with insufficient
        // code remaining after exclusion
        if (
            exclusion.applied &&
            normalize(exclusion.source).length <
                (engineSettings.k ?? 5)
        ) {
            throw new Error(
                `${file.name} has insufficient code after base-code exclusion`
            );
        }

        exclusionDetails.push({
            fileId: file.id,
            fileName: file.name,
            applied: exclusion.applied,
            excludedLines: exclusion.excludedLines
        });

        return {
            ...file,
            source: exclusion.source
        };
    });

    // Execute existing plagiarism detection engine
    const result = batchCompare(
        filteredFiles,
        engineSettings
    );

    // Restore original source for frontend highlighting
    const originalFiles = new Map(
        files.map(file => [file.id, file])
    );

    result.files = result.files.map(file => ({
        ...file,
        source: originalFiles.get(file.id).source
    }));

    // Record base-code exclusion information
    result.baseCode = {
        enabled: true,
        source: baseCode,

        totalAffectedFiles: exclusionDetails.filter(
            item => item.applied
        ).length,

        files: exclusionDetails
    };

    result.settings = {
        ...result.settings,
        baseCodeEnabled: true
    };

    return result;
}
