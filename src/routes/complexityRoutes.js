import { Router } from 'express';
import { authenticateUser } from '../middleware/authMiddleware.js';
import { analyzeCodeComplexity } from '../controllers/complexityController.js';

const router = Router();

// Analyze code complexity and detect code smells
router.post('/', authenticateUser, analyzeCodeComplexity);

export default router;
