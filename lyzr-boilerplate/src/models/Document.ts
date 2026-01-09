import mongoose, { Schema, Document as MongooseDocument } from 'mongoose';
import connectDB from '@/lib/db';

// Ensure database connection
connectDB().catch(console.error);

export interface IDocument extends MongooseDocument {
  schema_version?: string;
  connector_id?: string;
  org_id: string;
  source: string;
  remote_id: string;
  parent_id?: string;
  doc_type: string;
  title: string;
  content_blob: string;
  url?: string;
  author_id?: string;
  author_email?: string | null;
  author_name?: string;
  created_at: Date;
  updated_at: Date;
  indexed_at?: Date;
  permissions?: {
    allow: string[];
    deny: string[];
  };
  embedding_model?: string;
  embedding_updated_at?: Date;
  is_deleted: boolean;
  metadata?: Record<string, unknown>;
}

const DocumentSchema = new Schema<IDocument>(
  {
    schema_version: { type: String },
    connector_id: { type: String },
    org_id: { type: String, required: true, index: true },
    source: { type: String, required: true, index: true },
    remote_id: { type: String, required: true },
    parent_id: { type: String },
    doc_type: { type: String, required: true, index: true },
    title: { type: String, required: true },
    content_blob: { type: String, required: true },
    url: { type: String },
    author_id: { type: String, index: true },
    author_email: { type: String },
    author_name: { type: String },
    created_at: { type: Date, default: Date.now, index: true },
    updated_at: { type: Date, default: Date.now },
    indexed_at: { type: Date, index: true },
    permissions: {
      allow: [String],
      deny: [String],
    },
    embedding_model: { type: String },
    embedding_updated_at: { type: Date },
    is_deleted: { type: Boolean, default: false, index: true },
    metadata: { type: Schema.Types.Mixed },
  },
  {
    timestamps: false, // We handle timestamps manually
  }
);

// Create indexes
DocumentSchema.index({ org_id: 1, source: 1 });
DocumentSchema.index({ org_id: 1, is_deleted: 1 });
DocumentSchema.index({ connector_id: 1 });

export default mongoose.models.Document || mongoose.model<IDocument>('Document', DocumentSchema);

