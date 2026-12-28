import { Router } from 'express';
import { authenticateUser } from '../middleware/authMiddleware.js';

import {
    createCodeSubmission,
    fetchCodeSubmissions,
    fetchCodeSubmissionById,
} from '../controllers/codeSubmissionController.js';

const router = Router();

// Retrieve all code submissions
router.get('/', authenticateUser, fetchCodeSubmissions);

// Retrieve an individual code submission
router.get('/:reviewId', authenticateUser, fetchCodeSubmissionById);

// Save submitted source code
router.post('/', authenticateUser, createCodeSubmission);

export default router;
