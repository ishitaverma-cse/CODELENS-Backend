import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { rateLimit } from 'express-rate-limit';
import authRoutes from './src/routes/authRoutes.js';
import codeSubmissionRoutes from './src/routes/codeSubmissionRoutes.js';
import staticAnalysisRoutes from './src/routes/staticAnalysisRoutes.js';
import aiReviewRoutes from './src/routes/aiReviewRoutes.js';
import complexityRoutes from './src/routes/complexityRoutes.js';
import documentationRoutes from './src/routes/documentationRoutes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Security headers
app.use(helmet());

// CORS configuration
app.use(
    cors({
        origin: process.env.FRONTEND_URL || 'http://localhost:5173',
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
        credentials: true,
    })
);

// Request parsing
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Too many requests. Please try again later.',
    },
});

// Routes
app.use('/api', limiter);
app.use('/api/auth', authRoutes);
app.use('/api/submissions', codeSubmissionRoutes);
app.use('/api/analysis', staticAnalysisRoutes);
app.use('/api/ai-review', aiReviewRoutes);
app.use('/api/complexity', complexityRoutes);
app.use('/api/documentation', documentationRoutes);

// Health check
app.get('/api/health', async (req, res) => {
    try {
        const response = await fetch(
            `${process.env.SUPABASE_URL}/auth/v1/health`,
            {
                headers: {
                    apikey: process.env.SUPABASE_ANON_KEY,
                },
            }
        );

        if (!response.ok) {
            throw new Error(`Supabase returned status ${response.status}`);
        }

        res.status(200).json({
            success: true,
            message: 'CODELENS API and Supabase are connected successfully.',
            timestamp: new Date().toISOString(),
        });
    } catch (error) {
        console.error('Supabase connection error:', error.message);

        res.status(500).json({
            success: false,
            message: 'Supabase connection test failed.',
        });
    }
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'API endpoint not found.',
    });
});

// Global error handler
app.use((err, req, res, next) => {
    console.error(err);

    res.status(err.status || 500).json({
        success: false,
        message: 'An unexpected server error occurred.',
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`CODELENS API running on port ${PORT}`);
});