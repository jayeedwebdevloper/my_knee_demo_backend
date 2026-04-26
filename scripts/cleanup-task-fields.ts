/**
 * Migration Script: Remove safetyWarnings and materials from Task objects
 * 
 * This script removes the safetyWarnings and materials fields from individual tasks
 * since these fields should only exist at the Phase level, not at the Task level.
 * 
 * Run with: MONGODB_URI=your_uri DB_NAME=your_db npm run migrate:cleanup-tasks
 */

import { MongoClient } from "mongodb";
import * as fs from "fs";
import * as path from "path";

// Load environment variables from .env.local
function loadEnv() {
    const envFiles = [".env.local", ".env"];

    for (const envFile of envFiles) {
        const envPath = path.resolve(process.cwd(), envFile);
        if (fs.existsSync(envPath)) {
            console.log(`📄 Loading environment from ${envFile}`);
            const envContent = fs.readFileSync(envPath, "utf-8");
            envContent.split("\n").forEach(line => {
                const match = line.match(/^([^=:#]+)=(.*)$/);
                if (match) {
                    const key = match[1].trim();
                    const value = match[2].trim();
                    if (!process.env[key]) {
                        process.env[key] = value;
                    }
                }
            });
            break;
        }
    }
}

loadEnv();

async function cleanupTaskFields() {
    const uri = process.env.MONGO_URI;
    const dbName = process.env.DB_NAME;

    if (!uri || !dbName) {
        console.error("❌ Missing MONGODB_URI or DB_NAME environment variables");
        console.log("Make sure .env or .env.local exists with these variables");
        console.log(`Found MONGODB_URI: ${uri ? "✓" : "✗"}`);
        console.log(`Found DB_NAME: ${dbName ? "✓" : "✗"}`);
        process.exit(1);
    }

    const client = new MongoClient(uri);

    try {
        console.log("🔄 Starting task fields cleanup...");

        await client.connect();
        const db = client.db(dbName);
        const phasesCollection = db.collection("phases");

        // Find all phase programs
        const programs = await phasesCollection.find({}).toArray();

        console.log(`📊 Found ${programs.length} phase program(s) to process`);

        let totalTasksCleaned = 0;

        for (const program of programs) {
            let programModified = false;

            for (const phase of (program.phases || []) as any[]) {
                for (const task of (phase.tasks || []) as any[]) {
                    // Check if task has the old fields
                    if ('safetyWarnings' in task || 'materials' in task) {
                        // Remove these fields
                        delete task.safetyWarnings;
                        delete task.materials;
                        programModified = true;
                        totalTasksCleaned++;
                    }
                }
            }

            // Update the program if it was modified
            if (programModified) {
                await phasesCollection.updateOne(
                    { _id: program._id },
                    { $set: { phases: program.phases, updatedAt: new Date() } }
                );
                console.log(`✅ Updated program ${program._id} - cleaned tasks`);
            }
        }

        console.log(`\n✨ Cleanup complete!`);
        console.log(`📝 Total tasks cleaned: ${totalTasksCleaned}`);
        console.log(`📦 Programs updated: ${programs.filter((p: any) => p.phases?.some((ph: any) => ph.tasks?.some((t: any) => 'safetyWarnings' in t || 'materials' in t))).length}`);

    } catch (error) {
        console.error("❌ Error during cleanup:", error);
        throw error;
    } finally {
        await client.close();
        process.exit(0);
    }
}

// Run the migration
cleanupTaskFields();
