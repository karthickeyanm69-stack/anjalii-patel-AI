# type: ignore
# pyright: reportMissingImports=false

import os
import io
import re
import json
import bz2
import lzma
from typing import List, Optional, Tuple
import zipfile
import tarfile
import gzip
from collections import Counter

from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv

# Load environment variables
load_dotenv(dotenv_path=".env.local")
load_dotenv()

# Initialize FastAPI App
app = FastAPI(
    title="Anjalii Sentiment & Keyword RAG Server",
    description="Vector DB indexing, archive extraction, sentiment analysis, and search engine powered by Supabase",
    version="2.0.0"
)

# Enable CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Supabase Client
from supabase import create_client, Client
supabase_url = os.getenv("SUPABASE_URL") or os.getenv("VITE_SUPABASE_URL")
supabase_key = (
    os.getenv("SUPABASE_SERVICE_ROLE_KEY") or 
    os.getenv("SUPABASE_ANON_KEY") or 
    os.getenv("VITE_SUPABASE_ANON_KEY")
)

supabase: Optional[Client] = None
if supabase_url and supabase_key:
    try:
        supabase = create_client(supabase_url, supabase_key)
        print("[RAG Server] Connected to Supabase Vector Database!")
    except Exception as e:
        print(f"[RAG Server] Supabase initialization notice: {e}")
else:
    print("[RAG Server] Notice: Supabase keys not detected in .env. Running in local memory vector fallback mode.")

# Initialize SentenceTransformer Embedder with fallback
embedder = None
try:
    from sentence_transformers import SentenceTransformer
    embedder = SentenceTransformer("all-MiniLM-L6-v2")
    print("[RAG Server] Loaded embedding model 'all-MiniLM-L6-v2' successfully.")
except Exception as e:
    print(f"[RAG Server] SentenceTransformer fallback notice: {e}")
    class FallbackEmbedder:
        def embed(self, texts: List[str]):
            vecs = []
            import hashlib
            for t in texts:
                h = hashlib.sha256(t.encode('utf-8')).digest()
                floats = []
                for i in range(384):
                    b = h[i % len(h)]
                    floats.append(round((b / 255.0) - 0.5, 4))
                vecs.append(floats)
            return vecs
    embedder = FallbackEmbedder()

# Initialize Text Splitter
from langchain_text_splitters import RecursiveCharacterTextSplitter
text_splitter = RecursiveCharacterTextSplitter(chunk_size=500, chunk_overlap=50)

# Initialize Sentiment Analyzer (VADER)
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer
sentiment_analyzer = SentimentIntensityAnalyzer()

def analyze_sentiment(text: str) -> dict:
    scores = sentiment_analyzer.polarity_scores(text)
    compound = scores.get("compound", 0.0)
    if compound >= 0.05:
        label = "positive"
    elif compound <= -0.05:
        label = "negative"
    else:
        label = "neutral"
    return {"label": label, "score": round(compound, 3)}

def extract_keywords(text: str, top_n: int = 5) -> List[str]:
    words = re.findall(r'\b[a-zA-Z]{3,}\b', text.lower())
    stopwords = {
        'the', 'and', 'for', 'that', 'this', 'with', 'have', 'from', 'are', 'was',
        'were', 'will', 'been', 'has', 'had', 'more', 'about', 'some', 'into', 'them',
        'than', 'then', 'its', 'also', 'can', 'should', 'would', 'could', 'their',
        'which', 'there', 'what', 'when', 'where', 'who', 'how', 'all', 'any', 'both',
        'each', 'few', 'more', 'most', 'other', 'some', 'such', 'only', 'own', 'same',
        'so', 'than', 'too', 'very', 'just'
    }
    filtered = [w for w in words if w not in stopwords]
    counts = Counter(filtered)
    return [kw for kw, _ in counts.most_common(top_n)]

