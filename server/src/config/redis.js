import IORedis from "ioredis";
import dotenv from "dotenv";

dotenv.config();

export function createRedisConnection(isWorker = false) {
    return new IORedis(
        process.env.REDIS_URL ||
        "redis://127.0.0.1:6379",
        {
            maxRetriesPerRequest: isWorker ? null : 1
        }
    );
}