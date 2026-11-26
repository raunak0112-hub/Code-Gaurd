
// dual mode normalization
import { tokenize } from "./tokenize.js";

export function normalize(source, mode = "relaxed") {
    const tokens = tokenize(source);

    const identifierMap = new Map();
    let nextId = 1;

    return tokens.map((token) => {
        let normalized = token.value;

        switch (token.type) {
            case "IDENTIFIER":
                if (mode === "relaxed") {
                    normalized = "ID";
                } else {
                    if (!identifierMap.has(token.value)) {
                        identifierMap.set(
                            token.value,
                            `ID${nextId++}`
                        );
                    }

                    normalized = identifierMap.get(
                        token.value
                    );
                }
                break;

            case "NUMBER":
                if (mode === "relaxed") {
                    normalized = "NUM";
                }
                break;

            case "STRING":
                if (mode === "relaxed") {
                    normalized = "STR";
                }
                break;
        }

        return {
            ...token,
            normalized
        };
    });
}
