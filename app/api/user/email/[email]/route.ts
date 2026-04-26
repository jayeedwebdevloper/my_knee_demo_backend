import { getCollections } from "@/lib/db/collections";
import { NextRequest, NextResponse } from "next/server";

// find user via email:string
async function GET(request: NextRequest, { params }: { params: Promise<{ email: string }> }) {
    const { users } = await getCollections();
    const { email } = await params;

    const user = await users.findOne({ email: email });

    if (!user) {
        return NextResponse.json({ message: "User not found" }, { status: 404 });
    }

    return NextResponse.json(user, { status: 200 });
}

export { GET };