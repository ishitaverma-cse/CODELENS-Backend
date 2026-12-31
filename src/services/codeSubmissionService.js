import { createAuthenticatedClient } from '../config/supabase.js';

// Save a new code submission
export const saveCodeSubmission = async ({
    accessToken,
    userId,
    title,
    sourceCode,
    language,
    fileName,
}) => {
    const supabase = createAuthenticatedClient(accessToken);

    const { data, error } = await supabase
        .from('code_reviews')
        .insert({
            user_id: userId,
            title,
            source_code: sourceCode,
            language,
            file_name: fileName || null,
            status: 'pending',
        })
        .select()
        .single();

    if (error) {
        console.error('Code submission database error:', error.message);
        throw error;
    }

    return data;
};

// Retrieve all code submissions belonging to the authenticated user
export const getCodeSubmissions = async (accessToken) => {
    const supabase = createAuthenticatedClient(accessToken);

    const { data, error } = await supabase
        .from('code_reviews')
        .select(`
            id,
            title,
            language,
            file_name,
            status,
            overall_score,
            created_at,
            updated_at,
            review_findings (
                id,
                category,
                severity
            )
        `)
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Code submissions retrieval error:', error.message);
        throw error;
    }

    return data;
};

// Retrieve an individual code submission with its analysis findings
export const getCodeSubmissionById = async ({
    accessToken,
    reviewId,
}) => {
    const supabase = createAuthenticatedClient(accessToken);

    const { data, error } = await supabase
        .from('code_reviews')
        .select(`
        id,
        title,
        source_code,
        language,
        file_name,
        status,
        overall_score,
        summary,
        ai_response,
        documentation,
        created_at,
        updated_at,
        review_findings (
            id,
            category,
            severity,
            title,
            description,
            suggestion,
            line_number,
            created_at
        ),
        complexity_metrics (
            id,
            cyclomatic_complexity,
            lines_of_code,
            function_count,
            class_count,
            file_complexity
        )
    `)
        .eq('id', reviewId)
        .maybeSingle();

    if (error) {
        console.error('Code submission retrieval error:', error.message);
        throw error;
    }

    return data;
};
