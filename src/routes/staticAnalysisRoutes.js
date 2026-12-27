import { Router } from 'express';
import { authenticateUser } from '../middleware/authMiddleware.js';
import { analyzeCodeSubmission } from '../controllers/staticAnalysisController.js';

const router = Router();

// Analyze an authenticated user's code submission
router.post('/', authenticateUser, analyzeCodeSubmission);

export default router;