# Helper: Extract File Content
def parse_file_content(filename: str, content_bytes: bytes) -> str:
    ext = filename.lower().split('.')[-1]
    if ext == 'pdf':
        try:
            from pypdf import PdfReader
            reader = PdfReader(io.BytesIO(content_bytes))
            text = ""
            for page in reader.pages:
                text += (page.extract_text() or "") + "\n"
            return text.replace('\x00', '')
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to parse PDF '{filename}': {e}")
    elif ext in ['docx', 'doc']:
        try:
            import docx
            doc = docx.Document(io.BytesIO(content_bytes))
            full_text = [p.text for p in doc.paragraphs if p.text.strip()]
            for table in doc.tables:
                for row in table.rows:
                    full_text.append(" | ".join([cell.text.strip() for cell in row.cells if cell.text.strip()]))
            return "\n".join(full_text).replace('\x00', '')
        except Exception as e1:
            try:
                with zipfile.ZipFile(io.BytesIO(content_bytes)) as z:
                    xml_content = z.read('word/document.xml')
                    import xml.etree.ElementTree as ET
                    tree = ET.fromstring(xml_content)
                    texts = [elem.text for elem in tree.iter() if elem.tag.endswith('t') and elem.text]
                    return "\n".join(texts).replace('\x00', '')
            except Exception as e2:
                print(f"[RAG Ingest] DOCX parse warning for '{filename}': {e1} / {e2}")
                return content_bytes.decode('utf-8', errors='ignore').replace('\x00', '')
    else:
        # Default text parser for txt, md, json, csv, log, etc.
        try:
            return content_bytes.decode('utf-8', errors='ignore').replace('\x00', '')
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to decode text in '{filename}': {e}")

# Helper: Archive Decompressor & Extractor (.zip, .tar, .gz, .tgz, .tar.gz, .tar.bz2, .bz2, .xz, .7z, .rar)
def is_archive_file(filename: str) -> bool:
    fname = filename.lower()
    if fname.endswith('.docx') or fname.endswith('.xlsx') or fname.endswith('.pptx'):
        return False
    archive_exts = (
        '.zip', '.tar', '.gz', '.tgz', '.tar.gz', '.tar.bz2', 
        '.tbz2', '.tbz', '.bz2', '.tar.xz', '.txz', '.xz', '.7z', '.rar'
    )
    return any(fname.endswith(ext) for ext in archive_exts)

