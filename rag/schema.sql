-- 1. Enable vector extension in Supabase
create extension if not exists vector;

-- 2. Drop incomplete table if it already exists
drop table if exists document_chunks cascade;

-- 3. Table for storing document chunks, normalized content, embeddings, keywords, sentiment, and metadata
create table document_chunks (
  id uuid primary key default gen_random_uuid(),
  document_name text not null,
  content text not null,                   -- Original formatted text for human display
  content_normalized text not null,        -- Lowercased text for vector embeddings & AI search
  keywords text[] default '{}',
  sentiment jsonb default '{"label": "neutral", "score": 0.0}'::jsonb,
  token_count int default 0,
  embedding vector(384),
  metadata jsonb default '{}'::jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. Enable Row Level Security (RLS) & add policies so API key can insert/read
alter table document_chunks enable row level security;

create policy "Allow anon and service select" on document_chunks for select using (true);
create policy "Allow anon and service insert" on document_chunks for insert with check (true);
create policy "Allow anon and service delete" on document_chunks for delete using (true);

-- 5. Index for fast cosine similarity vector search
create index if not exists document_chunks_embedding_idx 
on document_chunks using ivfflat (embedding vector_cosine_ops)
with (lists = 100);

-- 6. Drop existing function if return signature changed, then create function
drop function if exists match_document_chunks(vector, float, int) cascade;
drop function if exists match_document_chunks(vector, double precision, integer) cascade;
drop function if exists match_document_chunks cascade;

create or replace function match_document_chunks (
  query_embedding vector(384),
  match_threshold float default 0.05,
  match_count int default 5
)
returns table (
  id uuid,
  document_name text,
  content text,
  content_normalized text,
  keywords text[],
  sentiment jsonb,
  similarity float
)
language sql stable
as $$
  select
    document_chunks.id,
    document_chunks.document_name,
    document_chunks.content,
    document_chunks.content_normalized,
    document_chunks.keywords,
    document_chunks.sentiment,
    1 - (document_chunks.embedding <=> query_embedding) as similarity
  from document_chunks
  where 1 - (document_chunks.embedding <=> query_embedding) > match_threshold
  order by similarity desc
  limit match_count;
$$;

