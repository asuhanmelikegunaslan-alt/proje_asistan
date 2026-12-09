'use client';

import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileCheck2,
  Loader2,
  Lock,
  Printer,
  RefreshCw,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  MANDATORY_DISCLAIMER,
  PROJECT_TEMPLATES,
  type PlanStep,
  type ProjectTemplateId,
  type ProjectWorkspace,
  type StepExecutionResult,
  type WorkflowStage,
} from '@/lib/types';
import {
  anonymizePersonalData,
  extractVerifiableItems,
  hasPromptInjectionPattern,
  scanPersonalData,
} from '@/lib/privacy-guard';
import MarkdownRenderer from './MarkdownRenderer';
import PrivacyBanner from './PrivacyBanner';
import StageStepper from './StageStepper';

interface WorkflowWorkspaceProps {
  project: ProjectWorkspace;
  onUpdateProject: (updater: (prev: ProjectWorkspace) => ProjectWorkspace) => void;
  onOpenDocumentsView: () => void;
}

const DELIVERABLE_LABELS: Record<PlanStep['deliverableType'], string> = {
  takvim: 'Hazırlık Takvimi',
  'gorev-listesi': 'Görev Dağılımı',
  'kontrol-listesi': 'Kontrol Listesi',
  duyuru: 'Duyuru Taslağı',
  diger: 'Proje Belgesi',
};

