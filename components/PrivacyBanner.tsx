'use client';

import React from 'react';
import { ShieldAlert, Sparkles } from 'lucide-react';
import type { PrivacyFinding } from '@/lib/privacy-guard';

interface PrivacyBannerProps {
  findings: PrivacyFinding[];
  hasInjection?: boolean;
  onAnonymize?: () => void;
}

export default function PrivacyBanner({
  findings,
  hasInjection = false,
  onAnonymize,
}: PrivacyBannerProps) {
  if (findings.length === 0 && !hasInjection) {
    return null;
  }

  return (
    <div
      role="alert"
      className="rounded-lg border border-[#D97706]/45 bg-[#FFFBEB] p-4 text-sm text-[#78350F]"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
          <div className="space-y-1.5">
            {findings.length > 0 && (
              <>
                <p className="font-semibold text-[#92400E]">
                  Kişisel Veri Uyarısı: Öğrenci veya kişiye ait hassas bilgi tespit edildi
                </p>
                <p className="text-xs leading-relaxed text-[#78350F]">
                  Bu asistan öğrenci adı, T.C. kimlik no, telefon, adres ve sağlık bilgisi
                  işlemez. Lütfen gerçek isim veya iletişim bilgileri yerine{' '}
                  <span className="font-mono font-medium">Öğrenci 1</span>,{' '}
                  <span className="font-mono font-medium">Danışman Öğretmen A</span> gibi
                  anonim ifadeler kullanın.
                </p>
                <ul className="mt-1 space-y-0.5 text-xs text-[#92400E]">
                  {findings.slice(0, 4).map((f, i) => (
                    <li key={`${f.type}-${i}`}>
                      • {f.label}: <span className="font-mono">{f.sample}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}

            {hasInjection && (
              <p className="text-xs font-medium text-[#92400E]">
                Güvenlik Notu: Metin içinde sistem talimatlarını değiştirmeye yönelik ifadeler
                algılandı. Asistan bu tür yönlendirmeleri yok sayar.
              </p>
            )}
          </div>
        </div>

        {findings.length > 0 && onAnonymize && (
          <button
            type="button"
            onClick={onAnonymize}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#D97706]/50 bg-white px-3 py-1.5 text-xs font-medium text-[#92400E] transition-colors hover:bg-[#FEF3C7] whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Otomatik Anonimleştir
          </button>
        )}
      </div>
    </div>
  );
}
