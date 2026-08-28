import { Schema, model, InferSchemaType, Types } from 'mongoose';

const newsSchema = new Schema(
  {
    title: { type: String, required: true },
    source: { type: String, required: true },
    publishedAt: { type: Date, required: true, index: true },
    cve: { type: String, default: '' },
    severity: { type: String, default: '' },
    technology: { type: String, default: '' },
    why: { type: String, default: '' },
    detection: { type: String, default: '' },
    mitigation: { type: String, default: '' },
    relevance: { type: String, default: '' },
    link: { type: String, required: true, unique: true },
    fetchedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

export type NewsDoc = InferSchemaType<typeof newsSchema> & { _id: Types.ObjectId };
export const NewsItem = model('NewsItem', newsSchema);
