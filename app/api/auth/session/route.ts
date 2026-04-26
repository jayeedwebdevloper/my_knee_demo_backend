import { NextRequest, NextResponse } from 'next/server';
import { getCollections } from '@/lib/db/collections';

export async function GET(request: NextRequest) {
    try {
        const authHeader = request.headers.get('authorization');

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return NextResponse.json(
                { error: 'Missing or invalid authorization header' },
                { status: 401 }
            );
        }

        const accessToken = authHeader.substring(7);

        // Verify token with Google
        const verifyResponse = await fetch(`https://www.googleapis.com/oauth2/v1/tokeninfo?access_token=${accessToken}`);

        if (!verifyResponse.ok) {
            return NextResponse.json(
                { error: 'Invalid or expired token' },
                { status: 401 }
            );
        }

        const tokenInfo = await verifyResponse.json();

        // Get user from database
        const { users } = await getCollections();
        const user = await users.findOne({ email: tokenInfo.email });

        if (!user) {
            return NextResponse.json(
                { error: 'User not found' },
                { status: 404 }
            );
        }

        return NextResponse.json({
            valid: true,
            user: {
                id: user._id.toString(),
                email: user.email,
                name: user.name,
                picture: user.picture,
                googleId: user.googleId,
            },
        });
    } catch (error) {
        console.error('Session verification error:', error);
        return NextResponse.json(
            { error: 'Session verification failed', details: error instanceof Error ? error.message : 'Unknown error' },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { access_token } = body;

        if (!access_token) {
            return NextResponse.json(
                { error: 'Access token is required' },
                { status: 400 }
            );
        }

        // Verify token with Google
        const verifyResponse = await fetch(`https://www.googleapis.com/oauth2/v1/tokeninfo?access_token=${access_token}`);

        if (!verifyResponse.ok) {
            return NextResponse.json(
                { error: 'Invalid or expired token' },
                { status: 401 }
            );
        }

        const tokenInfo = await verifyResponse.json();

        // Get user from database
        const { users } = await getCollections();
        const user = await users.findOne({ email: tokenInfo.email });

        if (!user) {
            return NextResponse.json(
                { error: 'User not found' },
                { status: 404 }
            );
        }

        return NextResponse.json({
            valid: true,
            user: {
                id: user._id.toString(),
                email: user.email,
                name: user.name,
                picture: user.picture,
                googleId: user.googleId,
            },
        });
    } catch (error) {
        console.error('Session verification error:', error);
        return NextResponse.json(
            { error: 'Session verification failed', details: error instanceof Error ? error.message : 'Unknown error' },
            { status: 500 }
        );
    }
}
