import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import analyzeRouter from "./routes/analyze.js";
import { connectDB } from "./config/db.js";
dotenv.config();

const app = express();

app.use(cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173"
}));

app.use(express.json());

app.get("/", (req, res) => {
    res.json({
        message: "CodeGuard API is running"
    });
});

app.get("/api/health", (req, res) => {
    res.json({
        status: "ok",
        service: "CodeGuard"
    });
});

app.use("/api/analyze", analyzeRouter);

// Global error handler
app.use((err, req, res, next) => {
    console.error(err.message);

    const status = err.code === "LIMIT_FILE_SIZE"
        ? 413
        : err.name === "MulterError"
            ? 400
            : err.status || 500;

    res.status(status).json({
        success: false,
        message: status === 500
            ? "Internal server error"
            : err.message
    });
});

const PORT = process.env.PORT || 5000;
await connectDB();
app.listen(PORT, "127.0.0.1", () => {
    console.log(
        `CodeGuard server running on http://localhost:${PORT}`
    );
});
