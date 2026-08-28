import { Schema, model, InferSchemaType, Types } from 'mongoose';

const skillSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    category: { type: String, required: true },
    answered: { type: Number, default: 0 },
    correct: { type: Number, default: 0 },
    scoreSum: { type: Number, default: 0 }, // sum of per-question 0..1 scores
    totalTimeSeconds: { type: Number, default: 0 },
    // Exponential moving average of correctness for recency-weighting
    ema: { type: Number, default: 0.5 },
  },
  { timestamps: true },
);

skillSchema.index({ userId: 1, category: 1 }, { unique: true });

export type SkillDoc = InferSchemaType<typeof skillSchema> & { _id: Types.ObjectId };
export const SkillProfile = model('SkillProfile', skillSchema);
