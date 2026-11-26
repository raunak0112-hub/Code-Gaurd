
import mongoose from "mongoose";

const analysisSchema = new mongoose.Schema(
    {
        result: {
            type: mongoose.Schema.Types.Mixed,
            required: true
        }
    },
    {
        timestamps: true
    }
);

const Analysis = mongoose.model(
    "Analysis",
    analysisSchema
);

export default Analysis;
