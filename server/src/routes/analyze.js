
import express from "express";
import multer from "multer";
import path from "node:path";
import mongoose from "mongoose";

import { analysisQueue } from "../queue/analysisQueue.js";
import { normalize } from "../engine/normalize.js";
import Analysis from "../models/Analysis.js";

const router = express.Router();

const allowedExtensions = new Set([
    ".cpp",
    ".cc",
    ".cxx",
    ".hpp",
    ".h"
]);

// Multer configuration
const upload = multer({
    storage: multer.memoryStorage(),

    limits: {
        fileSize: 16 * 1024,
        files: 60,
        fields: 4,
        fieldSize: 16*1024,
    },

    fileFilter: (req, file, cb) => {
        const extension = path.extname(
            file.originalname
        ).toLowerCase();

        if (!allowedExtensions.has(extension)) {
            const error = new Error(
                "Only C++ source files are supported"
            );

            error.status = 400;

            return cb(error);
        }

        cb(null, true);
    }
});

// POST /api/analyze
// Validate submissions and add job to queue

router.post(
    "/",
    upload.array("files", 60),

    async (req, res, next) => {
        try {
            if (!req.files || req.files.length < 2) {
                return res.status(400).json({
                    success: false,
                    message: "Upload at least two files"
                });
            }

            const k = Number(req.body.k ?? 5);
            const w = Number(req.body.w ?? 4);
            const threshold = Number(
                req.body.threshold ?? 75
            );

            // Validate detection parameters
            if (
                !Number.isInteger(k) ||
                k < 2 || k > 20 ||
                !Number.isInteger(w) ||
                w < 1 || w > 20 ||
                !Number.isFinite(threshold) ||
                threshold < 0 || threshold > 100
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid detection parameters"
                });
            }

            // Convert uploaded files into source objects
            const files = req.files.map((file, index) => ({
                id: index + 1,
                name: file.originalname,
                source: file.buffer.toString("utf8"),
                size: file.size
            }));

            // Validate source files
            for (const file of files) {
                if (
                    !file.source.trim() ||
                    file.source.includes("\0")
                ) {
                    return res.status(400).json({
                        success: false,
                        message: `Invalid file: ${file.name}`
                    });
                }

                if (normalize(file.source).length > 1500) {
                    return res.status(400).json({
                        success: false,
                        message: `${file.name} exceeds 1500 tokens`
                    });
                }
            }
            
            const baseCode = req.body.baseCode ?? "";

            if (
                typeof baseCode !== "string" ||
                Buffer.byteLength(baseCode, "utf8") > 16 * 1024 ||
                baseCode.includes("\0")
            ) {
                return res.status(400).json({
                success: false,
                message: "Invalid base code"
                });
            }

            // Generate unique MongoDB analysis ID
            const analysisId =
                new mongoose.Types.ObjectId().toString();

            // Add analysis job to BullMQ
            await analysisQueue.add(
                "analyze-submissions",
                {
                    analysisId,
                    files,
                    settings: {
                        k,
                        w,
                        threshold,
                        baseCode
                    }
                },
                {
                    jobId: `analysis-${analysisId}`
                }
            );

            console.log(`Analysis queued: ${analysisId}`);

            // Return immediately without waiting for analysis
            return res.status(202).json({
                success: true,
                jobId: analysisId,
                status: "queued"
            });

        } catch (error) {
            next(error);
        }
    }
);


// GET /api/analyze
// Retrieve analysis history

router.get("/", async (req, res, next) => {
    try {
        const analyses = await Analysis.find()
            .select("result.summary result.settings createdAt")
            .sort({ createdAt: -1 })
            .limit(50)
            .lean();

        const history = analyses.map(analysis => ({
            jobId: analysis._id.toString(),
            createdAt: analysis.createdAt,
            summary: analysis.result.summary,
            settings: analysis.result.settings
        }));

        return res.json({
            success: true,
            history
        });

    } catch (error) {
        next(error);
    }
});


// GET /api/analyze/:jobId/status
// Check job status and progress

router.get("/:jobId/status", async (req, res, next) => {
    try {
        const { jobId } = req.params;

        if (!/^[a-fA-F0-9]{24}$/.test(jobId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid analysis ID"
            });
        }

        // Check MongoDB for completed analysis
        const analysis = await Analysis.exists({
            _id: jobId
        });

        if (analysis) {
            return res.json({
                jobId,
                status: "done",
                progress: 100
            });
        }

        // Check Redis for pending or active job
        const job = await analysisQueue.getJob(
            `analysis-${jobId}`
        );

        if (!job) {
            return res.status(404).json({
                success: false,
                message: "Job not found"
            });
        }

        const state = await job.getState();

        let status = "queued";

        if (state === "active") {
            status = "processing";
        }

        if (state === "failed") {
            status = "failed";
        }

        if (state === "completed") {
            status = "done";
        }

        return res.json({
            jobId,
            status,
            progress:
                typeof job.progress === "number"
                    ? job.progress
                    : 0
        });

    } catch (error) {
        next(error);
    }
});


// GET /api/analyze/:jobId
// Retrieve completed analysis from MongoDB

router.get("/:jobId", async (req, res, next) => {
    try {
        const { jobId } = req.params;

        if (!/^[a-fA-F0-9]{24}$/.test(jobId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid analysis ID"
            });
        }

        const analysis = await Analysis
            .findById(jobId)
            .lean();

        if (!analysis) {
            return res.status(404).json({
                success: false,
                message: "Analysis not found"
            });
        }

        return res.json({
            success: true,
            jobId: analysis._id.toString(),
            ...analysis.result,
            createdAt: analysis.createdAt
        });

    } catch (error) {
        next(error);
    }
});

export default router;
