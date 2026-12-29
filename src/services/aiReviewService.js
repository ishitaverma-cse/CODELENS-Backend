import { gemini, GEMINI_MODEL } from '../config/gemini.js';

const aiReviewPrompt = (sourceCode, language) => `
You are CODELENS, an experienced software engineer and code reviewer.

Analyze the following ${language} source code carefully.

SOURCE CODE:
\`\`\`${language}
${sourceCode}
\`\`\`

Return a JSON object with exactly these properties:

{
  "summary": "A concise overall explanation and assessment of the code.",
  "overallScore": 85,
  "explanation": "Explain what the code does, its structure, and important observations.",
  "findings": [
    {
      "severity": "critical | high | medium | low | info",
      "title": "Short issue title",
      "description": "Explain the issue and why it matters.",
      "suggestion": "Provide an actionable improvement.",
      "lineNumber": 5
    }
  ]
}

REVIEW REQUIREMENTS:

1. Identify actual bugs and potential runtime errors.
2. Identify code smells and maintainability problems.
3. Review performance and suggest meaningful optimizations.
4. Identify security weaknesses and unsafe coding practices.
5. Evaluate naming, readability, structure, and coding practices.
6. Provide an explanation of the submitted code.
7. Include accurate line numbers whenever possible. Use null if uncertain.
8. Do not invent problems or report stylistic preferences as serious bugs.
9. Do not invent missing context, dependencies, or execution results.
10. If no issues are found, return an empty findings array.

SCORING:
- Return an integer from 0 to 100.
- Higher scores indicate better code quality.
- Base the score on actual findings and code quality.

Return valid JSON only. Do not include Markdown fences or additional commentary.
`;

export const analyzeCodeWithAI = async (sourceCode, language) => {
    const response = await gemini.models.generateContent({
        model: GEMINI_MODEL,
        contents: aiReviewPrompt(sourceCode, language),
        config: {
            responseMimeType: 'application/json',
            temperature: 0.2,
        },
    });

    if (!response.text) {
        throw new Error('Gemini returned an empty AI review response.');
    }

    let aiReview;

    try {
        aiReview = JSON.parse(response.text);
    } catch {
        throw new Error('Gemini returned an invalid JSON review response.');
    }

    if (
        typeof aiReview.summary !== 'string' ||
        typeof aiReview.explanation !== 'string' ||
        !Number.isInteger(aiReview.overallScore) ||
        aiReview.overallScore < 0 ||
        aiReview.overallScore > 100 ||
        !Array.isArray(aiReview.findings)
    ) {
        throw new Error('Gemini returned an incomplete AI review response.');
    }

    const allowedSeverities = [
        'critical',
        'high',
        'medium',
        'low',
        'info',
    ];

    const findings = aiReview.findings.map((finding) => {
        if (
            !allowedSeverities.includes(finding.severity) ||
            typeof finding.title !== 'string' ||
            typeof finding.description !== 'string' ||
            typeof finding.suggestion !== 'string' ||
            (
                finding.lineNumber !== null &&
                (
                    !Number.isInteger(finding.lineNumber) ||
                    finding.lineNumber < 1
                )
            )
        ) {
            throw new Error('Gemini returned an invalid AI finding.');
        }

        return {
            category: 'ai_review',
            severity: finding.severity,
            title: finding.title,
            description: finding.description,
            suggestion: finding.suggestion,
            lineNumber: finding.lineNumber,
        };
    });

    return {
        summary: aiReview.summary,
        explanation: aiReview.explanation,
        overallScore: aiReview.overallScore,
        findings,
    };
};
