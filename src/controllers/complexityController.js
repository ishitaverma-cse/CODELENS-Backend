import { z } from 'zod';
import { createAuthenticatedClient } from '../config/supabase.js';
import { analyzeComplexity } from '../services/complexityAnalysisService.js';
import { detectCodeSmells } from '../services/codeSmellService.js';

const complexitySchema = z.object({
    reviewId: z.string().uuid('A valid review ID is required.'),
});

export const analyzeCodeComplexity = async (req, res, next) => {
    try {
        const validation = complexitySchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: 'Invalid complexity analysis request.',
                errors: validation.error.issues.map(
                    (issue) => issue.message
                ),
            });
        }

        const { reviewId } = validation.data;
        const supabase = createAuthenticatedClient(req.accessToken);

        // Retrieve the authenticated user's code submission
        const { data: review, error: reviewError } = await supabase
            .from('code_reviews')
            .select('id, source_code, language')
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

        // Currently support JavaScript only
        if (review.language.toLowerCase() !== 'javascript') {
            return res.status(400).json({
                success: false,
                message: 'Complexity analysis currently supports JavaScript only.',
            });
        }

        // Run complexity and code smell analysis
        const complexity = analyzeComplexity(review.source_code);
        const codeSmells = detectCodeSmells(review.source_code);

        // Save or update complexity metrics
        const { error: metricsError } = await supabase
            .from('complexity_metrics')
            .upsert({
                review_id: reviewId,
                cyclomatic_complexity: complexity.cyclomaticComplexity,
                lines_of_code: complexity.linesOfCode,
                function_count: complexity.functionCount,
                class_count: complexity.classCount,
                file_complexity: complexity.fileComplexity,
            }, {
                onConflict: 'review_id',
            });

        if (metricsError) {
            throw metricsError;
        }

        // Remove previous code smell findings only
        const { error: deleteError } = await supabase
            .from('review_findings')
            .delete()
            .eq('review_id', reviewId)
            .eq('category', 'code_smell');

        if (deleteError) {
            throw deleteError;
        }

        // Persist newly detected code smells
        if (codeSmells.findings.length > 0) {
            const findingsToInsert = codeSmells.findings.map((finding) => ({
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
            message: 'Complexity analysis completed successfully.',
            reviewId,
            complexity,
            codeSmells,
        });
    } catch (error) {
        next(error);
    }
};
