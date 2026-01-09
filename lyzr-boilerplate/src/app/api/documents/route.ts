import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Document from '@/models/Document';

interface DocumentQuery {
  is_deleted: boolean;
  org_id?: string;
  source?: string;
  doc_type?: string;
}

export async function GET(request: NextRequest) {
  try {
    await connectDB();
    
    const searchParams = request.nextUrl.searchParams;
    const org_id = searchParams.get('org_id');
    const source = searchParams.get('source');
    const doc_type = searchParams.get('doc_type');
    const limit = parseInt(searchParams.get('limit') || '100');
    const skip = parseInt(searchParams.get('skip') || '0');
    
    const query: DocumentQuery = { is_deleted: false };
    
    if (org_id) query.org_id = org_id;
    if (source) query.source = source;
    if (doc_type) query.doc_type = doc_type;
    
    const documents = await Document.find(query)
      .limit(limit)
      .skip(skip)
      .sort({ indexed_at: -1 })
      .lean();
    
    const total = await Document.countDocuments(query);
    
    return NextResponse.json({
      success: true,
      data: documents,
      total,
      limit,
      skip,
    });
  } catch (error: unknown) {
    console.error('Error fetching documents:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
    return NextResponse.json(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await connectDB();
    
    const body = await request.json();
    const document = await Document.create(body);
    
    return NextResponse.json({
      success: true,
      data: document,
    }, { status: 201 });
  } catch (error: unknown) {
    console.error('Error creating document:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
    return NextResponse.json(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}

