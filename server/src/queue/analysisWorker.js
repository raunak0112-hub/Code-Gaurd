
import dotenv from "dotenv";
import { Worker } from "bullmq";
import { batchCompareWithBase } from "../services/batchCompareWithBase.js";
import { connectDB } from "../config/db.js";
import { createRedisConnection } from "../config/redis.js";
import Analysis from "../models/Analysis.js";

dotenv.config();

await connectDB();

const worker = new Worker(
    "codeguard-analysis",

    async (job) => {
        const { analysisId, files, settings } = job.data;

        console.log(`Processing job: ${job.id}`);

        await job.updateProgress(10);

        // Execute plagiarism detection engine
        const result = batchCompareWithBase(files, settings);

        await job.updateProgress(80);

        // Save results in MongoDB
        await Analysis.updateOne(
            { _id: analysisId },
            { $set: { result } },
            { upsert: true }
        );

        await job.updateProgress(100);

        return { analysisId };
    },

    {
        connection: createRedisConnection(true),
        concurrency: 1
    }
);

worker.on("completed", (job) => {
    console.log(`Job completed: ${job.id}`);
});

worker.on("failed", (job, error) => {
    console.error(
        `Job failed: ${job?.id}`,
        error.message
    );
});

worker.on("error", (error) => {
    console.error("Worker error:", error.message);
});

console.log("CodeGuard analysis worker started");

async function shutdown() {
    await worker.close();
    process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