def _extract_archive_single_level(filename: str, content_bytes: bytes) -> List[Tuple[str, bytes]]:
    extracted: List[Tuple[str, bytes]] = []
    fname_lower = filename.lower()

    # 1. ZIP
    if fname_lower.endswith('.zip'):
        try:
            with zipfile.ZipFile(io.BytesIO(content_bytes)) as z:
                for member in z.infolist():
                    if member.is_dir():
                        continue
                    clean_name = os.path.basename(member.filename)
                    if '__MACOSX' in member.filename or clean_name.startswith('.') or clean_name.lower() == 'desktop.ini':
                        continue
                    sub_bytes = z.read(member.filename)
                    if clean_name and sub_bytes:
                        extracted.append((clean_name, sub_bytes))
        except Exception as e:
            print(f"[Archive Unpacker] ZIP error for '{filename}': {e}")

    # 2. TAR and compressed TAR variants (.tar, .tgz, .tar.gz, .tar.bz2, .tbz, .tbz2, .tar.xz, .txz)
    elif any(fname_lower.endswith(ext) for ext in ['.tar', '.tgz', '.tar.gz', '.tar.bz2', '.tbz', '.tbz2', '.tar.xz', '.txz']):
        try:
            with tarfile.open(fileobj=io.BytesIO(content_bytes)) as tar:
                for member in tar.getmembers():
                    if not member.isfile():
                        continue
                    clean_name = os.path.basename(member.name)
                    if clean_name.startswith('.') or clean_name.lower() == 'desktop.ini':
                        continue
                    fobj = tar.extractfile(member)
                    if fobj:
                        sub_bytes = fobj.read()
                        if sub_bytes:
                            extracted.append((clean_name, sub_bytes))
        except Exception as e:
            print(f"[Archive Unpacker] TAR error for '{filename}': {e}")

    # 3. GZIP (.gz)
    elif fname_lower.endswith('.gz'):
        try:
            with gzip.GzipFile(fileobj=io.BytesIO(content_bytes)) as gz:
                clean_name = filename[:-3] if fname_lower.endswith('.gz') else filename + ".txt"
                extracted.append((os.path.basename(clean_name), gz.read()))
        except Exception as e:
            print(f"[Archive Unpacker] GZ error for '{filename}': {e}")

    # 4. BZIP2 (.bz2)
    elif fname_lower.endswith('.bz2'):
        try:
            decompressed = bz2.decompress(content_bytes)
            clean_name = filename[:-4] if fname_lower.endswith('.bz2') else filename + ".txt"
            extracted.append((os.path.basename(clean_name), decompressed))
        except Exception as e:
            print(f"[Archive Unpacker] BZ2 error for '{filename}': {e}")

    # 5. XZ / LZMA (.xz)
    elif fname_lower.endswith('.xz'):
        try:
            decompressed = lzma.decompress(content_bytes)
            clean_name = filename[:-3] if fname_lower.endswith('.xz') else filename + ".txt"
            extracted.append((os.path.basename(clean_name), decompressed))
        except Exception as e:
            print(f"[Archive Unpacker] XZ error for '{filename}': {e}")

    # 6. 7Z (.7z) if py7zr package is installed
    elif fname_lower.endswith('.7z'):
        try:
            import py7zr
            with py7zr.SevenZipFile(io.BytesIO(content_bytes), mode='r') as archive:
                all_files = archive.readall()
                for fpath, bio in all_files.items():
                    clean_name = os.path.basename(fpath)
                    if clean_name.startswith('.') or clean_name.lower() == 'desktop.ini':
                        continue
                    sub_bytes = bio.read()
                    if clean_name and sub_bytes:
                        extracted.append((clean_name, sub_bytes))
        except Exception as e:
            print(f"[Archive Unpacker] 7Z error for '{filename}': {e}")

    # 7. RAR (.rar) if rarfile package is installed
    elif fname_lower.endswith('.rar'):
        try:
            import rarfile
            with rarfile.RarFile(io.BytesIO(content_bytes)) as rf:
                for member in rf.infolist():
                    if member.isdir():
                        continue
                    clean_name = os.path.basename(member.filename)
                    if clean_name.startswith('.'):
                        continue
                    sub_bytes = rf.read(member.filename)
                    if clean_name and sub_bytes:
                        extracted.append((clean_name, sub_bytes))
        except Exception as e:
            print(f"[Archive Unpacker] RAR error for '{filename}': {e}")

    return extracted

def unpack_archive_files(filename: str, content_bytes: bytes, max_depth: int = 3) -> List[Tuple[str, bytes]]:
    """Recursively unpack archive files up to max_depth to handle nested zip/tar/gz files."""
    to_process = [(filename, content_bytes, 0)]
    final_extracted: List[Tuple[str, bytes]] = []

    while to_process:
        fname, fbytes, depth = to_process.pop(0)
        if is_archive_file(fname) and depth < max_depth:
            sub_files = _extract_archive_single_level(fname, fbytes)
            if sub_files:
                for s_name, s_bytes in sub_files:
                    if is_archive_file(s_name) and depth + 1 < max_depth:
                        to_process.append((s_name, s_bytes, depth + 1))
                    else:
                        final_extracted.append((s_name, s_bytes))
            else:
                final_extracted.append((fname, fbytes))
        else:
            final_extracted.append((fname, fbytes))

    return final_extracted

def get_embedding(text: str) -> List[float]:
    res = embedder.embed([text])
    first = res[0]
    if hasattr(first, "tolist"):
        return first.tolist()
    return list(first)

# In-Memory Vector Store Fallback (if Supabase is not configured)
in_memory_docs = []

# Request/Response Models
class SearchRequest(BaseModel):
    question: str
    top_k: Optional[int] = 3

class SearchResponse(BaseModel):
    context: str
    chunks: List[dict]

