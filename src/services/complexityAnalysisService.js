import { parse } from 'espree';

const COMPLEXITY_NODES = new Set([
    'IfStatement',
    'ForStatement',
    'ForInStatement',
    'ForOfStatement',
    'WhileStatement',
    'DoWhileStatement',
    'ConditionalExpression',
    'CatchClause',
]);

const countLinesOfCode = (sourceCode) => {
    return sourceCode
        .split('\n')
        .filter((line) => line.trim().length > 0)
        .length;
};

const getComplexityLevel = (complexity) => {
    if (complexity <= 5) {
        return 'Low';
    }

    if (complexity <= 10) {
        return 'Moderate';
    }

    if (complexity <= 20) {
        return 'High';
    }

    return 'Very High';
};

export const analyzeComplexity = (sourceCode) => {
    const ast = parse(sourceCode, {
        ecmaVersion: 'latest',
        sourceType: 'module',
        loc: true,
    });

    let cyclomaticComplexity = 1;
    let functionCount = 0;
    let classCount = 0;

    const visit = (node) => {
        if (!node || typeof node !== 'object') {
            return;
        }

        if (Array.isArray(node)) {
            node.forEach(visit);
            return;
        }

        if (COMPLEXITY_NODES.has(node.type)) {
            cyclomaticComplexity++;
        }

        if (
            node.type === 'LogicalExpression' &&
            ['&&', '||', '??'].includes(node.operator)
        ) {
            cyclomaticComplexity++;
        }

        if (
            [
                'FunctionDeclaration',
                'FunctionExpression',
                'ArrowFunctionExpression',
            ].includes(node.type)
        ) {
            functionCount++;
        }

        if (node.type === 'ClassDeclaration' ||
            node.type === 'ClassExpression') {
            classCount++;
        }

        for (const [key, value] of Object.entries(node)) {
            if (key === 'loc' || key === 'range' ||
                key === 'start' || key === 'end') {
                continue;
            }

            visit(value);
        }
    };

    visit(ast);

    const linesOfCode = countLinesOfCode(sourceCode);

    return {
        cyclomaticComplexity,
        linesOfCode,
        functionCount,
        classCount,
        fileComplexity: getComplexityLevel(cyclomaticComplexity),
    };
};
