import { parse } from 'espree';

const CONTROL_FLOW_NODES = new Set([
    'IfStatement',
    'ForStatement',
    'ForInStatement',
    'ForOfStatement',
    'WhileStatement',
    'DoWhileStatement',
    'SwitchStatement',
    'TryStatement',
]);

const FUNCTION_NODES = new Set([
    'FunctionDeclaration',
    'FunctionExpression',
    'ArrowFunctionExpression',
]);

const countFunctionLines = (node, sourceCode) => {
    if (!node.loc) {
        return 0;
    }

    return sourceCode
        .split('\n')
        .slice(node.loc.start.line - 1, node.loc.end.line)
        .filter((line) => line.trim().length > 0)
        .length;
};

const getParameterCount = (node) => node.params.length;

export const detectCodeSmells = (sourceCode) => {
    const ast = parse(sourceCode, {
        ecmaVersion: 'latest',
        sourceType: 'module',
        loc: true,
    });

    const findings = [];

    const visit = (node, nestingDepth = 0) => {
        if (!node || typeof node !== 'object') {
            return;
        }

        if (Array.isArray(node)) {
            node.forEach((child) => visit(child, nestingDepth));
            return;
        }

        const isFunction = FUNCTION_NODES.has(node.type);

        if (isFunction) {
            const functionLines = countFunctionLines(node, sourceCode);
            const parameterCount = getParameterCount(node);

            if (functionLines > 50) {
                findings.push({
                    category: 'code_smell',
                    severity: 'medium',
                    title: 'Long function detected',
                    description: `This function contains ${functionLines} non-empty lines of code, exceeding the recommended limit of 50 lines.`,
                    suggestion: 'Break this function into smaller, focused functions with clear responsibilities.',
                    lineNumber: node.loc.start.line,
                });
            }

            if (parameterCount > 4) {
                findings.push({
                    category: 'code_smell',
                    severity: 'medium',
                    title: 'Too many function parameters',
                    description: `This function has ${parameterCount} parameters, making it harder to understand and maintain.`,
                    suggestion: 'Consider grouping related parameters into an object or splitting the function responsibilities.',
                    lineNumber: node.loc.start.line,
                });
            }
        }

        const currentDepth = isFunction ? 0 : nestingDepth;

        const isControlFlow = CONTROL_FLOW_NODES.has(node.type);

        const nextDepth = isControlFlow
            ? currentDepth + 1
            : currentDepth;

        // Report only the first excessive level beyond the threshold.
        if (isControlFlow && nextDepth === 4) {
            findings.push({
                category: 'code_smell',
                severity: 'medium',
                title: 'Excessive code nesting',
                description: `This code contains more than 3 nested control-flow levels, which can reduce readability.`,
                suggestion: 'Reduce nesting by using early returns, guard clauses, or extracting logic into separate functions.',
                lineNumber: node.loc.start.line,
            });
        }

        for (const [key, value] of Object.entries(node)) {
            if (
                key === 'loc' ||
                key === 'range' ||
                key === 'start' ||
                key === 'end'
            ) {
                continue;
            }

            if (Array.isArray(value)) {
                value.forEach((child) => visit(child, nextDepth));
            } else if (value && typeof value === 'object') {
                visit(value, nextDepth);
            }
        }
    };

    visit(ast);

    return {
        totalCodeSmells: findings.length,
        findings,
    };
};
