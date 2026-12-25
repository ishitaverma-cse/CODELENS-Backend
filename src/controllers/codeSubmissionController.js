import { z } from 'zod';
import { saveCodeSubmission } from '../services/codeSubmissionService.js';

const submissionSchema = z.object({
  title: z.string()
    .trim()
    .min(1, 'Review title is required.')
    .max(100, 'Review title cannot exceed 100 characters.'),

  sourceCode: z.string()
    .min(1, 'Source code cannot be empty.')
    .max(500000, 'Source code cannot exceed 500 KB.'),

  language: z.string()
    .trim()
    .min(1, 'Programming language is required.')
    .max(50, 'Invalid programming language.'),

  fileName: z.string()
    .trim()
    .max(255, 'File name is too long.')
    .optional()
    .nullable(),
});

export const createCodeSubmission = async (req, res) => {
  try {
    const validation = submissionSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: 'Invalid code submission.',
        errors: validation.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      });
    }

    const { title, sourceCode, language, fileName } = validation.data;

    const submission = await saveCodeSubmission({
      accessToken: req.accessToken,
      userId: req.user.id,
      title,
      sourceCode,
      language,
      fileName,
    });

    return res.status(201).json({
      success: true,
      message: 'Code submitted successfully.',
      submission,
    });
  } catch (error) {
    console.error('Code submission error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to save code submission.',
    });
  }
};