@app.get("/")
def root():
    return {
        "service": "Anjalii Sentiment & Keyword RAG Server",
        "status": "online",
        "documentation": "http://127.0.0.1:8000/docs",
        "health_check": "http://127.0.0.1:8000/health",
    }

@app.get("/health")
def health_check():
    return {
        "status": "online",
        "supabase_connected": supabase is not None,
        "embedding_model": "all-MiniLM-L6-v2",
    }

@app.post("/ingest")
async def ingest_document(
    file: Optional[UploadFile] = File(None),
    text_content: Optional[str] = Form(None),
    document_name: Optional[str] = Form(None),
):
    if not file and not text_content:
        raise HTTPException(status_code=400, detail="Provide either a file or text_content.")

    files_to_process: List[Tuple[str, bytes]] = []
    is_archive_upload = False

    if file:
        raw_bytes = await file.read()
        if is_archive_file(file.filename):
            is_archive_upload = True
            print(f"[RAG Ingest] Decompressing & extracting archive '{file.filename}'...")
            files_to_process = unpack_archive_files(file.filename, raw_bytes)
            if not files_to_process:
                raise HTTPException(
                    status_code=400,
                    detail=f"Archive '{file.filename}' contained no extractable documents."
                )
        else:
            files_to_process = [(file.filename, raw_bytes)]
    else:
        files_to_process = [(document_name or "Pasted_Text_Context", (text_content or "").encode('utf-8'))]

    total_inserted = 0
    processed_summary = []
    global in_memory_docs

    for f_name, f_bytes in files_to_process:
        try:
            raw_text = parse_file_content(f_name, f_bytes)
        except Exception as e:
            print(f"[RAG Ingest] Skipping file '{f_name}' in archive: {e}")
            continue

        if not raw_text.strip():
            continue

        # 1. Clear pre-existing document chunks in Supabase & memory for clean update
        in_memory_docs = [d for d in in_memory_docs if d.get("document_name") != f_name]
        if supabase:
            try:
                supabase.table("document_chunks").delete().eq("document_name", f_name).execute()
            except Exception as ex:
                print(f"[RAG Ingest] Supabase clear notice for '{f_name}': {ex}")

        chunks = text_splitter.split_text(raw_text)
        print(f"[RAG Ingest] Processing '{f_name}' -> {len(chunks)} chunks")

        file_chunk_records = []
        for i, chunk_text in enumerate(chunks):
            normalized_chunk = chunk_text.lower().strip()
            keywords = extract_keywords(normalized_chunk)
            token_count = len(chunk_text.split())
            sentiment_info = analyze_sentiment(chunk_text)
            embedding_vec = get_embedding(normalized_chunk)

            chunk_record = {
                "document_name": f_name,
                "content": chunk_text,
                "content_normalized": normalized_chunk,
                "keywords": keywords,
                "sentiment": sentiment_info,
                "token_count": token_count,
                "embedding": embedding_vec,
                "metadata": {"chunk_index": i, "total_chunks": len(chunks)},
            }
            in_memory_docs.append(chunk_record)
            file_chunk_records.append(chunk_record)

        # 2. Batch insert chunks into Supabase if connected
        if supabase and file_chunk_records:
            try:
                supabase.table("document_chunks").insert(file_chunk_records).execute()
            except Exception as ex:
                print(f"[RAG Ingest] Supabase batch insert warning for '{f_name}': {ex}")

        total_inserted += len(file_chunk_records)
        processed_summary.append({"file": f_name, "chunks": len(file_chunk_records)})

    if total_inserted == 0:
        raise HTTPException(status_code=400, detail="No readable text extracted from file(s).")

    return {
        "status": "success",
        "archive_processed": is_archive_upload or len(files_to_process) > 1,
        "files_processed": len(processed_summary),
        "details": processed_summary,
        "chunks_created": total_inserted,
        "supabase_synced": supabase is not None,
    }


