//breaks source code to tokens

const CPP_KEYWORDS = new Set(`
    int float double char bool void long short
    signed unsigned auto const static volatile
    if else for while do switch case default
    break continue return
    class struct public private protected
    namespace using template typename
    new delete this nullptr true false
    try catch throw
    include define
    enum union typedef sizeof
    virtual override explicit
`.trim().split(/\s+/));

export function tokenize(source) {
    const tokens = [];
    //recognizes different kind of tokens using regex
    const pattern =
        /(?<comment>\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(?<string>"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(?<number>\b(?:0[xX][0-9a-fA-F]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)\b)|(?<identifier>[a-zA-Z_]\w*)|(?<operator><<=|>>=|==|!=|<=|>=|\+\+|--|&&|\|\||\+=|-=|\*=|\/=|%=|<<|>>|->|::|[+\-*/%=<>!&|^~?])|(?<whitespace>\s+)|(?<punctuation>[{}()[\];,.#:])|(?<other>[\s\S])/g;

    let line = 1;

    for (const match of source.matchAll(pattern)) {
        const value = match[0];
        const groups = match.groups;
        const startLine = line;

        //Track original source line numbers
        line += (value.match(/\n/g) || []).length;
        //Ignore comments and whitespace
        if (groups.comment || groups.whitespace) {
            continue;
        }

        let type;

        if (groups.identifier) {
            type = CPP_KEYWORDS.has(value)
                ? "KEYWORD"
                : "IDENTIFIER";
        } else if (groups.number) {
            type = "NUMBER";
        } else if (groups.string) {
            type = "STRING";
        } else if (groups.operator) {
            type = "OPERATOR";
        } else if (groups.punctuation) {
            type = "PUNCTUATION";
        } else {
            type = "OTHER";
        }
        tokens.push({
            type,
            value,
            line: startLine
        });
    }
    return tokens;
}
