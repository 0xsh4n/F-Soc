import { Schema, model, InferSchemaType, Types } from 'mongoose';

const itemSchema = new Schema(
  {
    questionId: { type: Schema.Types.ObjectId, ref: 'Question', required: true },
    category: String,
    difficulty: Number,
    type: String,

    // Answer state
    answered: { type: Boolean, default: false },
    skipped: { type: Boolean, default: false },
    response: { type: Schema.Types.Mixed, default: null }, // string[] | string
    correct: { type: Boolean, default: false },
    score: { type: Number, default: 0 }, // 0..1
    timeSeconds: { type: Number, default: 0 },
    aiEvaluation: { type: Schema.Types.Mixed, default: null },
  },
  { _id: false },
);

const assessmentSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true, index: true }, // YYYY-MM-DD
    status: { type: String, default: 'ready' }, // ready | in-progress | completed
    items: { type: [itemSchema], default: [] },

    startedAt: { type: Date },
    completedAt: { type: Date },
    totalTimeSeconds: { type: Number, default: 0 },
    scorePercent: { type: Number, default: 0 },
    correctCount: { type: Number, default: 0 },
    aiSummary: { type: String, default: '' },
    source: { type: String, default: 'local' }, // local | ai
  },
  { timestamps: true },
);

assessmentSchema.index({ userId: 1, date: 1 });

export type AssessmentDoc = InferSchemaType<typeof assessmentSchema> & { _id: Types.ObjectId };
export const Assessment = model('Assessment', assessmentSchema);
