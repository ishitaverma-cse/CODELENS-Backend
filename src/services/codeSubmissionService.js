import { createAuthenticatedClient } from '../config/supabase.js';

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