@app.post("/search", response_model=SearchResponse)
def search_documents(req: SearchRequest):
    query = req.question.strip()
    if not query:
        return {"context": "", "chunks": []}

    top_k = req.top_k or 3
    query_normalized = query.lower().strip()
    query_embedding = get_embedding(query_normalized)

    retrieved_chunks = []

    # 1. Search in Supabase via RPC or similarity query
    if supabase:
        try:
            res = supabase.rpc(
                "match_document_chunks",
                {
                    "query_embedding": query_embedding,
                    "match_threshold": 0.05,
                    "match_count": top_k,
                }
            ).execute()
            if res.data:
                retrieved_chunks = res.data
        except Exception as e:
            print(f"[RAG Search] Supabase vector RPC notice: {e}")

    # Fallback to in-memory cosine search if Supabase returned no results or unconfigured
    if not retrieved_chunks and in_memory_docs:
        import numpy as np
        q_vec = np.array(query_embedding)
        scored = []
        for doc in in_memory_docs:
            d_vec = np.array(doc["embedding"])
            cos_sim = float(np.dot(q_vec, d_vec) / (np.linalg.norm(q_vec) * np.linalg.norm(d_vec)))
            scored.append((cos_sim, doc))
        scored.sort(key=lambda x: x[0], reverse=True)
        retrieved_chunks = [
            {
                "document_name": item[1]["document_name"],
                "content": item[1]["content"],
                "keywords": item[1]["keywords"],
                "sentiment": item[1]["sentiment"],
                "similarity": round(item[0], 3),
            }
            for item in scored[:top_k]
        ]

    context_passages = []
    for c in retrieved_chunks:
        doc_tag = f"[{c.get('document_name', 'Doc')}]"
        sentiment_label = c.get('sentiment', {}).get('label', 'neutral')
        context_passages.append(f"{doc_tag} (Tone: {sentiment_label}): {c.get('content', '')}")

    combined_context = "\n\n".join(context_passages)

    return {
        "context": combined_context,
        "chunks": retrieved_chunks,
    }

@app.get("/documents")
def list_documents():
    grouped = {}

    # 1. Load from Supabase if table exists
    if supabase:
        try:
            res = supabase.table("document_chunks").select("document_name, keywords, sentiment, created_at").execute()
            docs = res.data or []
            for d in docs:
                name = d["document_name"]
                if name not in grouped:
                    grouped[name] = {
                        "name": name,
                        "chunks": 0,
                        "keywords": set(),
                        "sentiments": [],
                        "date": d.get("created_at", "")[:10]
                    }
                grouped[name]["chunks"] += 1
                grouped[name]["keywords"].update(d.get("keywords") or [])
                grouped[name]["sentiments"].append(d.get("sentiment", {}).get("label", "neutral"))
        except Exception as e:
            print(f"[RAG List] Supabase select notice: {e}")

    # 2. Combine with in-memory docs cache
    for doc in in_memory_docs:
        name = doc["document_name"]
        if name not in grouped:
            grouped[name] = {
                "name": name,
                "chunks": 0,
                "keywords": set(),
                "sentiments": [],
                "date": "Today"
            }
        grouped[name]["chunks"] += 1
        grouped[name]["keywords"].update(doc.get("keywords") or [])
        grouped[name]["sentiments"].append(doc.get("sentiment", {}).get("label", "neutral"))

    summary_list = []
    for name, data in grouped.items():
        most_common_sentiment = max(set(data["sentiments"]), key=data["sentiments"].count) if data["sentiments"] else "neutral"
        summary_list.append({
            "name": name,
            "chunks": data["chunks"],
            "keywords": list(data["keywords"])[:5],
            "sentiment": most_common_sentiment,
            "date": data["date"],
        })

    return {"documents": summary_list}

@app.delete("/documents/{doc_name}")
def delete_document(doc_name: str):
    global in_memory_docs
    in_memory_docs = [d for d in in_memory_docs if d.get("document_name") != doc_name]
    if supabase:
        try:
            supabase.table("document_chunks").delete().eq("document_name", doc_name).execute()
        except Exception as e:
            print(f"[RAG Delete] Supabase delete error: {e}")
    return {"status": "success", "deleted": doc_name}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app:app", host="127.0.0.1", port=8000, reload=True)
