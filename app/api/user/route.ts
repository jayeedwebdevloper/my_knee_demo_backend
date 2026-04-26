// get all user, post new user

import { getCollections } from "@/lib/db/collections";
import { NextRequest, NextResponse } from "next/server";

async function GET() {
    const { users } = await getCollections();
    const allUsers = await users.find({}).toArray();

    if (allUsers.length === 0) {
        return NextResponse.json({ message: "No users found" }, { status: 404 });
    }

    return NextResponse.json(allUsers, { status: 200 });
}


async function POST(request: NextRequest) {
    console.log('[POST /api/user] ========== REQUEST RECEIVED ==========');

    const { users } = await getCollections();
    const body = await request.json();

    console.log('[POST /api/user] Request body:', JSON.stringify(body));

    if (!body || Object.keys(body).length === 0) {
        console.error('[POST /api/user] ❌ Invalid user data - empty body');
        return NextResponse.json({ message: "Invalid user data" }, { status: 400 });
    }

    const { uid, sub, email, name, picture, language, ...restData } = body;

    if (!email) {
        console.error('[POST /api/user] ❌ Email is required but not provided');
        return NextResponse.json({ message: "Email is required" }, { status: 400 });
    }

    console.log('[POST /api/user] ✅ Email:', email);
    console.log('[POST /api/user] ✅ Name:', name);

    // Check if user already exists (for logging only - NOT blocking)
    const existingCheck = await users.findOne({ email: email });
    if (existingCheck) {
        console.log('[POST /api/user] ℹ️ User with this email EXISTS - Will UPDATE (not error)');
        console.log('[POST /api/user] ℹ️ Existing user _id:', existingCheck._id.toString());
    } else {
        console.log('[POST /api/user] ℹ️ New email - Will CREATE new user');
    }

    // IMPORTANT: Use EMAIL as primary identifier for OAuth users
    // This ensures same Google user always gets same MongoDB document
    const updateData = {
        email,
        name,
        picture,
        language: language || 'english',
        ...restData,
        lastLogin: new Date(),
        updatedAt: new Date(),
    };

    console.log('[POST /api/user] 🔄 Starting upsert operation...');

    const result = await users.findOneAndUpdate(
        { email: email }, // Find by email (primary key for OAuth)
        {
            $set: updateData,
            $setOnInsert: {
                createdAt: new Date(),
                pathology: null,
                surgeryDate: null,
                recoveryProgress: null,
            }
        },
        {
            upsert: true,
            returnDocument: 'after'
        }
    );

    if (!result) {
        console.error('[POST /api/user] ❌ Failed to create/update user - upsert returned null');
        return NextResponse.json({ error: "Failed to save user" }, { status: 500 });
    }

    console.log('[POST /api/user] ✅ User saved/updated successfully');
    console.log('[POST /api/user] ✅ User _id:', result._id.toString());
    console.log('[POST /api/user] ✅ User email:', result.email);
    console.log('[POST /api/user] ========== SUCCESS - RETURNING USER DATA ==========');

    // Return ALL user data from database
    const responseData: any = {
        ...result,  // Spread all fields from database
        _id: result._id.toString()  // Override _id with string version
    };

    // Ensure provider field is included
    if (!responseData.provider && result.provider) {
        responseData.provider = result.provider;
    }

    // Add uid field ONLY for Firebase users
    if (result.uid) {
        responseData.uid = result.uid;
    }

    console.log('[POST /api/user] Returning user with fields:', Object.keys(responseData).sort().join(', '));

    return NextResponse.json(responseData, { status: 200 });
}

export { GET, POST };