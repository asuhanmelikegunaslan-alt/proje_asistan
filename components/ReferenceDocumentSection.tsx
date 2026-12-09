'use client';

import React, { useRef, useState } from 'react';
import { FileText, Paperclip, Trash2, Upload } from 'lucide-react';
import type { ReferenceDocument } from '@/lib/types';
import { readFileAsReferenceDocument } from './WorkspaceSidebar';

interface ReferenceDocumentSectionProps {
  projectTitle: string;
  documents: ReferenceDocument[];
  onAddDocument: (doc: ReferenceDocument) => void;
  onRemoveDocument: (docId: string) => void;
  onBackToWorkspace: () => void;
}

export default function ReferenceDocumentSection({
  projectTitle,
  documents,
  onAddDocument,
  onRemoveDocument,
  onBackToWorkspace,
}: ReferenceDocumentSectionProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');

  async function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    const files = e.target.files;
    if (!files) return;
    for (const file of Array.from(files)) {
      try {
        const doc = await readFileAsReferenceDocument(file);
        onAddDocument(doc);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Dosya okunamadı.');
      }
    }
    if (inputRef.current) inputRef.current.value = '';
  }

  function handlePasteSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    const safeName = title.trim() || 'Resmi_Kilavuz_Notu.txt';
    onAddDocument({
      id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: safeName.endsWith('.txt') || safeName.endsWith('.md') ? safeName : `${safeName}.txt`,
      mimeType: 'text/plain',
      size: new Blob([body]).size,
      kind: 'text',
      textContent: body.trim(),
      addedAt: new Date().toISOString(),
    });
    setTitle('');
    setBody('');
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-8 space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E4DDD0] pb-6">
        <div className="space-y-1.5">
          <p className="font-mono text-xs tracking-wider text-[#57534E] uppercase">
            Aktif Proje · {projectTitle || 'Taslak Proje'}
          </p>
          <h1 className="font-serif text-3xl font-semibold text-[#1C1917]">
            Kaynak Belgeler ve Çağrı Metinleri
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#57534E]">
            Yüklediğiniz resmî çağrı metinleri ve başvuru rehberleri asistan
            tarafından birincil kaynak olarak okunur. Bilgiler doğrudan bu
            belgelerden alınır ve dosya adı ile atıf yapılır.
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToWorkspace}
          className="rounded-lg border border-[#D6CEBE] bg-white px-4 py-2 text-xs font-semibold text-[#1C1917] hover:bg-[#F3EFE6] whitespace-nowrap"
        >
          Çalışma Masasına Dön
        </button>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-[#E4DDD0] bg-white p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1C1917]">
            <Upload className="h-4 w-4 text-[#1E3A8A]" />
            Dosya Yükle (PDF, TXT, MD, CSV)
          </div>
          <p className="text-xs leading-relaxed text-[#57534E]">
            TÜBİTAK 4006 çağrı metni, Erasmus+ başvuru rehberi veya okul
            etkinlik yönergesini yükleyin. Maksimum dosya boyutu 4 MB.
          </p>
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.txt,.md,.csv"
            multiple
            onChange={handleFiles}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A8A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#172E6E]"
          >
            <Paperclip className="h-3.5 w-3.5" />
            Bilgisayardan Dosya Seç
          </button>
          {error && (
            <p className="rounded border border-[#DC2626]/30 bg-[#FEF2F2] p-2.5 text-xs text-[#991B1B]">
              {error}
            </p>
          )}
        </div>

        <form
          onSubmit={handlePasteSubmit}
          className="rounded-xl border border-[#E4DDD0] bg-white p-6 space-y-3"
        >
          <div className="text-sm font-semibold text-[#1C1917]">
            Metin Parçası Olarak Kaynak Ekle
          </div>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Kaynak başlığı (ör. 2026 Çağrı Koşulları)"
            className="w-full rounded-md border border-[#D6CEBE] px-3 py-2 text-xs focus:border-[#1E3A8A] focus:outline-none"
          />
          <textarea
            rows={4}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="İlgili tarihleri, proje kota kurallarını veya görev yönergesini yapıştırın..."
            className="w-full rounded-md border border-[#D6CEBE] px-3 py-2 text-xs focus:border-[#1E3A8A] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!body.trim()}
            className="rounded-lg border border-[#1E3A8A] px-4 py-2 text-xs font-semibold text-[#1E3A8A] hover:bg-[#1E3A8A]/5 disabled:opacity-50"
          >
            Metni Kaynaklara Ekle
          </button>
        </form>
      </div>

      <section className="space-y-3">
        <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
          Ekli Belgeler ({documents.length})
        </h2>
        {documents.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D6CEBE] bg-[#FBF9F5] p-8 text-center text-sm text-[#57534E]">
            Bu projeye henüz kaynak belge eklenmedi. Eklenen belgeler olmayan
            tarih ve kuralların <span className="font-mono">[DOĞRULANACAK]</span>{' '}
            yerine doğrudan kaynaktan alınmasını sağlar.
          </div>
        ) : (
          <div className="divide-y divide-[#E4DDD0] rounded-xl border border-[#E4DDD0] bg-white">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between gap-4 p-4"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#1E3A8A]" />
                  <div className="min-w-0 space-y-0.5">
                    <p className="truncate text-sm font-medium text-[#1C1917]">
                      {doc.name}
                    </p>
                    <p className="font-mono text-xs tabular-nums text-[#57534E]">
                      {doc.kind === 'pdf' ? 'PDF Belgesi' : 'Düz Metin'} ·{' '}
                      {Math.max(1, Math.round(doc.size / 1024))} KB
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveDocument(doc.id)}
                  className="inline-flex items-center gap-1 rounded-md border border-[#E4DDD0] px-2.5 py-1.5 text-xs text-[#57534E] hover:border-[#FCA5A5] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Kaldır
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
