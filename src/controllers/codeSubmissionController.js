import { z } from 'zod';
import {
  saveCodeSubmission,
  getCodeSubmissions,
  getCodeSubmissionById,
} from '../services/codeSubmissionService.js';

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

// Create a new code submission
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

// Retrieve the authenticated user's code review history
export const fetchCodeSubmissions = async (req, res) => {
  try {
    const submissions = await getCodeSubmissions(req.accessToken);

    return res.status(200).json({
      success: true,
      submissions,
    });
  } catch (error) {
    console.error('Code submissions retrieval error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve code submissions.',
    });
  }
};

// Retrieve an individual code review and its findings
export const fetchCodeSubmissionById = async (req, res) => {
  try {
    const validation = z.uuid({
      error: 'A valid review ID is required.',
    }).safeParse(req.params.reviewId);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: 'Invalid review ID.',
      });
    }

    const submission = await getCodeSubmissionById({
      accessToken: req.accessToken,
      reviewId: validation.data,
    });

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'Code submission not found.',
      });
    }

    return res.status(200).json({
      success: true,
      submission,
    });
  } catch (error) {
    console.error('Code submission retrieval error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve code submission.',
    });
  }
};
