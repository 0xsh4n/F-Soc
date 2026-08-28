import { Schema, model, InferSchemaType, Types } from 'mongoose';

const optionSchema = new Schema(
  { id: String, text: String },
  { _id: false },
);

const questionSchema = new Schema(
  {
    category: { type: String, required: true, index: true },
    subcategory: { type: String, default: '' },
    difficulty: { type: Number, required: true, min: 1, max: 6, index: true },
    type: { type: String, required: true }, // QuestionType

    prompt: { type: String, required: true },
    codeBlock: { type: String, default: '' },
    codeLang: { type: String, default: '' },
    options: { type: [optionSchema], default: [] },

    // Answer / teaching payload
    correct: { type: [String], default: [] }, // option ids OR accepted keywords
    explanation: { type: String, required: true },
    mitigation: { type: String, default: '' },
    realWorld: { type: String, default: '' },
    cwe: { type: String, default: '' },
    owasp: { type: String, default: '' },

    tags: { type: [String], default: [], index: true },
    source: { type: String, default: 'F-SOC' },
    aiGenerated: { type: Boolean, default: false, index: true },

    // Content-hash for duplicate detection
    hash: { type: String, index: true },

    favorite: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false, index: true },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', default: null }, // null = global bank
  },
  { timestamps: true },
);

questionSchema.index({ category: 1, difficulty: 1, disabled: 1 });

export type QuestionDoc = InferSchemaType<typeof questionSchema> & { _id: Types.ObjectId };
export const Question = model('Question', questionSchema);
