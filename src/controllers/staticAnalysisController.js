import { z } from 'zod';
import { analyzeJavaScript } from '../services/staticAnalysisService.js';
import { createAuthenticatedClient } from '../config/supabase.js';

const analysisSchema = z.object({
    reviewId: z.string().uuid('A valid review ID is required.'),
});

export const analyzeCodeSubmission = async (req, res, next) => {
    try {
        // Validate request
        const validation = analysisSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: 'Invalid analysis request.',
                errors: validation.error.issues.map((issue) => issue.message),
            });
        }

        const { reviewId } = validation.data;

        // Create an authenticated Supabase client
        const supabase = createAuthenticatedClient(req.accessToken);

        // Retrieve the user's submitted code
        const { data: review, error: reviewError } = await supabase
            .from('code_reviews')
            .select('id, source_code, language, status')
            .eq('id', reviewId)
            .single();

        if (reviewError || !review) {
            return res.status(404).json({
                success: false,
                message: 'Code submission not found.',
            });
        }

        // Currently support JavaScript only
        if (review.language.toLowerCase() !== 'javascript') {
            return res.status(400).json({
                success: false,
                message: 'Static analysis currently supports JavaScript only.',
            });
        }

        // Run static analysis
        const analysis = await analyzeJavaScript(review.source_code);

        // Remove previous static analysis findings for this review
        const { error: deleteError } = await supabase
            .from('review_findings')
            .delete()
            .eq('review_id', reviewId)
            .in('category', ['code_quality', 'syntax']);

        if (deleteError) {
            throw deleteError;
        }

        // Persist new findings
        if (analysis.findings.length > 0) {
            const findingsToInsert = analysis.findings.map((finding) => ({
                review_id: reviewId,
                category: finding.category,
                severity: finding.severity,
                title: finding.title,
                description: finding.description,
                suggestion: finding.suggestion,
                line_number: finding.lineNumber,
            }));

            const { error: insertError } = await supabase
                .from('review_findings')
                .insert(findingsToInsert);

            if (insertError) {
                throw insertError;
            }
        }

        return res.status(200).json({
            success: true,
            message: 'Static analysis completed successfully.',
            reviewId,
            analysis,
        });
    } catch (error) {
        next(error);
    }
};
