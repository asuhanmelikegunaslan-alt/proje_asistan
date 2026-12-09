'use client';

import React, { useState, useSyncExternalStore } from 'react';
import {
  PROJECT_TEMPLATES,
  type ProjectTemplateId,
  type ProjectWorkspace,
  type ReferenceDocument,
} from '@/lib/types';
import TopHeader, { type AppView } from '@/components/TopHeader';
import WorkspaceSidebar from '@/components/WorkspaceSidebar';
import WorkflowWorkspace from '@/components/WorkflowWorkspace';
import ReferenceDocumentSection from '@/components/ReferenceDocumentSection';
import {
  TemplatesGalleryView,
  UsageGuideView,
} from '@/components/TemplatesAndGuideViews';

const STORAGE_KEY = 'okul-proje-asistani:workspaces:v1';

function createBlankProject(
  templateId: ProjectTemplateId = 'tubitak-4006'
): ProjectWorkspace {
  const tpl =
    PROJECT_TEMPLATES.find((t) => t.id === templateId) || PROJECT_TEMPLATES[0];
  const fixedIso = '2026-01-01T00:00:00.000Z';

  return {
    id: `proj-default-${templateId}`,
    templateId,
    schoolName: '',
    title: tpl.defaultTitle,
    goal: tpl.defaultGoal,
    targetPeriod: tpl.defaultPeriod,
    coordinatorRole: tpl.defaultCoordinator,
    documents: [],
    currentStage: 'anla',
    anla: null,
    planla: null,
    uygula: [],
    activeExecutionIndex: 0,
    dogrula: null,
    createdAt: fixedIso,
    updatedAt: fixedIso,
  };
}

function createUniqueProject(
  templateId: ProjectTemplateId = 'tubitak-4006'
): ProjectWorkspace {
  const base = createBlankProject(templateId);
  const now = new Date().toISOString();
  return {
    ...base,
    id: `proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: now,
    updatedAt: now,
  };
}

const DEFAULT_PROJECTS: ProjectWorkspace[] = [createBlankProject('tubitak-4006')];

let cachedRaw: string | null = null;
let cachedProjects: ProjectWorkspace[] = DEFAULT_PROJECTS;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

function subscribeProjects(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      cachedRaw = null;
      listener();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

function getProjectsSnapshot(): ProjectWorkspace[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return DEFAULT_PROJECTS;
    }
    if (raw === cachedRaw) {
      return cachedProjects;
    }
    const parsed = JSON.parse(raw) as ProjectWorkspace[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      cachedRaw = raw;
      cachedProjects = parsed;
      return cachedProjects;
    }
  } catch {
    // Fallback to default workspace
  }
  return DEFAULT_PROJECTS;
}

function getProjectsServerSnapshot(): ProjectWorkspace[] {
  return DEFAULT_PROJECTS;
}

function writeProjects(next: ProjectWorkspace[]) {
  const serialized = JSON.stringify(next);
  cachedRaw = serialized;
  cachedProjects = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    // Ignore quota overflow silently
  }
  notifyListeners();
}

export default function HomePage() {
  const projects = useSyncExternalStore(
    subscribeProjects,
    getProjectsSnapshot,
    getProjectsServerSnapshot
  );
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [activeView, setActiveView] = useState<AppView>('workspace');

  const activeProject =
    projects.find((p) => p.id === selectedProjectId) || projects[0];

  function handleUpdateActiveProject(
    updater: (prev: ProjectWorkspace) => ProjectWorkspace
  ) {
    if (!activeProject) return;
    const next = projects.map((p) =>
      p.id === activeProject.id ? updater(p) : p
    );
    writeProjects(next);
  }

  function handleCreateProject(templateId: ProjectTemplateId = 'tubitak-4006') {
    const newProj = createUniqueProject(templateId);
    writeProjects([newProj, ...projects]);
    setSelectedProjectId(newProj.id);
    setActiveView('workspace');
  }

  function handleDeleteProject(id: string) {
    if (projects.length <= 1) return;
    const filtered = projects.filter((p) => p.id !== id);
    writeProjects(filtered);
    if (id === activeProject?.id && filtered[0]) {
      setSelectedProjectId(filtered[0].id);
    }
  }

  function handleAddDocument(doc: ReferenceDocument) {
    handleUpdateActiveProject((prev) => ({
      ...prev,
      documents: [...prev.documents, doc],
      updatedAt: new Date().toISOString(),
    }));
  }

  function handleRemoveDocument(docId: string) {
    handleUpdateActiveProject((prev) => ({
      ...prev,
      documents: prev.documents.filter((d) => d.id !== docId),
      updatedAt: new Date().toISOString(),
    }));
  }

  return (
    <div className="flex min-h-screen flex-col">
      <TopHeader
        activeView={activeView}
        onSelectView={setActiveView}
        onCreateProject={() => handleCreateProject('tubitak-4006')}
      />

      {activeView === 'workspace' && activeProject && (
        <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col lg:flex-row">
          <WorkspaceSidebar
            projects={projects}
            activeProjectId={activeProject.id}
            onSelectProject={(id) => {
              setSelectedProjectId(id);
              setActiveView('workspace');
            }}
            onDeleteProject={handleDeleteProject}
            onCreateProject={() => handleCreateProject('tubitak-4006')}
            activeDocuments={activeProject.documents}
            onAddDocument={handleAddDocument}
            onRemoveDocument={handleRemoveDocument}
          />
          <WorkflowWorkspace
            project={activeProject}
            onUpdateProject={handleUpdateActiveProject}
            onOpenDocumentsView={() => setActiveView('documents')}
          />
        </main>
      )}

      {activeView === 'templates' && (
        <main className="flex-1">
          <TemplatesGalleryView
            onStartWithTemplate={(tplId) => handleCreateProject(tplId)}
          />
        </main>
      )}

      {activeView === 'documents' && activeProject && (
        <main className="flex-1">
          <ReferenceDocumentSection
            projectTitle={activeProject.title}
            documents={activeProject.documents}
            onAddDocument={handleAddDocument}
            onRemoveDocument={handleRemoveDocument}
            onBackToWorkspace={() => setActiveView('workspace')}
          />
        </main>
      )}

      {activeView === 'guide' && (
        <main className="flex-1">
          <UsageGuideView onGoToWorkspace={() => setActiveView('workspace')} />
        </main>
      )}

      <footer className="no-print border-t border-[#E4DDD0] bg-[#FBF9F5] py-4 text-center text-xs text-[#78716C]">
        Okul Proje Asistanı · Üretilen tüm plan, takvim ve duyurular taslaktır;
        resmî kaynaklarla doğrulayınız.
      </footer>
    </div>
  );
}
