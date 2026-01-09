import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Document from '@/models/Document';
import mongoose from 'mongoose';

// Protect this route in production - only allow in development
export async function GET() {
  // Only allow in development mode
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json(
      { error: 'This endpoint is not available in production' },
      { status: 403 }
    );
  }
  const testResults: Record<string, unknown> = {
    timestamp: new Date().toISOString(),
  };

  try {
    // Test 1: Check environment variable
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) {
      return NextResponse.json({
        success: false,
        error: 'MONGODB_URI environment variable is not set',
        testResults,
      }, { status: 500 });
    }

    // Mask password in connection string for logging
    const maskedUri = mongoUri.replace(/:[^:@]+@/, ':****@');
    testResults.connectionString = maskedUri;

    // Test 2: Try to connect
    console.log('Attempting to connect to MongoDB...');
    await connectDB();
    testResults.connection = 'success';
    console.log('✓ Database connection successful');

    // Test 3: Get connection info
    const connection = mongoose.connection;
    testResults.databaseName = connection.db?.databaseName || 'unknown';
    testResults.readyState = connection.readyState; // 0=disconnected, 1=connected, 2=connecting, 3=disconnecting

    // Test 4: List collections
    try {
      const collections = await connection.db?.listCollections().toArray();
      testResults.collections = collections?.map(c => c.name) || [];
    } catch (err) {
      testResults.collectionsError = err instanceof Error ? err.message : 'Unknown error';
    }

    // Test 5: Count documents
    try {
      const totalDocs = await Document.countDocuments();
      testResults.totalDocuments = totalDocs;
    } catch (err) {
      testResults.countError = err instanceof Error ? err.message : 'Unknown error';
    }

    // Test 6: Get sample documents
    try {
      const sampleDocs = await Document.find({ is_deleted: false })
        .limit(3)
        .select('title source doc_type created_at')
        .lean();
      testResults.sampleDocuments = sampleDocs;
    } catch (err) {
      testResults.sampleError = err instanceof Error ? err.message : 'Unknown error';
    }

    return NextResponse.json({
      success: true,
      message: 'Database connection test completed',
      testResults,
    });
  } catch (error: unknown) {
    console.error('Database connection test failed:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
    
    // Check if it's an authentication error
    if (errorMessage.includes('authentication failed') || errorMessage.includes('bad auth')) {
      testResults.error = 'Authentication failed - please check username and password';
      testResults.suggestion = 'Verify the MongoDB credentials in .env.local';
    } else {
      testResults.error = errorMessage;
    }
    
    return NextResponse.json(
      {
        success: false,
        error: errorMessage,
        message: 'Database connection test failed',
        testResults,
      },
      { status: 500 }
    );
  }
}

