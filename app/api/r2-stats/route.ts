import { NextResponse } from "next/server";
import { S3Client, ListObjectsV2Command } from "@aws-sdk/client-s3";

const s3Client = new S3Client({
    region: "auto",
    endpoint: process.env.R2_ENDPOINT!,
    credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID!,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
    },
});

function formatBytes(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export async function GET() {
    try {
        let totalSize = 0;
        let objectCount = 0;
        let continuationToken: string | undefined = undefined;

        // List all objects and calculate total size
        do {
            const command = new ListObjectsV2Command({
                Bucket: process.env.R2_BUCKET_NAME!,
                ContinuationToken: continuationToken,
            });

            const response: any = await s3Client.send(command);

            if (response.Contents) {
                for (const object of response.Contents) {
                    totalSize += object.Size || 0;
                    objectCount++;
                }
            }

            continuationToken = response.NextContinuationToken;
        } while (continuationToken);

        // Cloudflare R2 free tier: 10 GB storage
        // You can adjust this based on your plan
        const storageLimitBytes = 10 * 1024 * 1024 * 1024; // 10 GB in bytes
        const remainingBytes = storageLimitBytes - totalSize;
        const usagePercentage = (totalSize / storageLimitBytes) * 100;

        return NextResponse.json({
            totalSize: formatBytes(totalSize),
            totalSizeBytes: totalSize,
            storageLimit: formatBytes(storageLimitBytes),
            storageLimitBytes: storageLimitBytes,
            remainingStorage: formatBytes(remainingBytes),
            remainingStorageBytes: remainingBytes,
            usagePercentage: Math.min(Math.round(usagePercentage * 100) / 100, 100),
            objectCount: objectCount,
        });
    } catch (error) {
        console.error('R2 stats error:', error);
        return NextResponse.json({
            error: 'Failed to fetch R2 storage stats',
            details: error instanceof Error ? error.message : 'Unknown error'
        }, { status: 500 });
    }
}
