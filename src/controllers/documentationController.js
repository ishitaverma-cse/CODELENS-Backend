import { z } from 'zod';
import { createAuthenticatedClient } from '../config/supabase.js';
import { generateCodeDocumentation } from '../services/documentationService.js';

const documentationSchema = z.object({
    reviewId: z.uuid({
        error: 'A valid review ID is required.',
    }),
});

export const generateDocumentation = async (req, res, next) => {
    try {
        // Validate the review ID
        const validation = documentationSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: 'Invalid documentation request.',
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

        // Generate documentation using Gemini
        const documentation = await generateCodeDocumentation(
            review.source_code,
            review.language
        );

        // Save generated documentation to Supabase
        const { error: updateError } = await supabase
            .from('code_reviews')
            .update({
                documentation,
                updated_at: new Date().toISOString(),
            })
            .eq('id', reviewId);

        if (updateError) {
            throw updateError;
        }

        return res.status(200).json({
            success: true,
            message: 'Code documentation generated and saved successfully.',
            reviewId,
            documentation,
        });
    } catch (error) {
        next(error);
    }
};
