'use client';

import React, { useRef, useState } from 'react';
import {
  FileText,
  FolderOpen,
  Paperclip,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  PROJECT_TEMPLATES,
  STAGE_METADATA,
  type ProjectWorkspace,
  type ReferenceDocument,
} from '@/lib/types';

interface WorkspaceSidebarProps {
  projects: ProjectWorkspace[];
  activeProjectId: string;
  onSelectProject: (id: string) => void;
  onDeleteProject: (id: string) => void;
  onCreateProject: () => void;
  activeDocuments: ReferenceDocument[];
  onAddDocument: (doc: ReferenceDocument) => void;
  onRemoveDocument: (docId: string) => void;
}

export async function readFileAsReferenceDocument(
  file: File
): Promise<ReferenceDocument> {
  const maxBytes = 4 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error(
      `"${file.name}" dosyası 4 MB sınırını aşıyor. Lütfen daha küçük bir rehber veya metin özeti yükleyin.`
    );
  }

  const isPdf =
    file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

  if (isPdf) {
    const base64Data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        const commaIdx = result.indexOf(',');
        resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
      };
      reader.onerror = () => reject(new Error('PDF dosyası okunamadı.'));
      reader.readAsDataURL(file);
    });

    return {
      id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: file.name,
      mimeType: 'application/pdf',
      size: file.size,
      kind: 'pdf',
      base64Data,
      addedAt: new Date().toISOString(),
    };
  }

  const textContent = await file.text();
  return {
    id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: file.name,
    mimeType: file.type || 'text/plain',
    size: file.size,
    kind: 'text',
    textContent,
    addedAt: new Date().toISOString(),
  };
}

