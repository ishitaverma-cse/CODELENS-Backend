import { Router } from 'express';
import { authenticateUser } from '../middleware/authMiddleware.js';

const router = Router();

// Get currently authenticated user
router.get('/me', authenticateUser, (req, res) => {
  res.status(200).json({
    success: true,
    message: 'User authenticated successfully.',
    user: {
      id: req.user.id,
      email: req.user.email,
    },
  });
});

export default router;
