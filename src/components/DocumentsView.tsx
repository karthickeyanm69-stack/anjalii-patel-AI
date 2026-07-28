import React, { useState, useEffect } from 'react';
import {
  FileText,
  Search,
  FileCode,
  FileSpreadsheet,
  Upload,
  Plus,
  Tag,
  Smile,
  Meh,
  Frown,
  CheckCircle2,
  Loader2,
  X,
  Trash2,
  Archive,
} from 'lucide-react';

interface DocItem {
  name: string;
  chunks: number;
  keywords: string[];
  sentiment: string;
  date: string;
}

export const DocumentsView: React.FC = () => {
  const [search, setSearch] = useState('');
  const [documents, setDocuments] = useState<DocItem[]>([]);

  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showTextModal, setShowTextModal] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [textTitle, setTextTitle] = useState('');
  const [textContent, setTextContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  // Fetch ingested documents from RAG server
  const fetchDocs = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8000/documents');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.documents)) {
          setDocuments(data.documents);
        }
      }
    } catch {
      console.log('RAG server backend offline or connecting...');
    }
  };

  useEffect(() => {
    fetchDocs();
  }, []);

  // Handle File Upload to RAG Backend
  const handleFileUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) return;

    const isArchive = /\.(zip|tar|gz|tgz|bz2|xz|7z|rar)$/i.test(uploadFile.name);

    setLoading(true);
    setStatusMsg(
      isArchive
        ? '📦 Decompressing archive & updating Supabase Vector DB...'
        : 'Chunking text & extracting sentiment...'
    );

    try {
      const formData = new FormData();
      formData.append('file', uploadFile);

      const res = await fetch('http://127.0.0.1:8000/ingest', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || `Upload failed with status ${res.status}`);
      }
      const data = await res.json();

      if (data.archive_processed) {
        setStatusMsg(`✅ Extracted ${data.files_processed} document(s) & updated ${data.chunks_created} chunks in Supabase!`);
      } else {
        setStatusMsg(`✅ Processed ${data.chunks_created} chunks into Supabase Vector DB!`);
      }

      setTimeout(() => {
        setLoading(false);
        setShowUploadModal(false);
        setUploadFile(null);
        setStatusMsg('');
        fetchDocs();
      }, 1500);
    } catch (err: any) {
      setStatusMsg(`❌ ${err.message || 'Error ingesting file. Ensure RAG server (port 8000) is running.'}`);
      setLoading(false);
    }
  };

  // Handle Text Paste Ingestion
  const handleTextSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!textContent.trim()) return;

    setLoading(true);
    setStatusMsg('Embedding & extracting sentiment...');

    try {
      const formData = new FormData();
      formData.append('document_name', textTitle.trim() || 'Custom_Text_Context');
      formData.append('text_content', textContent.trim());

      const res = await fetch('http://127.0.0.1:8000/ingest', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) throw new Error('Ingest failed');
      const data = await res.json();

      setStatusMsg(`✅ Embedded ${data.chunks_created} text chunks into Supabase!`);
      setTimeout(() => {
        setLoading(false);
        setShowTextModal(false);
        setTextTitle('');
        setTextContent('');
        setStatusMsg('');
        fetchDocs();
      }, 1200);
    } catch {
      setStatusMsg('❌ Error storing text. Ensure RAG server (port 8000) is running.');
      setLoading(false);
    }
  };

  const handleDeleteDoc = async (docName: string) => {
    setDocuments((prev) => prev.filter((d) => d.name !== docName));
    try {
      await fetch(`http://127.0.0.1:8000/documents/${encodeURIComponent(docName)}`, {
        method: 'DELETE',
      });
      fetchDocs();
    } catch (e) {
      console.error('Delete failed:', e);
    }
  };

  const filtered = documents.filter(
    (d) =>
      d.name.toLowerCase().includes(search.toLowerCase()) ||
      d.keywords.some((k) => k.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div style={{ flex: 1, padding: '24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              padding: 10,
              borderRadius: 12,
              background: 'rgba(168, 85, 247, 0.15)',
              border: '1px solid rgba(168, 85, 247, 0.3)',
            }}
          >
            <FileText size={22} color="#a855f7" />
          </div>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: '#ffffff', margin: 0 }}>RAG Knowledge Base</h2>
            <p style={{ fontSize: 12, color: 'var(--ink-dim)', margin: 0 }}>
              Upload any document format or compressed archives (.zip, .tar, .gz) to train Anjalii with Supabase RAG
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* Search bar */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: 'rgba(255, 255, 255, 0.04)',
              border: '1px solid rgba(0, 212, 255, 0.2)',
              borderRadius: 20,
              padding: '6px 14px',
              width: 180,
            }}
          >
            <Search size={14} color="var(--ink-dim)" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search terms or docs..."
              style={{
                background: 'transparent',
                border: 'none',
                outline: 'none',
                color: '#ffffff',
                fontSize: 12,
                width: '100%',
              }}
            />
          </div>

          <button
            onClick={() => setShowTextModal(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: 'rgba(0, 212, 255, 0.12)',
              border: '1px solid rgba(0, 212, 255, 0.4)',
              color: '#00d4ff',
              borderRadius: 10,
              padding: '8px 14px',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s',
            }}
          >
            <Plus size={14} /> Paste Text
          </button>

          <button
            onClick={() => setShowUploadModal(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: 'linear-gradient(135deg, #a855f7 0%, #00d4ff 100%)',
              border: 'none',
              color: '#ffffff',
              borderRadius: 10,
              padding: '8px 16px',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(168, 85, 247, 0.3)',
            }}
          >
            <Upload size={14} /> Upload File / Archive
          </button>
        </div>
      </div>

      {/* Document List Table */}
      <div className="ag-holo-widget" style={{ padding: 0, overflow: 'hidden' }}>
        <div
          style={{
            padding: '12px 18px',
            background: 'rgba(255, 255, 255, 0.03)',
            borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 11,
            fontWeight: 600,
            color: 'var(--ink-dim)',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
          }}
        >
          <span>Document & Extracted Keywords</span>
          <span>Sentiment & RAG Status</span>
        </div>

        {filtered.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: 'var(--ink-dim)', fontSize: 13 }}>
            No RAG documents found. Click <strong>Upload File / Archive</strong> or <strong>Paste Text</strong> to add context for Anjalii.
          </div>
        ) : (
          filtered.map((doc, i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '16px 18px',
                borderBottom: i < filtered.length - 1 ? '1px solid rgba(255, 255, 255, 0.05)' : 'none',
                background: i % 2 === 0 ? 'transparent' : 'rgba(255, 255, 255, 0.01)',
              }}
            >
              {/* Doc Info & Keywords */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, flex: 1 }}>
                {/\.(zip|tar|gz|tgz|bz2|xz|7z|rar)$/i.test(doc.name) ? (
                  <Archive size={20} color="#f59e0b" />
                ) : doc.name.endsWith('.pdf') ? (
                  <FileText size={20} color="#a855f7" />
                ) : doc.name.endsWith('.csv') ? (
                  <FileSpreadsheet size={20} color="#00ffcc" />
                ) : (
                  <FileCode size={20} color="#00d4ff" />
                )}
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: '#ffffff' }}>{doc.name}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 11, color: 'var(--ink-dim)' }}>{doc.chunks} vector chunks</span>
                    <span style={{ color: 'rgba(255, 255, 255, 0.2)' }}>•</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Tag size={10} color="#a855f7" />
                      {doc.keywords.map((kw, idx) => (
                        <span
                          key={idx}
                          style={{
                            background: 'rgba(168, 85, 247, 0.1)',
                            border: '1px solid rgba(168, 85, 247, 0.25)',
                            color: '#d8b4fe',
                            borderRadius: 4,
                            padding: '1px 6px',
                            fontSize: 10,
                          }}
                        >
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Sentiment & Status */}
              <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '4px 10px',
                    borderRadius: 20,
                    fontSize: 11,
                    fontWeight: 600,
                    background:
                      doc.sentiment === 'positive'
                        ? 'rgba(34, 197, 94, 0.12)'
                        : doc.sentiment === 'negative'
                        ? 'rgba(239, 68, 68, 0.12)'
                        : 'rgba(148, 163, 184, 0.12)',
                    color:
                      doc.sentiment === 'positive'
                        ? '#4ade80'
                        : doc.sentiment === 'negative'
                        ? '#f87171'
                        : '#cbd5e1',
                    border: `1px solid ${
                      doc.sentiment === 'positive'
                        ? 'rgba(34, 197, 94, 0.3)'
                        : doc.sentiment === 'negative'
                        ? 'rgba(239, 68, 68, 0.3)'
                        : 'rgba(148, 163, 184, 0.3)'
                    }`,
                  }}
                >
                  {doc.sentiment === 'positive' ? (
                    <Smile size={12} />
                  ) : doc.sentiment === 'negative' ? (
                    <Frown size={12} />
                  ) : (
                    <Meh size={12} />
                  )}
                  <span style={{ textTransform: 'capitalize' }}>{doc.sentiment} Tone</span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    color: '#00ffcc',
                    fontSize: 11,
                    fontWeight: 500,
                  }}
                >
                  <CheckCircle2 size={13} />
                  <span>RAG Synced</span>
                </div>

                <button
                  onClick={() => handleDeleteDoc(doc.name)}
                  title={`Delete ${doc.name}`}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#ef4444',
                    cursor: 'pointer',
                    opacity: 0.7,
                    padding: '4px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '4px',
                    transition: 'all 0.2s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.opacity = '1')}
                  onMouseLeave={(e) => (e.currentTarget.style.opacity = '0.7')}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal: File Upload */}
      {showUploadModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.75)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
          }}
        >
          <div
            style={{
              background: '#0d0d1a',
              border: '1px solid rgba(0, 212, 255, 0.3)',
              borderRadius: 16,
              padding: 24,
              width: 440,
              boxShadow: '0 20px 40px rgba(0,0,0,0.8)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: '#ffffff', margin: 0 }}>Upload Document or Archive for RAG</h3>
              <X size={18} color="var(--ink-dim)" cursor="pointer" onClick={() => setShowUploadModal(false)} />
            </div>

            <form onSubmit={handleFileUpload}>
              <div
                style={{
                  border: '2px dashed rgba(0, 212, 255, 0.3)',
                  borderRadius: 12,
                  padding: 24,
                  textAlign: 'center',
                  background: 'rgba(0, 212, 255, 0.02)',
                  marginBottom: 16,
                }}
              >
                <Upload size={32} color="#00d4ff" style={{ marginBottom: 10 }} />
                <div style={{ fontSize: 13, color: '#ffffff', fontWeight: 500 }}>
                  PDF, TXT, DOCX, MD, CSV or Archive (.zip, .tar, .gz, .7z)
                </div>
                <input
                  type="file"
                  accept=".pdf,.txt,.docx,.doc,.md,.csv,.json,.zip,.tar,.gz,.tgz,.bz2,.xz,.7z,.rar"
                  onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                  style={{ marginTop: 12, fontSize: 12, color: 'var(--ink-dim)' }}
                />
              </div>

              {statusMsg && (
                <div style={{ fontSize: 12, color: '#00ffcc', marginBottom: 12, textAlign: 'center' }}>{statusMsg}</div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  style={{
                    background: 'transparent',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    color: '#ffffff',
                    padding: '8px 14px',
                    borderRadius: 8,
                    fontSize: 12,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!uploadFile || loading}
                  style={{
                    background: 'linear-gradient(135deg, #a855f7 0%, #00d4ff 100%)',
                    border: 'none',
                    color: '#ffffff',
                    padding: '8px 18px',
                    borderRadius: 8,
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: uploadFile && !loading ? 'pointer' : 'not-allowed',
                    opacity: uploadFile && !loading ? 1 : 0.5,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  {loading && <Loader2 size={14} className="animate-spin" />}
                  {loading ? 'Extracting & Ingesting...' : 'Upload & Decompress'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Paste Text */}
      {showTextModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.75)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
          }}
        >
          <div
            style={{
              background: '#0d0d1a',
              border: '1px solid rgba(168, 85, 247, 0.3)',
              borderRadius: 16,
              padding: 24,
              width: 480,
              boxShadow: '0 20px 40px rgba(0,0,0,0.8)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: '#ffffff', margin: 0 }}>Paste Custom Text Context</h3>
              <X size={18} color="var(--ink-dim)" cursor="pointer" onClick={() => setShowTextModal(false)} />
            </div>

            <form onSubmit={handleTextSubmit}>
              <input
                type="text"
                placeholder="Document Title (e.g. Refund Policy)"
                value={textTitle}
                onChange={(e) => setTextTitle(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: 8,
                  color: '#ffffff',
                  fontSize: 12,
                  marginBottom: 12,
                  boxSizing: 'border-box',
                }}
              />

              <textarea
                placeholder="Paste your text content here..."
                rows={6}
                value={textContent}
                onChange={(e) => setTextContent(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: 8,
                  color: '#ffffff',
                  fontSize: 12,
                  marginBottom: 16,
                  boxSizing: 'border-box',
                  resize: 'vertical',
                }}
              />

              {statusMsg && (
                <div style={{ fontSize: 12, color: '#00ffcc', marginBottom: 12, textAlign: 'center' }}>{statusMsg}</div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setShowTextModal(false)}
                  style={{
                    background: 'transparent',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    color: '#ffffff',
                    padding: '8px 14px',
                    borderRadius: 8,
                    fontSize: 12,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!textContent.trim() || loading}
                  style={{
                    background: 'linear-gradient(135deg, #a855f7 0%, #00d4ff 100%)',
                    border: 'none',
                    color: '#ffffff',
                    padding: '8px 18px',
                    borderRadius: 8,
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: textContent.trim() && !loading ? 'pointer' : 'not-allowed',
                    opacity: textContent.trim() && !loading ? 1 : 0.5,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  {loading && <Loader2 size={14} className="animate-spin" />}
                  {loading ? 'Ingesting...' : 'Add to Vector Store'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
