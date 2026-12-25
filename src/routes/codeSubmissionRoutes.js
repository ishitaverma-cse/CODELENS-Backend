import { Router } from 'express';
import { authenticateUser } from '../middleware/authMiddleware.js';
import { createCodeSubmission } from '../controllers/codeSubmissionController.js';

const router = Router();

// Save submitted source code
router.post('/', authenticateUser, createCodeSubmission);

export default router;
