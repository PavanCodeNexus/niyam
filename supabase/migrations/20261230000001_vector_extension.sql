-- Enable pgvector extension for embedding similarity search
CREATE EXTENSION IF NOT EXISTS vector;

-- Comments for documentation
COMMENT ON EXTENSION vector IS 'pgvector extension for vector similarity search';
