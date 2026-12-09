'use client';

import React from 'react';
import { Check, Lock } from 'lucide-react';
import { STAGE_METADATA, type ProjectWorkspace, type WorkflowStage } from '@/lib/types';

interface StageStepperProps {
  project: ProjectWorkspace;
  onSelectStage: (stage: WorkflowStage) => void;
}

export function isStageUnlocked(
  project: ProjectWorkspace,
  target: WorkflowStage
): boolean {
  if (target === 'anla') return true;
  if (target === 'planla') return Boolean(project.anla?.completed);
  if (target === 'uygula') return project.planla?.status === 'approved';
  if (target === 'dogrula') {
    return (
      project.planla?.status === 'approved' &&
      project.uygula.length > 0 &&
      project.uygula.every((s) => s.status === 'approved')
    );
  }
  if (target === 'teslim') {
    return Boolean(project.dogrula?.approved);
  }
  return false;
}

export function isStageCompleted(
  project: ProjectWorkspace,
  stage: WorkflowStage
): boolean {
  if (stage === 'anla') return Boolean(project.anla?.completed);
  if (stage === 'planla') return project.planla?.status === 'approved';
  if (stage === 'uygula') {
    return (
      project.uygula.length > 0 &&
      project.uygula.every((s) => s.status === 'approved')
    );
  }
  if (stage === 'dogrula') return Boolean(project.dogrula?.approved);
  if (stage === 'teslim') return project.currentStage === 'teslim' && Boolean(project.dogrula?.approved);
  return false;
}

export default function StageStepper({ project, onSelectStage }: StageStepperProps) {
  return (
    <div className="no-print border-b border-[#E4DDD0] bg-white">
      <div className="grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#E4DDD0]">
        {STAGE_METADATA.map((stage) => {
          const unlocked = isStageUnlocked(project, stage.id);
          const completed = isStageCompleted(project, stage.id);
          const active = project.currentStage === stage.id;

          return (
            <button
              key={stage.id}
              type="button"
              disabled={!unlocked}
              onClick={() => unlocked && onSelectStage(stage.id)}
              className={`flex flex-col items-start gap-1 px-4 py-3 text-left transition-colors ${
                active
                  ? 'bg-[#F3EFE6]/70'
                  : unlocked
                    ? 'hover:bg-[#FBF9F5]'
                    : 'cursor-not-allowed opacity-55'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span
                  className={`font-mono text-[11px] font-semibold tabular-nums tracking-wider ${
                    active ? 'text-[#1E3A8A]' : 'text-[#57534E]'
                  }`}
                >
                  {stage.number}. {stage.label}
                </span>

                {completed ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#15803D]">
                    <Check className="h-3 w-3" />
                    Onaylı
                  </span>
                ) : !unlocked ? (
                  <Lock className="h-3 w-3 text-[#78716C]" />
                ) : active ? (
                  <span className="text-[11px] font-medium text-[#1E3A8A]">
                    Aktif
                  </span>
                ) : null}
              </div>

              <span className="text-xs text-[#57534E] line-clamp-1">
                {stage.shortDesc}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
