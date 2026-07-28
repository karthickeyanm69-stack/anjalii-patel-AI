import os
import glob
from pathlib import Path
import requests

DOCS_DIR = Path("rag/docs")
DOCS_DIR.mkdir(parents=True, exist_ok=True)

RAG_INGEST_URL = "http://127.0.0.1:8000/ingest"

def bulk_ingest():
    pdf_files = list(DOCS_DIR.glob("*.pdf")) + list(DOCS_DIR.glob("*.txt")) + list(DOCS_DIR.glob("*.md"))
    
    if not pdf_files:
        print(f"📁 No documents found in '{DOCS_DIR}'. Drop your PDF/TXT files inside '{DOCS_DIR}' and run again.")
        return

    print(f"🚀 Found {len(pdf_files)} document(s) in '{DOCS_DIR}'. Ingesting into RAG Vector DB...\n")

    for file_path in pdf_files:
        print(f"📄 Processing: {file_path.name}...")
        try:
            with open(file_path, "rb") as f:
                response = requests.post(
                    RAG_INGEST_URL,
                    files={"file": (file_path.name, f)},
                    timeout=30.0
                )
                if response.status_code == 200:
                    data = response.json()
                    print(f"   ✅ Embedded {data.get('chunks_created', 0)} chunks successfully!")
                else:
                    print(f"   ❌ Failed ({response.status_code}): {response.text}")
        except Exception as e:
            print(f"   ⚠️ Error connecting to RAG server on port 8000: {e}")

if __name__ == "__main__":
    bulk_ingest()
