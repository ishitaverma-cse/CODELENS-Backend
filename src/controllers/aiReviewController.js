import { z } from 'zod';
import { createAuthenticatedClient } from '../config/supabase.js';
import { analyzeCodeWithAI } from '../services/aiReviewService.js';

const aiReviewSchema = z.object({
    reviewId: z.uuid({
        error: 'A valid review ID is required.',
    }),
});

export const generateAIReview = async (req, res, next) => {
    try {
        // Validate the review ID
        const validation = aiReviewSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: 'Invalid AI review request.',
                errors: validation.error.issues.map(
                    (issue) => issue.message
                ),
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
            .maybeSingle();

        if (reviewError) {
            throw reviewError;
        }

        if (!review) {
            return res.status(404).json({
                success: false,
                message: 'Code submission not found.',
            });
        }

        // Generate the AI review using Gemini
        const aiReview = await analyzeCodeWithAI(
            review.source_code,
            review.language
        );

        // Update the existing review with AI results
        const { error: updateError } = await supabase
            .from('code_reviews')
            .update({
                summary: aiReview.summary,
                ai_response: {
                    explanation: aiReview.explanation,
                },
                overall_score: aiReview.overallScore,
                status: 'completed',
                updated_at: new Date().toISOString(),
            })
            .eq('id', reviewId);

        if (updateError) {
            throw updateError;
        }

        // Remove previous AI findings only
        const { error: deleteError } = await supabase
            .from('review_findings')
            .delete()
            .eq('review_id', reviewId)
            .eq('category', 'ai_review');

        if (deleteError) {
            throw deleteError;
        }

        // Save the new AI findings
        if (aiReview.findings.length > 0) {
            const findingsToInsert = aiReview.findings.map((finding) => ({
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
            message: 'AI code review completed successfully.',
            reviewId,
            aiReview,
        });
    } catch (error) {
        next(error);
    }
};
