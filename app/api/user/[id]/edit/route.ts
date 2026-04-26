import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getCollections } from "@/lib/db/collections";

export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;

        console.log('[PATCH /api/user/:id/edit] Request for userId:', id);

        // Validate ObjectId format
        if (!ObjectId.isValid(id)) {
            console.error('[PATCH /api/user/:id/edit] Invalid ObjectId:', id);
            return NextResponse.json(
                { error: "Invalid user ID format" },
                { status: 400 }
            );
        }

        const body = await request.json();
        console.log('[PATCH /api/user/:id/edit] Update data fields:', Object.keys(body));

        // Check if body has data
        if (!body || Object.keys(body).length === 0) {
            return NextResponse.json(
                { error: "No data provided to update" },
                { status: 400 }
            );
        }

        // Remove _id from update data if present (to prevent _id modification)
        const updateData = { ...body };
        delete updateData._id;

        const { users } = await getCollections();

        // If email is being updated, check for duplicates
        // NOTE: This check is ONLY for manual profile edits, NOT for OAuth
        // OAuth users should use POST /api/user which has upsert behavior
        if (updateData.email) {
            console.log('[PATCH /api/user/:id/edit] ⚠️ Email field present in update data');

            const currentUser = await users.findOne({ _id: new ObjectId(id) });

            if (!currentUser) {
                console.error('[PATCH /api/user/:id/edit] ❌ Current user not found');
            } else {
                console.log('[PATCH /api/user/:id/edit] Current user email:', currentUser.email);
                console.log('[PATCH /api/user/:id/edit] New email in request:', updateData.email);
            }

            // Only check if email is actually changing
            if (currentUser && currentUser.email !== updateData.email) {
                console.log('[PATCH /api/user/:id/edit] 🔄 Email CHANGE detected:', currentUser.email, '→', updateData.email);

                const existingUser = await users.findOne({
                    email: updateData.email,
                    _id: { $ne: new ObjectId(id) } // Exclude current user
                });

                if (existingUser) {
                    console.error('[PATCH /api/user/:id/edit] ❌❌❌ DUPLICATE EMAIL ERROR ❌❌❌');
                    console.error('[PATCH /api/user/:id/edit] ❌ Email already taken by user:', existingUser._id.toString());
                    console.error('[PATCH /api/user/:id/edit] ❌ THIS ERROR SHOULD NOT HAPPEN FOR OAUTH!');
                    console.error('[PATCH /api/user/:id/edit] ❌ OAuth should use POST /api/user, not PATCH /api/user/:id/edit');
                    return NextResponse.json(
                        { error: "User with this email already exists" },
                        { status: 409 }
                    );
                }

                console.log('[PATCH /api/user/:id/edit] ✅ New email is available - proceeding with update');
            } else {
                console.log('[PATCH /api/user/:id/edit] ℹ️ Email not changing (same as current) - no duplicate check needed');
            }
        }

        // Update only the fields that are provided using $set
        const result = await users.updateOne(
            { _id: new ObjectId(id) },
            {
                $set: updateData,
                $currentDate: { updatedAt: true } // Add/update timestamp
            }
        );

        if (result.matchedCount === 0) {
            console.error('[PATCH /api/user/:id/edit] User not found:', id);
            return NextResponse.json(
                { error: "User not found" },
                { status: 404 }
            );
        }

        console.log('[PATCH /api/user/:id/edit] User updated, modifiedCount:', result.modifiedCount);

        // Fetch and return the updated user
        const updatedUser = await users.findOne({ _id: new ObjectId(id) });

        return NextResponse.json(
            {
                message: "User updated successfully",
                modifiedCount: result.modifiedCount,
                user: updatedUser
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error updating user:", error);
        return NextResponse.json(
            { error: "Failed to update user" },
            { status: 500 }
        );
    }
}

export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    // Alias PUT to PATCH for full REST support
    return PATCH(request, { params });
}
