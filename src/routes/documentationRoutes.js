import { Router } from 'express';
import { authenticateUser } from '../middleware/authMiddleware.js';
import { generateDocumentation } from '../controllers/documentationController.js';

const router = Router();

// Generate documentation for an authenticated code submission
router.post('/', authenticateUser, generateDocumentation);

export default router;
