import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/db/firebase/auth';
import { uploadUserPhoto } from '@/lib/db/firebase/user';

export async function POST(req: NextRequest) {
    try {
        const user = await getAuthUser(req);
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const formData = await req.formData();
        const file = formData.get('photo');
        if (!file || !(file instanceof Blob)) {
            return NextResponse.json({ error: 'No photo uploaded' }, { status: 400 });
        }

        // Upload photo and update user profile
        const photoUrl = await uploadUserPhoto(user.uid, file);

        return NextResponse.json({ success: true, photoUrl });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Upload failed';
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
