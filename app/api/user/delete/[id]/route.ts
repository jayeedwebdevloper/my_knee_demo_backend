import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getCollections } from "@/lib/db/collections";
import { S3Client, DeleteObjectCommand } from "@aws-sdk/client-s3";

const s3Client = new S3Client({
    region: "auto",
    endpoint: process.env.R2_ENDPOINT!,
    credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID!,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
    },
});

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;

        console.log('[DELETE /api/user/delete/:id] Request to delete user:', id);

        // Validate ObjectId format
        if (!ObjectId.isValid(id)) {
            return NextResponse.json(
                { error: "Invalid user ID format" },
                { status: 400 }
            );
        }

        const { users } = await getCollections();

        // First, get the user to check if they have a profile picture
        const user = await users.findOne({ _id: new ObjectId(id) });

        if (!user) {
            return NextResponse.json(
                { error: "User not found" },
                { status: 404 }
            );
        }

        console.log('[DELETE /api/user/delete/:id] User found:', user.email);

        // Delete profile picture from R2 if exists and is not a Google profile picture
        if (user.picture && typeof user.picture === 'string') {
            // Check if it's a Cloudflare R2 hosted image (not Google profile picture)
            const r2PublicUrl = process.env.R2_PUBLIC_URL;

            if (r2PublicUrl && user.picture.startsWith(r2PublicUrl)) {
                try {
                    // Extract the key from the URL
                    // Format: https://pub-xxx.r2.dev/users/12345-profile.jpg
                    // Key: users/12345-profile.jpg
                    const key = user.picture.replace(`${r2PublicUrl}/`, '');

                    console.log('[DELETE /api/user/delete/:id] Deleting profile picture from R2:', key);

                    const deleteCommand = new DeleteObjectCommand({
                        Bucket: process.env.R2_BUCKET_NAME!,
                        Key: key,
                    });

                    await s3Client.send(deleteCommand);
                    console.log('[DELETE /api/user/delete/:id] ✅ Profile picture deleted from R2');
                } catch (r2Error) {
                    // Log error but don't fail user deletion
                    console.error('[DELETE /api/user/delete/:id] ⚠️ Failed to delete profile picture from R2:', r2Error);
                    console.log('[DELETE /api/user/delete/:id] Continuing with user deletion...');
                }
            } else {
                console.log('[DELETE /api/user/delete/:id] Profile picture is external (Google) - skipping R2 deletion');
            }
        } else {
            console.log('[DELETE /api/user/delete/:id] No profile picture to delete');
        }

        // Delete the user from MongoDB
        const result = await users.deleteOne({ _id: new ObjectId(id) });

        if (result.deletedCount === 0) {
            return NextResponse.json(
                { error: "User not found" },
                { status: 404 }
            );
        }

        console.log('[DELETE /api/user/delete/:id] ✅ User deleted successfully');

        // CASCADE DELETE: Remove user's recovery progress
        try {
            const { recoveryProgress } = await getCollections();
            const progressDeleteResult = await recoveryProgress.deleteMany({
                userId: new ObjectId(id)
            });
            console.log('[DELETE /api/user/delete/:id] ✅ Deleted', progressDeleteResult.deletedCount, 'recovery progress records');
        } catch (progressError) {
            // Log error but don't fail user deletion
            console.error('[DELETE /api/user/delete/:id] ⚠️ Failed to delete recovery progress:', progressError);
        }
        return NextResponse.json(
            {
                message: "User deleted successfully",
                deletedCount: result.deletedCount,
                pictureDeleted: user.picture && user.picture.startsWith(process.env.R2_PUBLIC_URL || '')
            },
            { status: 200 }
        );
    } catch (error) {
        console.error('[DELETE /api/user/delete/:id] ❌ Error:', error);
        return NextResponse.json(
            { error: "Failed to delete user" },
            { status: 500 }
        );
    }
}
