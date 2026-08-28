import { Schema, model, InferSchemaType, Types } from 'mongoose';

const settingsSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    role: { type: String, default: 'vapt-engineer' },
    experienceLevel: { type: Number, default: 3, min: 1, max: 6 },
    dailyQuestionCount: { type: Number, default: 20, min: 10, max: 30 },
    preferredCategories: { type: [String], default: [] },
    difficultyBias: { type: Number, default: 0 }, // -1..1
    theme: { type: String, default: 'fsoc-dark' },
    autoStart: { type: Boolean, default: false },
    assessmentTime: { type: String, default: '07:30' },
    roleWeights: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);

export type SettingsDoc = InferSchemaType<typeof settingsSchema> & { _id: Types.ObjectId };
export const Settings = model('Settings', settingsSchema);