export default function WorkflowWorkspace({
  project,
  onUpdateProject,
  onOpenDocumentsView,
}: WorkflowWorkspaceProps) {
  const [loadingStage, setLoadingStage] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [showPlanRevisionBox, setShowPlanRevisionBox] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);

  const templateMeta = useMemo(
    () =>
      PROJECT_TEMPLATES.find((t) => t.id === project.templateId) ||
      PROJECT_TEMPLATES[0],
    [project.templateId]
  );

  // Live privacy scan across all user inputs
  const combinedInputText = useMemo(() => {
    const answerTexts = (project.anla?.questions || [])
      .map((q) => q.answer)
      .join('\n');
    const stepRevisionTexts = project.uygula
      .map((s) => s.revisionNote)
      .join('\n');
    return [
      project.schoolName,
      project.title,
      project.goal,
      project.targetPeriod,
      project.coordinatorRole,
      answerTexts,
      project.planla?.revisionNote || '',
      stepRevisionTexts,
    ].join('\n');
  }, [project]);

  const privacyFindings = useMemo(
    () => scanPersonalData(combinedInputText),
    [combinedInputText]
  );

  const hasInjection = useMemo(
    () =>
      hasPromptInjectionPattern(combinedInputText) ||
      project.documents.some(
        (d) => d.textContent && hasPromptInjectionPattern(d.textContent)
      ),
    [combinedInputText, project.documents]
  );

  function handleAnonymizeAll() {
    onUpdateProject((prev) => ({
      ...prev,
      schoolName: anonymizePersonalData(prev.schoolName),
      title: anonymizePersonalData(prev.title),
      goal: anonymizePersonalData(prev.goal),
      targetPeriod: anonymizePersonalData(prev.targetPeriod),
      coordinatorRole: anonymizePersonalData(prev.coordinatorRole),
      anla: prev.anla
        ? {
            ...prev.anla,
            questions: prev.anla.questions.map((q) => ({
              ...q,
              answer: anonymizePersonalData(q.answer),
            })),
          }
        : null,
      planla: prev.planla
        ? {
            ...prev.planla,
            revisionNote: anonymizePersonalData(prev.planla.revisionNote),
          }
        : null,
      updatedAt: new Date().toISOString(),
    }));
  }

  async function callAssistantApi(payload: Record<string, unknown>) {
    setApiError(null);
    const res = await fetch('/api/assistant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        schoolName: project.schoolName || '[Okul Adı]',
        templateLabel: templateMeta.label,
        title: project.title,
        goal: project.goal,
        targetPeriod: project.targetPeriod,
        coordinatorRole: project.coordinatorRole,
        documents: project.documents,
        ...payload,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Asistan yanıtı alınamadı.');
    }
    return data;
  }

  function handleTemplateChange(nextTemplateId: ProjectTemplateId) {
    const tpl = PROJECT_TEMPLATES.find((t) => t.id === nextTemplateId);
    if (!tpl) return;
    onUpdateProject((prev) => ({
      ...prev,
      templateId: nextTemplateId,
      title: tpl.defaultTitle,
      goal: tpl.defaultGoal || prev.goal,
      targetPeriod: tpl.defaultPeriod || prev.targetPeriod,
      coordinatorRole: tpl.defaultCoordinator || prev.coordinatorRole,
      updatedAt: new Date().toISOString(),
    }));
  }

  function handleFillSampleGoal() {
    const tpl = templateMeta;
    onUpdateProject((prev) => ({
      ...prev,
      schoolName: prev.schoolName.trim() || 'Atatürk Anadolu Lisesi',
      title: tpl.defaultTitle,
      goal:
        tpl.defaultGoal ||
        'Okulumuzda 15 danışman öğretmen ve yaklaşık 40 öğrenci grubuyla yürütülecek dönem sonu proje sergisi için hazırlık takvimi, görev dağılımı ve duyuru taslağı hazırlamak istiyorum.',
      targetPeriod: tpl.defaultPeriod || 'Gelecek 6 Hafta',
      coordinatorRole: tpl.defaultCoordinator || 'Proje Koordinatörü',
      updatedAt: new Date().toISOString(),
    }));
  }

  // Stage 1: ANLA
  async function handleRunAnla() {
    if (!project.goal.trim()) {
      setApiError('Lütfen önce projenin hedefini veya ne hazırlamak istediğinizi yazın.');
      return;
    }
    if (privacyFindings.length > 0) {
      setApiError('Devam etmeden önce tespit edilen kişisel verileri kaldırın veya anonimleştirin.');
      return;
    }

    setLoadingStage('anla');
    try {
      const data = await callAssistantApi({ stage: 'anla' });
      onUpdateProject((prev) => ({
        ...prev,
        anla: {
          summary: data.summary || '',
          outOfScopeMessage: data.outOfScopeMessage || '',
          sourcesUsed: data.sourcesUsed || [],
          questions: (data.questions || []).slice(0, 3).map(
            (q: { id: string; question: string; hint: string }, i: number) => ({
              id: q.id || `q-${i + 1}`,
              question: q.question,
              hint: q.hint || '',
              answer: '',
            })
          ),
          completed: !data.outOfScopeMessage,
        },
        updatedAt: new Date().toISOString(),
      }));
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : 'Analiz başarısız oldu.');
    } finally {
      setLoadingStage(null);
    }
  }

  // Stage 2: PLANLA
  async function handleGeneratePlan(revisionNoteOverride?: string) {
    if (privacyFindings.length > 0) {
      setApiError('Devam etmeden önce kişisel verileri anonimleştirin.');
      return;
    }

    setLoadingStage('planla');
    try {
      const noteToUse =
        revisionNoteOverride !== undefined
          ? revisionNoteOverride
          : project.planla?.revisionNote || '';

      const data = await callAssistantApi({
        stage: 'planla',
        clarifyingAnswers: project.anla?.questions || [],
        revisionNote: noteToUse,
      });

      onUpdateProject((prev) => ({
        ...prev,
        currentStage: 'planla',
        planla: {
          steps: data.steps || [],
          approvalPrompt:
            data.approvalPrompt || 'Bu plana onay veriyor musunuz? (Evet / Değiştir)',
          status: 'pending_approval',
          revisionNote: noteToUse,
          sourcesUsed: data.sourcesUsed || [],
        },
        // Reset downstream stages if plan is regenerated
        uygula: [],
        activeExecutionIndex: 0,
        dogrula: null,
        updatedAt: new Date().toISOString(),
      }));
      setShowPlanRevisionBox(false);
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : 'Plan oluşturulamadı.');
    } finally {
      setLoadingStage(null);
    }
  }

  function handleApprovePlan() {
    if (!project.planla || project.planla.steps.length === 0) return;

    const initialSteps: StepExecutionResult[] = project.planla.steps.map((s) => ({
      stepNumber: s.stepNumber,
      title: s.title,
      markdownContent: '',
      sourcesCited: [],
      verifiableItems: [],
      revisionNote: '',
      status: 'pending',
    }));

    onUpdateProject((prev) => ({
      ...prev,
      currentStage: 'uygula',
      planla: prev.planla ? { ...prev.planla, status: 'approved' } : null,
      uygula: initialSteps,
      activeExecutionIndex: 0,
      updatedAt: new Date().toISOString(),
    }));
  }

  // Stage 3: UYGULA
  async function handleGenerateStep(stepIndex: number) {
    if (!project.planla) return;
    if (privacyFindings.length > 0) {
      setApiError('Kişisel veri uyarısını temizlemeden adım üretilemez.');
      return;
    }

    const planStep = project.planla.steps[stepIndex];
    const currentExec = project.uygula[stepIndex];
    if (!planStep || !currentExec) return;

    const previousOutputs = project.uygula
      .slice(0, stepIndex)
      .filter((s) => s.markdownContent.trim().length > 0)
      .map((s) => ({
        stepNumber: s.stepNumber,
        title: s.title,
        markdownContent: s.markdownContent,
      }));

    setLoadingStage(`uygula-${stepIndex}`);
    try {
      const data = await callAssistantApi({
        stage: 'uygula',
        clarifyingAnswers: project.anla?.questions || [],
        planSteps: project.planla.steps,
        currentStep: planStep,
        previousStepsOutput: previousOutputs,
        revisionNote: currentExec.revisionNote || '',
      });

      const md = data.markdownContent || '';
      const extracted = extractVerifiableItems(md);
      const mergedVerifiable = Array.from(
        new Set([...(data.verifiableItems || []), ...extracted])
      );

      onUpdateProject((prev) => {
        const nextUygula = prev.uygula.map((item, idx) =>
          idx === stepIndex
            ? {
                ...item,
                markdownContent: md,
                sourcesCited: data.sourcesCited || [],
                verifiableItems: mergedVerifiable,
                status: 'generated' as const,
              }
            : item
        );
        return {
          ...prev,
          uygula: nextUygula,
          dogrula: null,
          updatedAt: new Date().toISOString(),
        };
      });
    } catch (err: unknown) {
      setApiError(
        err instanceof Error ? err.message : 'Adım çıktısı oluşturulamadı.'
      );
    } finally {
      setLoadingStage(null);
    }
  }

  function handleApproveStep(stepIndex: number) {
    const isLast = stepIndex >= project.uygula.length - 1;
    onUpdateProject((prev) => {
      const nextUygula = prev.uygula.map((item, idx) =>
        idx === stepIndex ? { ...item, status: 'approved' as const } : item
      );
      return {
        ...prev,
        uygula: nextUygula,
        activeExecutionIndex: isLast ? stepIndex : stepIndex + 1,
        currentStage: isLast ? 'dogrula' : 'uygula',
        updatedAt: new Date().toISOString(),
      };
    });

    if (isLast) {
      // Automatically trigger Stage 4 verification after approving final step
      setTimeout(() => {
        void handleRunVerification(stepIndex);
      }, 50);
    }
  }

  // Stage 4: DOĞRULA
  async function handleRunVerification(approvedLastIndex?: number) {
    setLoadingStage('dogrula');
    try {
      const outputs = project.uygula
        .filter((s, idx) =>
          approvedLastIndex !== undefined
            ? idx <= approvedLastIndex && s.markdownContent
            : s.markdownContent
        )
        .map((s) => ({
          stepNumber: s.stepNumber,
          title: s.title,
          markdownContent: s.markdownContent,
        }));

      const data = await callAssistantApi({
        stage: 'dogrula',
        previousStepsOutput: outputs,
      });

      onUpdateProject((prev) => ({
        ...prev,
        currentStage: 'dogrula',
        dogrula: {
          rows: data.rows || [],
          markdownTable: data.markdownTable || '',
          verifiableSummary: data.verifiableSummary || [],
          overallNote: data.overallNote || '',
          approved: false,
        },
        updatedAt: new Date().toISOString(),
      }));
    } catch (err: unknown) {
      setApiError(
        err instanceof Error ? err.message : 'Doğrulama denetimi yapılamadı.'
      );
    } finally {
      setLoadingStage(null);
    }
  }

  function handleApproveVerification() {
    onUpdateProject((prev) => ({
      ...prev,
      currentStage: 'teslim',
      dogrula: prev.dogrula ? { ...prev.dogrula, approved: true } : null,
      updatedAt: new Date().toISOString(),
    }));
  }

  // Stage 5: TESLİM consolidated Markdown builder
  const consolidatedMarkdown = useMemo(() => {
    const school = project.schoolName.trim() || '[Okul Adı]';
    const lines: string[] = [
      `# ${school} — ${project.title || templateMeta.label}`,
      '',
      `- **Proje Türü:** ${templateMeta.label}`,
      `- **Dönem / Tarih Aralığı:** ${project.targetPeriod || '[DOĞRULANACAK]'}`,
      `- **Koordinatör Rolü:** ${project.coordinatorRole || 'Proje Yürütücüsü'}`,
    ];

    if (project.documents.length > 0) {
      lines.push(
        `- **Referans Belgeler:** ${project.documents.map((d) => d.name).join(', ')}`
      );
    }

    lines.push('', '---', '');

    for (const step of project.uygula) {
      if (step.markdownContent) {
        lines.push(`## ${step.stepNumber}. ${step.title}`, '', step.markdownContent, '');
        if (step.sourcesCited.length > 0) {
          lines.push(`*Kaynaklar: ${step.sourcesCited.join(', ')}*`, '');
        }
      }
    }

    const allVerifiable = Array.from(
      new Set([
        ...project.uygula.flatMap((s) => s.verifiableItems),
        ...(project.dogrula?.verifiableSummary || []),
      ])
    );

    if (allVerifiable.length > 0) {
      lines.push('---', '', '## Resmî Kaynaklardan Doğrulanacak Maddeler', '');
      allVerifiable.forEach((v) => {
        lines.push(`- ${v}`);
      });
      lines.push('');
    }

    lines.push('---', '', `> **Not:** ${MANDATORY_DISCLAIMER}`);
    return lines.join('\n');
  }, [project, templateMeta]);

  async function handleCopyMarkdown() {
    try {
      await navigator.clipboard.writeText(consolidatedMarkdown);
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 2500);
    } catch {
      setApiError('Panoya kopyalama tarayıcı tarafından engellendi.');
    }
  }

  function handleDownloadMarkdown() {
    const blob = new Blob([consolidatedMarkdown], {
      type: 'text/markdown;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeFileName = (project.title || 'okul-projesi-taslagi')
      .toLowerCase()
      .replace(/[^a-z0-9ğüşıöç\s-]/gi, '')
      .trim()
      .replace(/\s+/g, '-');
    link.href = url;
    link.download = `${safeFileName || 'okul-projesi-taslagi'}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  const activeExecStep = project.uygula[project.activeExecutionIndex];

  return (
    <div className="flex-1 min-w-0 flex flex-col">
      <StageStepper
        project={project}
        onSelectStage={(stage: WorkflowStage) =>
          onUpdateProject((prev) => ({ ...prev, currentStage: stage }))
        }
      />

      <div className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-8 sm:py-8 space-y-6">
        {/* Project Context Masthead (No-print on teslim? Keep visible on screen, hide controls on print) */}
        <div className="no-print flex flex-wrap items-baseline justify-between gap-4 border-b border-[#E4DDD0] pb-4">
          <div className="space-y-1">
            <p className="font-mono text-xs text-[#57534E]">
              {project.schoolName.trim() || '[Okul Adı]'} · {templateMeta.shortLabel}
              {project.documents.length > 0 &&
                ` · ${project.documents.length} kaynak belge`}
            </p>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917]">
              {project.title || templateMeta.defaultTitle}
            </h1>
          </div>

          <button
            type="button"
            onClick={onOpenDocumentsView}
            className="text-xs font-medium text-[#1E3A8A] hover:underline whitespace-nowrap"
          >
            Kaynak Belgeleri Yönet ({project.documents.length})
          </button>
        </div>

        {/* Live KVKK / Prompt Injection Banner */}
        <div className="no-print">
          <PrivacyBanner
            findings={privacyFindings}
            hasInjection={hasInjection}
            onAnonymize={handleAnonymizeAll}
          />
        </div>

        {/* API Error Banner */}
        {apiError && (
          <div
            role="alert"
            className="no-print flex items-start justify-between gap-4 rounded-lg border border-[#DC2626]/40 bg-[#FEF2F2] p-4 text-sm text-[#991B1B]"
          >
            <div className="flex items-start gap-2.5">
              <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{apiError}</span>
            </div>
            <button
              type="button"
              onClick={() => setApiError(null)}
              className="text-xs font-medium underline shrink-0"
            >
              Kapat
            </button>
          </div>
        )}

        <AnimatePresence mode="wait">
          {/* ==================== STAGE 1: ANLA ==================== */}
          {project.currentStage === 'anla' && (
            <motion.section
              key="stage-anla"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="space-y-6"
            >
              <div className="rounded-xl border border-[#E4DDD0] bg-white p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
                      01. Proje Bilgileri ve Hedef Tanımı (ANLA)
                    </h2>
                    <p className="mt-0.5 text-xs text-[#57534E]">
                      Hedefinizi yazın; asistan 1–2 cümleyle özetleyip eksik varsa
                      en fazla 3 soru sorsun.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleFillSampleGoal}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-1.5 text-xs font-medium text-[#1C1917] hover:bg-[#F3EFE6] whitespace-nowrap"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#1E3A8A]" />
                    Örnek Senaryo Doldur
                  </button>
                </div>

                {/* Template Selector */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-[#1C1917]">
                    Proje Türü
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {PROJECT_TEMPLATES.map((tpl) => {
                      const selected = project.templateId === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => handleTemplateChange(tpl.id)}
                          className={`rounded-lg border px-3 py-2.5 text-left transition-colors ${
                            selected
                              ? 'border-[#1E3A8A] bg-[#1E3A8A]/5 text-[#1E3A8A]'
                              : 'border-[#E4DDD0] bg-[#FBF9F5] text-[#57534E] hover:border-[#D6CEBE] hover:text-[#1C1917]'
                          }`}
                        >
                          <p className="text-xs font-semibold">{tpl.shortLabel}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* School & Metadata Grid */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="school-name"
                      className="block text-xs font-semibold text-[#1C1917]"
                    >
                      Okul Adı
                    </label>
                    <input
                      id="school-name"
                      type="text"
                      value={project.schoolName}
                      onChange={(e) =>
                        onUpdateProject((p) => ({
                          ...p,
                          schoolName: e.target.value,
                        }))
                      }
                      placeholder="[Okul Adı] veya kurum adını yazın"
                      className="w-full rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1E3A8A] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="project-title"
                      className="block text-xs font-semibold text-[#1C1917]"
                    >
                      Proje Dosya Başlığı
                    </label>
                    <input
                      id="project-title"
                      type="text"
                      value={project.title}
                      onChange={(e) =>
                        onUpdateProject((p) => ({ ...p, title: e.target.value }))
                      }
                      placeholder="Örn. TÜBİTAK 4006 Bilim Fuarı Planı"
                      className="w-full rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1E3A8A] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="target-period"
                      className="block text-xs font-semibold text-[#1C1917]"
                    >
                      Hedef Tarih / Dönem
                    </label>
                    <input
                      id="target-period"
                      type="text"
                      value={project.targetPeriod}
                      onChange={(e) =>
                        onUpdateProject((p) => ({
                          ...p,
                          targetPeriod: e.target.value,
                        }))
                      }
                      placeholder="Örn. Bahar Dönemi / Mayıs 2027"
                      className="w-full rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1E3A8A] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="coordinator-role"
                      className="block text-xs font-semibold text-[#1C1917]"
                    >
                      Koordinatör Rolü (Kişisel Ad Yazmayın)
                    </label>
                    <input
                      id="coordinator-role"
                      type="text"
                      value={project.coordinatorRole}
                      onChange={(e) =>
                        onUpdateProject((p) => ({
                          ...p,
                          coordinatorRole: e.target.value,
                        }))
                      }
                      placeholder="Örn. Proje Yürütücüsü Öğretmen"
                      className="w-full rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1E3A8A] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                {/* Goal Textarea */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="project-goal"
                    className="block text-xs font-semibold text-[#1C1917]"
                  >
                    Proje Hedefi ve İstenen Hazırlıklar
                  </label>
                  <textarea
                    id="project-goal"
                    rows={4}
                    value={project.goal}
                    onChange={(e) =>
                      onUpdateProject((p) => ({ ...p, goal: e.target.value }))
                    }
                    placeholder="Örn. Okulumuzda düzenlenecek TÜBİTAK 4006 Bilim Fuarı için hazırlık takvimi, görev listesi, başvuru kontrol listesi ve öğretmen/veli duyuru taslağı hazırlamak istiyorum..."
                    className="w-full rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2.5 text-sm leading-relaxed text-[#1C1917] focus:border-[#1E3A8A] focus:bg-white focus:outline-none"
                  />
                  <p className="text-[11px] text-[#78716C]">
                    Hatırlatma: Öğrenci adı, T.C. kimlik no, telefon veya adres
                    paylaşmayın. Roller için &ldquo;Öğrenci 1&rdquo;, &ldquo;Danışman
                    Öğretmen A&rdquo; ifadelerini kullanın.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="text-xs text-[#57534E]">
                    {project.documents.length > 0
                      ? `Birincil kaynak olarak ${project.documents.length} ekli belge kullanılacak.`
                      : 'İsterseniz sol panelden çağrı metni yükleyebilirsiniz.'}
                  </span>
                  <button
                    type="button"
                    onClick={handleRunAnla}
                    disabled={loadingStage === 'anla' || privacyFindings.length > 0}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A8A] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#172E6E] disabled:opacity-50"
                  >
                    {loadingStage === 'anla' ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Hedef Analiz Ediliyor...
                      </>
                    ) : (
                      <>
                        Hedefi Analiz Et
                        <ArrowRight className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* ANLA AI Output */}
              {project.anla && (
                <div className="rounded-xl border border-[#E4DDD0] bg-white p-5 sm:p-6 space-y-5">
                  {project.anla.outOfScopeMessage ? (
                    <div className="rounded-lg border border-[#D97706]/40 bg-[#FFFBEB] p-4 text-sm text-[#78350F]">
                      <p className="font-semibold">Görev Alanı Hatırlatması</p>
                      <p className="mt-1">{project.anla.outOfScopeMessage}</p>
                    </div>
                  ) : (
                    <>
                      <div className="space-y-1.5">
                        <p className="font-mono text-xs text-[#57534E]">
                          Hedef Özeti
                          {project.anla.sourcesUsed.length > 0 &&
                            ` · Kaynak: ${project.anla.sourcesUsed.join(', ')}`}
                        </p>
                        <p className="text-base leading-relaxed text-[#1C1917]">
                          {project.anla.summary}
                        </p>
                      </div>

                      {project.anla.questions.length > 0 && (
                        <div className="space-y-4 border-t border-[#F3EFE6] pt-4">
                          <h3 className="text-sm font-semibold text-[#1C1917]">
                            Eksik Bilgileri Netleştirmek İçin Sorular (En Fazla 3)
                          </h3>
                          <div className="space-y-3">
                            {project.anla.questions.map((q, idx) => (
                              <div key={q.id} className="space-y-1.5">
                                <label className="block text-xs font-medium text-[#1C1917]">
                                  <span className="font-mono text-[#1E3A8A] mr-1.5">
                                    0{idx + 1}.
                                  </span>
                                  {q.question}
                                </label>
                                <input
                                  type="text"
                                  value={q.answer}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    onUpdateProject((prev) => ({
                                      ...prev,
                                      anla: prev.anla
                                        ? {
                                            ...prev.anla,
                                            questions: prev.anla.questions.map((item) =>
                                              item.id === q.id
                                                ? { ...item, answer: val }
                                                : item
                                            ),
                                          }
                                        : null,
                                    }));
                                  }}
                                  placeholder={
                                    q.hint || 'Kısa yanıtınızı yazın (kişisel veri girmeyin)'
                                  }
                                  className="w-full rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1E3A8A] focus:bg-white focus:outline-none"
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="flex justify-end border-t border-[#F3EFE6] pt-4">
                        <button
                          type="button"
                          onClick={() => handleGeneratePlan()}
                          disabled={
                            loadingStage === 'planla' || privacyFindings.length > 0
                          }
                          className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A8A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#172E6E] disabled:opacity-50"
                        >
                          {loadingStage === 'planla' ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" />
                              Adım Planı Oluşturuluyor...
                            </>
                          ) : (
                            <>
                              Planlama Aşamasına Geç
                              <ArrowRight className="h-3.5 w-3.5" />
                            </>
                          )}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </motion.section>
          )}

          {/* ==================== STAGE 2: PLANLA ==================== */}
          {project.currentStage === 'planla' && (
            <motion.section
              key="stage-planla"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="rounded-xl border border-[#E4DDD0] bg-white p-5 sm:p-6 space-y-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F3EFE6] pb-4">
                <div className="space-y-1">
                  <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
                    02. Numaralı Çalışma Planı ve Onay (PLANLA)
                  </h2>
                  <p className="text-xs text-[#57534E]">
                    Onayınız olmadan uygulama aşamasına geçilmez. Planı
                    inceleyip onaylayın veya değişiklik isteyin.
                  </p>
                </div>

                {project.planla?.sourcesUsed &&
                  project.planla.sourcesUsed.length > 0 && (
                    <span className="font-mono text-xs text-[#57534E]">
                      Kaynak: {project.planla.sourcesUsed.join(', ')}
                    </span>
                  )}
              </div>

              {loadingStage === 'planla' ? (
                <div className="flex items-center justify-center gap-3 py-12 text-sm text-[#57534E]">
                  <Loader2 className="h-5 w-5 animate-spin text-[#1E3A8A]" />
                  Numaralı çalışma adımları hazırlanıyor...
                </div>
              ) : project.planla ? (
                <>
                  <ol className="divide-y divide-[#E4DDD0] rounded-lg border border-[#E4DDD0] bg-[#FBF9F5]">
                    {project.planla.steps.map((step) => (
                      <li key={step.stepNumber} className="p-4 flex gap-4">
                        <span className="font-mono text-sm font-semibold tabular-nums text-[#1E3A8A]">
                          0{step.stepNumber}.
                        </span>
                        <div className="space-y-1">
                          <p className="text-sm font-semibold text-[#1C1917]">
                            {step.title}
                            <span className="ml-2 font-mono text-xs font-normal text-[#57534E]">
                              · {DELIVERABLE_LABELS[step.deliverableType] || 'Belge'}
                            </span>
                          </p>
                          <p className="text-xs leading-relaxed text-[#57534E]">
                            {step.description}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>

                  <div className="rounded-lg border border-[#E4DDD0] bg-[#F3EFE6]/60 p-4 space-y-4">
                    <p className="text-sm font-semibold text-[#1C1917]">
                      {project.planla.approvalPrompt}
                    </p>

                    {showPlanRevisionBox && (
                      <div className="space-y-2">
                        <textarea
                          rows={3}
                          value={project.planla.revisionNote}
                          onChange={(e) => {
                            const val = e.target.value;
                            onUpdateProject((p) => ({
                              ...p,
                              planla: p.planla
                                ? { ...p.planla, revisionNote: val }
                                : null,
                            }));
                          }}
                          placeholder="Planda nelerin değişmesini istersiniz? (Örn. Bütçe hazırlık listesi adımı da ekle...)"
                          className="w-full rounded-lg border border-[#D6CEBE] bg-white px-3 py-2 text-xs text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setShowPlanRevisionBox(false)}
                            className="px-3 py-1.5 text-xs text-[#57534E] hover:text-[#1C1917]"
                          >
                            Vazgeç
                          </button>
                          <button
                            type="button"
                            onClick={() => handleGeneratePlan()}
                            disabled={privacyFindings.length > 0}
                            className="inline-flex items-center gap-1.5 rounded-md bg-[#1C1917] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#292524]"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            Planı Güncelle
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setShowPlanRevisionBox((v) => !v)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6CEBE] bg-white px-4 py-2 text-xs font-semibold text-[#1C1917] hover:bg-[#FBF9F5]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Değiştir
                      </button>

                      <button
                        type="button"
                        onClick={handleApprovePlan}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A8A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#172E6E]"
                      >
                        <Check className="h-4 w-4" />
                        Evet, Planı Onayla ve Başla
                      </button>
                    </div>
                  </div>
                </>
              ) : null}
            </motion.section>
          )}

          {/* ==================== STAGE 3: UYGULA ==================== */}
          {project.currentStage === 'uygula' && (
            <motion.section
              key="stage-uygula"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="space-y-5"
            >
              {/* Step selector tabs */}
              <div className="rounded-xl border border-[#E4DDD0] bg-white p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
                    03. Sıralı Adım Uygulama (UYGULA)
                  </h2>
                  <span className="font-mono text-xs tabular-nums text-[#57534E]">
                    {project.uygula.filter((s) => s.status === 'approved').length}/
                    {project.uygula.length} adım onaylandı
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {project.uygula.map((step, idx) => {
                    const isPrevApproved =
                      idx === 0 || project.uygula[idx - 1]?.status === 'approved';
                    const isActive = idx === project.activeExecutionIndex;

                    return (
                      <button
                        key={step.stepNumber}
                        type="button"
                        disabled={!isPrevApproved}
                        onClick={() =>
                          isPrevApproved &&
                          onUpdateProject((p) => ({
                            ...p,
                            activeExecutionIndex: idx,
                          }))
                        }
                        className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          isActive
                            ? 'border-[#1E3A8A] bg-[#1E3A8A] text-white'
                            : step.status === 'approved'
                              ? 'border-[#15803D]/35 bg-[#F0FDF4] text-[#15803D]'
                              : isPrevApproved
                                ? 'border-[#D6CEBE] bg-[#FBF9F5] text-[#1C1917] hover:bg-[#F3EFE6]'
                                : 'cursor-not-allowed border-[#E4DDD0] bg-[#FBF9F5] text-[#A8A29E]'
                        }`}
                      >
                        <span className="font-mono tabular-nums">
                          0{step.stepNumber}.
                        </span>
                        <span className="max-w-[160px] truncate">{step.title}</span>
                        {step.status === 'approved' ? (
                          <Check className="h-3 w-3 shrink-0" />
                        ) : !isPrevApproved ? (
                          <Lock className="h-3 w-3 shrink-0" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Step Card */}
              {activeExecStep && (
                <div className="rounded-xl border border-[#E4DDD0] bg-white p-5 sm:p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F3EFE6] pb-4">
                    <div className="space-y-1">
                      <p className="font-mono text-xs text-[#57534E]">
                        Adım 0{activeExecStep.stepNumber} / 0{project.uygula.length}
                        {activeExecStep.status === 'approved' && ' · Onaylandı'}
                      </p>
                      <h3 className="font-serif text-xl font-semibold text-[#1C1917]">
                        {activeExecStep.title}
                      </h3>
                      <p className="text-xs text-[#57534E]">
                        {project.planla?.steps[project.activeExecutionIndex]?.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        handleGenerateStep(project.activeExecutionIndex)
                      }
                      disabled={
                        loadingStage === `uygula-${project.activeExecutionIndex}` ||
                        privacyFindings.length > 0
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3A8A] bg-white px-4 py-2 text-xs font-semibold text-[#1E3A8A] hover:bg-[#1E3A8A]/5 disabled:opacity-50 whitespace-nowrap"
                    >
                      {loadingStage === `uygula-${project.activeExecutionIndex}` ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Taslak Hazırlanıyor...
                        </>
                      ) : activeExecStep.markdownContent ? (
                        <>
                          <RefreshCw className="h-3.5 w-3.5" />
                          Adımı Yeniden Üret
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3.5 w-3.5" />
                          Bu Adımı Üret
                        </>
                      )}
                    </button>
                  </div>

                  {loadingStage === `uygula-${project.activeExecutionIndex}` ? (
                    <div className="flex flex-col items-center justify-center gap-2 py-14 text-sm text-[#57534E]">
                      <Loader2 className="h-6 w-6 animate-spin text-[#1E3A8A]" />
                      <span>
                        {activeExecStep.title} hazırlanıyor ve kaynaklar
                        denetleniyor...
                      </span>
                    </div>
                  ) : !activeExecStep.markdownContent ? (
                    <div className="rounded-lg border border-dashed border-[#D6CEBE] bg-[#FBF9F5] p-8 text-center space-y-3">
                      <p className="text-sm text-[#57534E]">
                        Bu adım henüz üretilmedi. Üretmek için yukarıdaki{' '}
                        <strong>&ldquo;Bu Adımı Üret&rdquo;</strong> düğmesine
                        tıklayın.
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* Rendered Markdown output */}
                      <div className="rounded-lg border border-[#E4DDD0] bg-[#FBF9F5]/60 p-4 sm:p-6">
                        <MarkdownRenderer content={activeExecStep.markdownContent} />
                      </div>

                      {/* Sources Cited */}
                      {activeExecStep.sourcesCited.length > 0 && (
                        <p className="font-mono text-xs text-[#57534E]">
                          Kullanılan Kaynaklar:{' '}
                          {activeExecStep.sourcesCited.join(', ')}
                        </p>
                      )}

                      {/* Extracted [DOĞRULANACAK] checklist */}
                      {activeExecStep.verifiableItems.length > 0 && (
                        <div className="rounded-lg border border-[#D97706]/40 bg-[#FFFBEB] p-4 space-y-2">
                          <div className="flex items-center gap-2 text-xs font-semibold text-[#92400E]">
                            <AlertTriangle className="h-4 w-4 shrink-0 text-[#B45309]" />
                            <span>
                              Doğrulanacak Bilgiler ({activeExecStep.verifiableItems.length}{' '}
                              madde)
                            </span>
                          </div>
                          <ul className="space-y-1 text-xs text-[#78350F]">
                            {activeExecStep.verifiableItems.map((item, idx) => (
                              <li key={idx}>• {item}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Revision & Approval Controls */}
                      <div className="space-y-3 border-t border-[#F3EFE6] pt-4">
                        <div className="space-y-1.5">
                          <label className="block text-xs font-medium text-[#57534E]">
                            Düzenleme Notu (İsteğe Bağlı — değişiklik isterseniz
                            yazıp yeniden üretebilirsiniz)
                          </label>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="text"
                              value={activeExecStep.revisionNote}
                              onChange={(e) => {
                                const val = e.target.value;
                                onUpdateProject((p) => ({
                                  ...p,
                                  uygula: p.uygula.map((item, i) =>
                                    i === p.activeExecutionIndex
                                      ? { ...item, revisionNote: val }
                                      : item
                                  ),
                                }));
                              }}
                              placeholder="Örn. Takvimi 6 haftaya yay, veli duyurusunu daha kısa tut..."
                              className="flex-1 rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-xs text-[#1C1917] focus:border-[#1E3A8A] focus:bg-white focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                handleGenerateStep(project.activeExecutionIndex)
                              }
                              disabled={!activeExecStep.revisionNote.trim()}
                              className="rounded-lg border border-[#D6CEBE] bg-white px-4 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#F3EFE6] disabled:opacity-50 whitespace-nowrap"
                            >
                              Notla Yeniden Üret
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                          <button
                            type="button"
                            onClick={() =>
                              handleApproveStep(project.activeExecutionIndex)
                            }
                            className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A8A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#172E6E]"
                          >
                            <Check className="h-4 w-4" />
                            {project.activeExecutionIndex >=
                            project.uygula.length - 1
                              ? 'Son Adımı Onayla ve Doğrulamaya Geç'
                              : 'Adımı Onayla ve Sonraki Adıma Geç'}
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </motion.section>
          )}

          {/* ==================== STAGE 4: DOĞRULA ==================== */}
          {project.currentStage === 'dogrula' && (
            <motion.section
              key="stage-dogrula"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="rounded-xl border border-[#E4DDD0] bg-white p-5 sm:p-6 space-y-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F3EFE6] pb-4">
                <div className="space-y-1">
                  <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
                    04. Kalite ve Güvenlik Doğrulaması (DOĞRULA)
                  </h2>
                  <p className="text-xs text-[#57534E]">
                    Nihai teslim öncesinde üretilen tüm taslaklar 5 zorunlu
                    kontrol ölçütüyle denetlenir.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleRunVerification()}
                  disabled={loadingStage === 'dogrula'}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3.5 py-2 text-xs font-semibold text-[#1C1917] hover:bg-[#F3EFE6] whitespace-nowrap"
                >
                  {loadingStage === 'dogrula' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  Denetimi Yeniden Çalıştır
                </button>
              </div>

              {loadingStage === 'dogrula' ? (
                <div className="flex items-center justify-center gap-3 py-14 text-sm text-[#57534E]">
                  <Loader2 className="h-5 w-5 animate-spin text-[#1E3A8A]" />
                  5 ölçütlü doğrulama tablosu hazırlanıyor...
                </div>
              ) : project.dogrula ? (
                <>
                  <div className="overflow-x-auto rounded-lg border border-[#E4DDD0]">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead>
                        <tr className="bg-[#F3EFE6] text-xs font-semibold text-[#1C1917]">
                          <th className="border-b border-[#E4DDD0] px-4 py-3">
                            Kontrol Ölçütü
                          </th>
                          <th className="border-b border-[#E4DDD0] px-4 py-3 whitespace-nowrap">
                            Durum
                          </th>
                          <th className="border-b border-[#E4DDD0] px-4 py-3">
                            Denetim Açıklaması
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E4DDD0]">
                        {project.dogrula.rows.map((row, idx) => (
                          <tr key={idx} className="bg-white">
                            <td className="px-4 py-3 font-medium text-[#1C1917]">
                              {row.criterion}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              {row.status === 'Uygun' ? (
                                <span className="inline-flex items-center gap-1.5 font-medium text-[#15803D]">
                                  <CheckCircle2 className="h-4 w-4" />
                                  Uygun
                                </span>
                              ) : row.status === 'Dikkat' ? (
                                <span className="inline-flex items-center gap-1.5 font-medium text-[#B45309]">
                                  <AlertTriangle className="h-4 w-4" />
                                  Dikkat
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 font-medium text-[#B91C1C]">
                                  <XCircle className="h-4 w-4" />
                                  Sorun Var
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-xs leading-relaxed text-[#57534E]">
                              {row.note}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {project.dogrula.overallNote && (
                    <p className="text-sm leading-relaxed text-[#292524]">
                      <strong>Genel Değerlendirme:</strong>{' '}
                      {project.dogrula.overallNote}
                    </p>
                  )}

                  {project.dogrula.verifiableSummary.length > 0 && (
                    <div className="rounded-lg border border-[#D97706]/40 bg-[#FFFBEB] p-4 space-y-2">
                      <p className="text-xs font-semibold text-[#92400E]">
                        Resmî Kaynaklardan Doğrulanması Gereken Maddeler
                      </p>
                      <ul className="space-y-1 text-xs text-[#78350F]">
                        {project.dogrula.verifiableSummary.map((item, i) => (
                          <li key={i}>• {item}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F3EFE6] pt-4">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateProject((p) => ({ ...p, currentStage: 'uygula' }))
                      }
                      className="rounded-lg border border-[#D6CEBE] bg-white px-4 py-2 text-xs font-semibold text-[#1C1917] hover:bg-[#F3EFE6]"
                    >
                      Adımlara Geri Dön ve Düzenle
                    </button>

                    <button
                      type="button"
                      onClick={handleApproveVerification}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A8A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#172E6E]"
                    >
                      <FileCheck2 className="h-4 w-4" />
                      Doğrulamayı Onayla ve Teslim Dosyasını Aç
                    </button>
                  </div>
                </>
              ) : (
                <div className="py-8 text-center">
                  <button
                    type="button"
                    onClick={() => handleRunVerification()}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A8A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#172E6E]"
                  >
                    5 Ölçütlü Denetimi Başlat
                  </button>
                </div>
              )}
            </motion.section>
          )}

          {/* ==================== STAGE 5: TESLİM ==================== */}
          {project.currentStage === 'teslim' && (
            <motion.section
              key="stage-teslim"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="space-y-5"
            >
              {/* Export Action Bar */}
              <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4DDD0] bg-white p-4">
                <div>
                  <h2 className="font-serif text-lg font-semibold text-[#1C1917]">
                    05. Nihai Taslak Dosyası (TESLİM)
                  </h2>
                  <p className="text-xs text-[#57534E]">
                    Onaylı tüm bölümler tek belgede birleştirildi.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyMarkdown}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3.5 py-2 text-xs font-semibold text-[#1C1917] hover:bg-[#F3EFE6]"
                  >
                    {copiedNotice ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#15803D]" />
                        Kopyalandı
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Metni Kopyala
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadMarkdown}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3.5 py-2 text-xs font-semibold text-[#1C1917] hover:bg-[#F3EFE6]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Markdown İndir (.md)
                  </button>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#172E6E]"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    PDF Olarak Yazdır
                  </button>
                </div>
              </div>

              {/* Printable Editorial Document Sheet */}
              <article className="print-container rounded-xl border border-[#E4DDD0] bg-white p-6 sm:p-10 space-y-6">
                <MarkdownRenderer content={consolidatedMarkdown} />
              </article>
            </motion.section>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
