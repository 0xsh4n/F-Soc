import { Schema, model, InferSchemaType, Types } from 'mongoose';

/** Telemetry for AI calls — success/failure, latency, model. */
const aiRequestSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    operation: { type: String, required: true }, // generateQuestions | analyzeAnswer | ...
    model: { type: String, default: '' },
    ok: { type: Boolean, default: false },
    fallbackUsed: { type: Boolean, default: false },
    latencyMs: { type: Number, default: 0 },
    error: { type: String, default: '' },
    at: { type: Date, default: Date.now, index: true },
  },
  { versionKey: false },
);

export type AIRequestDoc = InferSchemaType<typeof aiRequestSchema> & { _id: Types.ObjectId };
export const AIRequest = model('AIRequest', aiRequestSchema);
