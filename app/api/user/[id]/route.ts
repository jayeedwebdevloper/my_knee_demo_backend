import { NextResponse } from 'next/server';
import { getCollections } from '@/lib/db/collections';
import { NextRequest } from 'next/server';
import { ObjectId } from 'mongodb';
// [id] for update, delete, get single user

// Find user by _id (MongoDB ObjectId)
async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const { users } = await getCollections();
    const { id: userId } = await params;

    console.log('[GET /api/user/:id] Request for userId:', userId);

    // Validate ObjectId format
    if (!ObjectId.isValid(userId)) {
        console.error('[GET /api/user/:id] Invalid ObjectId format:', userId);
        return NextResponse.json({
            error: "Invalid user ID format",
            receivedId: userId
        }, { status: 400 });
    }

    // Find user by _id
    const user = await users.findOne({ _id: new ObjectId(userId) });

    if (!user) {
        console.error('[GET /api/user/:id] User not found:', userId);

        // For debugging: check if any users exist
        const totalUsers = await users.countDocuments();
        console.log('[GET /api/user/:id] Total users in database:', totalUsers);

        return NextResponse.json({
            error: "User not found",
            userId: userId,
            totalUsers: totalUsers
        }, { status: 404 });
    }

    console.log('[GET /api/user/:id] User found:', user._id.toString());

    // Return ALL user data from database
    // Convert ObjectId to string for serialization
    const responseData: any = {
        ...user,  // Spread all fields from database
        _id: user._id.toString()  // Override _id with string version
    };

    // Ensure provider field is included
    if (!responseData.provider && user.provider) {
        responseData.provider = user.provider;
    }

    // Add uid field ONLY for Firebase users (not for Google OAuth)
    if (user.uid) {
        responseData.uid = user.uid;
    }

    console.log('[GET /api/user/:id] Returning user with fields:', Object.keys(responseData).sort().join(', '));

    return NextResponse.json(responseData, { status: 200 });
}


export { GET };