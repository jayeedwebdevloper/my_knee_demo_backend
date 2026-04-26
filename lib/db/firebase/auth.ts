import { NextRequest } from 'next/server';

export interface AuthUser {
    uid: string;
    email: string | null;
    displayName: string | null;
}

/**
 * Get authenticated user from request headers
 * Checks Firebase Auth token from Authorization header
 * 
 * TODO: Implement proper server-side token verification with Firebase Admin SDK
 */
export async function getAuthUser(req: NextRequest): Promise<AuthUser | null> {
    try {
        const authHeader = req.headers.get('authorization');
        if (!authHeader?.startsWith('Bearer ')) {
            return null;
        }

        const token = authHeader.substring(7);

        // TODO: Verify token with Firebase Admin SDK
        // const decodedToken = await admin.auth().verifyIdToken(token);
        // return {
        //     uid: decodedToken.uid,
        //     email: decodedToken.email || null,
        //     displayName: decodedToken.name || null,
        // };

        return null;
    } catch (error) {
        console.error('Auth error:', error);
        return null;
    }
}
