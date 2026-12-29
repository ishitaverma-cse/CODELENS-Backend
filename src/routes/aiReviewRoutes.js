import { Router } from 'express';
import { authenticateUser } from '../middleware/authMiddleware.js';
import { generateAIReview } from '../controllers/aiReviewController.js';

const router = Router();

// Generate an AI-powered review for an authenticated submission
router.post('/', authenticateUser, generateAIReview);

export default router;
