import connectDB from './db';
import Document, { IDocument } from '@/models/Document';

export async function getDocuments(filters: {
  org_id?: string;
  source?: string;
  doc_type?: string;
  limit?: number;
  skip?: number;
}) {
  await connectDB();
  
  const query: {
    is_deleted: boolean;
    org_id?: string;
    source?: string;
    doc_type?: string;
  } = { is_deleted: false };
  
  if (filters.org_id) query.org_id = filters.org_id;
  if (filters.source) query.source = filters.source;
  if (filters.doc_type) query.doc_type = filters.doc_type;
  
  const documents = await Document.find(query)
    .limit(filters.limit || 100)
    .skip(filters.skip || 0)
    .sort({ indexed_at: -1 })
    .lean();
  
  const total = await Document.countDocuments(query);
  
  return { documents, total };
}

export async function createDocument(data: Partial<IDocument>) {
  await connectDB();
  return await Document.create(data);
}

