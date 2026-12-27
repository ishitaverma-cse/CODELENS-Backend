import { ESLint } from 'eslint';

const eslint = new ESLint({
  overrideConfigFile: 'eslint.config.js',
});

const getFindingDetails = (message) => {
  const ruleId = message.ruleId;

  if (message.fatal || !ruleId) {
    return {
      category: 'syntax',
      severity: 'high',
      suggestion: 'Review the syntax near the reported line and correct the parsing error.',
    };
  }

  const suggestions = {
    'no-var': 'Replace var with let or const, depending on whether the variable needs reassignment.',
    'prefer-const': 'Use const because this variable is not reassigned.',
    'eqeqeq': 'Use strict equality (===) or strict inequality (!==) where appropriate.',
    'no-unused-vars': 'Remove the unused variable or use it where required.',
    'no-unreachable': 'Remove or restructure code that cannot be executed.',
    'no-dupe-keys': 'Remove or rename the duplicate object property.',
    'no-duplicate-imports': 'Combine duplicate imports from the same module.',
  };

  return {
    category: 'code_quality',
    severity: message.severity === 2 ? 'high' : 'medium',
    suggestion: suggestions[ruleId] || 'Review this issue and apply the recommended coding practice.',
  };
};

export const analyzeJavaScript = async (sourceCode) => {
  const results = await eslint.lintText(sourceCode, {
    filePath: 'submitted-code.js',
  });

  const result = results[0];

  const findings = result.messages.map((message) => {
    const details = getFindingDetails(message);

    return {
      category: details.category,
      severity: details.severity,
      title: message.message,
      description: message.message,
      suggestion: details.suggestion,
      lineNumber: message.line || null,
      ruleId: message.ruleId || 'syntax-error',
    };
  });

  return {
    language: 'javascript',
    totalIssues: findings.length,
    errorCount: result.errorCount,
    warningCount: result.warningCount,
    findings,
  };
};
