import { Schema, model, InferSchemaType, Types } from 'mongoose';

const userSchema = new Schema(
  {
    employeeId: { type: String, required: true, unique: true, trim: true, index: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    name: { type: String, required: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, default: 'vapt-engineer' },
    isAdmin: { type: Boolean, default: false },

    // Progress / gamification
    streak: { type: Number, default: 0 },
    bestStreak: { type: Number, default: 0 },
    lastAssessmentDate: { type: String, default: '' }, // YYYY-MM-DD

    experienceLevel: { type: Number, default: 3, min: 1, max: 6 },
    lastLoginAt: { type: Date },
  },
  { timestamps: true },
);

export type UserDoc = InferSchemaType<typeof userSchema> & { _id: Types.ObjectId };
export const User = model('User', userSchema);
