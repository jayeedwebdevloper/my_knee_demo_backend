import { getCollections } from "@/lib/db/collections";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
    try {
        const { aboutApp } = await getCollections();
        const aboutData = await aboutApp.findOne({});
        return NextResponse.json(aboutData?.links || []);
    } catch (error) {
        console.error('Error fetching app links:', error);
        return NextResponse.json({ error: "Failed to fetch app links" }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
    try {
        const { aboutApp } = await getCollections();
        const data = await request.json();

        if (!data.platform || !data.url) {
            return NextResponse.json({
                error: "Platform and URL are required"
            }, { status: 400 });
        }

        const newLink = {
            id: Date.now().toString(),
            platform: data.platform,
            url: data.url
        };

        await aboutApp.updateOne(
            {},
            { $push: { links: newLink } } as any,
            { upsert: true }
        );

        return NextResponse.json(newLink, { status: 201 });
    } catch (error) {
        console.error('Error creating app link:', error);
        return NextResponse.json({ error: "Failed to create app link" }, { status: 500 });
    }
}
