import { Queue } from "bullmq";
import { createRedisConnection } from "../config/redis.js";

export const analysisQueue = new Queue(
    "codeguard-analysis",
    {
        connection: createRedisConnection(),

        defaultJobOptions: {
            attempts: 3,

            backoff: {
                type: "exponential",
                delay: 1000
            },

            removeOnComplete: 100,
            removeOnFail: 100
        }
    }
);