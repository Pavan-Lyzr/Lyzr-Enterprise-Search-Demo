from pymongo import MongoClient
from pymongo.database import Database
import os
from dotenv import load_dotenv

load_dotenv()

MONGODB_URI = os.getenv("MONGODB_URI")
MONGODB_DB_NAME = os.getenv("MONGODB_DB_NAME", "lyzr-enterprise")

if not MONGODB_URI:
    raise ValueError("MONGODB_URI environment variable is not set")

# Global client instance
_client: MongoClient | None = None
_db: Database | None = None


def get_database() -> Database:
    """Get MongoDB database connection (singleton pattern)"""
    global _client, _db
    
    if _db is not None:
        return _db
    
    try:
        _client = MongoClient(MONGODB_URI)
        # Use the database name from environment or default
        _db = _client[MONGODB_DB_NAME]
        # Test connection
        _client.admin.command('ping')
        print(f"✓ MongoDB connected successfully to database: {MONGODB_DB_NAME}")
        return _db
    except Exception as e:
        print(f"✗ MongoDB connection failed: {e}")
        raise


def close_connection():
    """Close MongoDB connection"""
    global _client, _db
    if _client:
        _client.close()
        _client = None
        _db = None