export default function WorkspaceSidebar({
  projects,
  activeProjectId,
  onSelectProject,
  onDeleteProject,
  onCreateProject,
  activeDocuments,
  onAddDocument,
  onRemoveDocument,
}: WorkspaceSidebarProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteTitle, setPasteTitle] = useState('');
  const [pasteBody, setPasteBody] = useState('');

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setUploadError(null);
    const files = e.target.files;
    if (!files || files.length === 0) return;

    for (const file of Array.from(files)) {
      try {
        const doc = await readFileAsReferenceDocument(file);
        onAddDocument(doc);
      } catch (err: unknown) {
        setUploadError(
          err instanceof Error ? err.message : 'Dosya yüklenemedi.'
        );
      }
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function handleSavePastedDoc(e: React.FormEvent) {
    e.preventDefault();
    if (!pasteBody.trim()) return;
    const safeTitle = pasteTitle.trim() || 'Çağrı Metni Notu.txt';
    onAddDocument({
      id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: safeTitle.endsWith('.txt') || safeTitle.endsWith('.md') ? safeTitle : `${safeTitle}.txt`,
      mimeType: 'text/plain',
      size: new Blob([pasteBody]).size,
      kind: 'text',
      textContent: pasteBody.trim(),
      addedAt: new Date().toISOString(),
    });
    setPasteTitle('');
    setPasteBody('');
    setShowPasteBox(false);
  }

  return (
    <aside className="no-print w-full lg:w-[290px] shrink-0 border-b lg:border-b-0 lg:border-r border-[#E4DDD0] bg-[#F3EFE6]/65 p-4 sm:p-5 space-y-6">
      {/* Saved Projects */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#57534E] uppercase">
            <FolderOpen className="h-3.5 w-3.5" />
            Proje Dosyalarım
          </h2>
          <button
            type="button"
            onClick={onCreateProject}
            title="Yeni proje ekle"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A8A] hover:underline"
          >
            <Plus className="h-3.5 w-3.5" />
            Ekle
          </button>
        </div>

        <div className="space-y-1.5">
          {projects.map((p) => {
            const isActive = p.id === activeProjectId;
            const tpl = PROJECT_TEMPLATES.find((t) => t.id === p.templateId);
            const stageMeta = STAGE_METADATA.find((s) => s.id === p.currentStage);

            return (
              <div
                key={p.id}
                className={`group flex items-start justify-between gap-2 rounded-lg border p-2.5 transition-colors ${
                  isActive
                    ? 'border-[#1E3A8A]/40 bg-white'
                    : 'border-transparent hover:border-[#E4DDD0] hover:bg-white/70'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectProject(p.id)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p
                    className={`truncate text-sm font-medium ${
                      isActive ? 'text-[#1E3A8A]' : 'text-[#1C1917]'
                    }`}
                  >
                    {p.title || tpl?.defaultTitle || 'Adsız Proje'}
                  </p>
                  <p className="mt-0.5 truncate font-mono text-[11px] tabular-nums text-[#57534E]">
                    {tpl?.shortLabel || 'Proje'} · {stageMeta?.number}{' '}
                    {stageMeta?.label}
                  </p>
                </button>

                {projects.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteProject(p.id)}
                    aria-label={`${p.title} projesini sil`}
                    className="mt-0.5 rounded p-1 text-[#78716C] opacity-0 transition-opacity hover:bg-[#FEE2E2] hover:text-[#B91C1C] group-hover:opacity-100 focus:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <hr className="border-[#E4DDD0]" />

      {/* Reference Documents */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#57534E] uppercase">
            <Paperclip className="h-3.5 w-3.5" />
            Kaynak Belgeler
          </h2>
          <span className="font-mono text-[11px] tabular-nums text-[#57534E]">
            {activeDocuments.length} dosya
          </span>
        </div>

        <p className="text-xs leading-relaxed text-[#57534E]">
          Çağrı metni veya başvuru kılavuzu ekleyin. Asistan tüm yanıtlarında bu
          belgeleri birincil kaynak gösterir.
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.txt,.md,.csv"
          multiple
          onChange={handleFileChange}
          className="hidden"
        />

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border border-[#D6CEBE] bg-white px-3 py-2 text-xs font-medium text-[#1C1917] transition-colors hover:bg-[#FBF9F5] whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5 text-[#1E3A8A]" />
            Dosya Yükle
          </button>

          <button
            type="button"
            onClick={() => setShowPasteBox((v) => !v)}
            className="inline-flex items-center justify-center rounded-md border border-[#D6CEBE] bg-white px-2.5 py-2 text-xs font-medium text-[#57534E] transition-colors hover:bg-[#FBF9F5] whitespace-nowrap"
          >
            Metin Ekle
          </button>
        </div>

        {uploadError && (
          <p className="rounded-md border border-[#DC2626]/30 bg-[#FEF2F2] p-2 text-xs text-[#991B1B]">
            {uploadError}
          </p>
        )}

        {showPasteBox && (
          <form
            onSubmit={handleSavePastedDoc}
            className="space-y-2 rounded-lg border border-[#E4DDD0] bg-white p-3"
          >
            <input
              type="text"
              value={pasteTitle}
              onChange={(e) => setPasteTitle(e.target.value)}
              placeholder="Belge adı (ör. 4006 Çağrı Özeti)"
              className="w-full rounded border border-[#D6CEBE] px-2.5 py-1.5 text-xs focus:border-[#1E3A8A] focus:outline-none"
            />
            <textarea
              rows={4}
              value={pasteBody}
              onChange={(e) => setPasteBody(e.target.value)}
              placeholder="Çağrı metninden ilgili kuralları veya tarihleri yapıştırın..."
              className="w-full rounded border border-[#D6CEBE] px-2.5 py-1.5 text-xs focus:border-[#1E3A8A] focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowPasteBox(false)}
                className="px-2 py-1 text-xs text-[#57534E] hover:text-[#1C1917]"
              >
                İptal
              </button>
              <button
                type="submit"
                className="rounded bg-[#1E3A8A] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#172E6E]"
              >
                Kaynağa Ekle
              </button>
            </div>
          </form>
        )}

        {activeDocuments.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#D6CEBE] p-3 text-center text-xs text-[#78716C]">
            Henüz kaynak belge eklenmedi. (.pdf, .txt, .md)
          </div>
        ) : (
          <ul className="space-y-1.5">
            {activeDocuments.map((doc) => (
              <li
                key={doc.id}
                className="flex items-center justify-between gap-2 rounded-md border border-[#E4DDD0] bg-white px-2.5 py-2"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <FileText className="h-3.5 w-3.5 shrink-0 text-[#1E3A8A]" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-[#1C1917]">
                      {doc.name}
                    </p>
                    <p className="font-mono text-[10px] tabular-nums text-[#78716C]">
                      {doc.kind === 'pdf' ? 'PDF' : 'Metin'} ·{' '}
                      {Math.max(1, Math.round(doc.size / 1024))} KB
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveDocument(doc.id)}
                  aria-label={`${doc.name} belgesini kaldır`}
                  className="rounded p-1 text-[#78716C] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </aside>
  );
}
