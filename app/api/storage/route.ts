import { getCollections } from "@/lib/db/collections";
import clientPromise from "@/lib/db/db";
import { NextResponse } from "next/server";

export async function GET() {
    try {
        const client = await clientPromise;
        const db = client.db(process.env.DB_NAME);

        // Get database stats
        const stats = await db.stats();

        // Get collection stats
        const { pathology, users } = await getCollections();
        const pathologyCount = await pathology.countDocuments();
        const usersCount = await users.countDocuments();

        // Convert bytes to MB/GB
        const dataSize = stats.dataSize;
        const storageSize = stats.storageSize;
        const indexSize = stats.indexSize;
        const totalUsedSize = storageSize + indexSize;

        // MongoDB Atlas Free Tier M0 cluster limit is 512 MB
        // For paid tiers, you can set this based on your cluster configuration
        const clusterLimitBytes = 512 * 1024 * 1024; // 512 MB for free tier
        const remainingBytes = clusterLimitBytes - totalUsedSize;
        const usagePercentage = Math.min((totalUsedSize / clusterLimitBytes) * 100, 100);

        // Format sizes
        const formatBytes = (bytes: number) => {
            if (bytes === 0) return '0 Bytes';
            const k = 1024;
            const sizes = ['Bytes', 'KB', 'MB', 'GB'];
            const i = Math.floor(Math.log(bytes) / Math.log(k));
            return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
        };

        return NextResponse.json({
            dataSize: formatBytes(dataSize),
            dataSizeBytes: dataSize,
            storageSize: formatBytes(storageSize),
            storageSizeBytes: storageSize,
            indexSize: formatBytes(indexSize),
            indexSizeBytes: indexSize,
            totalUsedSize: formatBytes(totalUsedSize),
            totalUsedSizeBytes: totalUsedSize,
            clusterLimit: formatBytes(clusterLimitBytes),
            clusterLimitBytes: clusterLimitBytes,
            remainingStorage: formatBytes(remainingBytes),
            remainingStorageBytes: remainingBytes,
            usagePercentage: parseFloat(usagePercentage.toFixed(2)),
            collections: stats.collections,
            documents: stats.objects,
            pathologyCount,
            usersCount,
            avgObjSize: formatBytes(stats.avgObjSize || 0),
            dbName: stats.db
        });
    } catch (error) {
        console.error('Error fetching storage stats:', error);
        return NextResponse.json({
            error: "Failed to fetch storage stats",
            details: error instanceof Error ? error.message : 'Unknown error'
        }, { status: 500 });
    }
}
