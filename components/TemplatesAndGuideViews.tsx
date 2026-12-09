'use client';

import React from 'react';
import { ArrowRight, BookOpen, CheckCircle2, ShieldCheck } from 'lucide-react';
import { PROJECT_TEMPLATES, STAGE_METADATA, type ProjectTemplateId } from '@/lib/types';

interface TemplatesGalleryProps {
  onStartWithTemplate: (templateId: ProjectTemplateId) => void;
}

export function TemplatesGalleryView({
  onStartWithTemplate,
}: TemplatesGalleryProps) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8 space-y-8">
      <div className="border-b border-[#E4DDD0] pb-6 space-y-2">
        <p className="font-mono text-xs tracking-wider text-[#57534E] uppercase">
          Hazır Proje Başlangıçları
        </p>
        <h1 className="font-serif text-3xl font-semibold text-[#1C1917]">
          Okul Proje Şablonları
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-[#57534E]">
          İhtiyacınıza uygun proje türünü seçin. Her şablon [Okul Adı] bilgisine
          ve yükleyeceğiniz çağrı metnine göre beş aşamalı onay akışıyla
          özelleştirilir.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {PROJECT_TEMPLATES.map((tpl) => (
          <article
            key={tpl.id}
            className="flex flex-col justify-between rounded-xl border border-[#E4DDD0] bg-white p-6 space-y-5"
          >
            <div className="space-y-3">
              <p className="font-mono text-xs text-[#57534E]">
                {tpl.shortLabel} · Çok Aşamalı Taslak
              </p>
              <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
                {tpl.label}
              </h2>
              <p className="text-sm leading-relaxed text-[#57534E]">
                {tpl.subtitle}
              </p>

              <div className="pt-2 space-y-1.5 border-t border-[#F3EFE6]">
                <p className="text-xs font-semibold text-[#1C1917]">
                  Önerilen Çıktılar:
                </p>
                <ul className="space-y-1 text-xs text-[#57534E]">
                  {tpl.recommendedDeliverables.map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#1E3A8A]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onStartWithTemplate(tpl.id)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#1E3A8A] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#172E6E]"
            >
              Bu Şablonla Proje Başlat
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}

interface UsageGuideProps {
  onGoToWorkspace: () => void;
}

export function UsageGuideView({ onGoToWorkspace }: UsageGuideProps) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-8 space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E4DDD0] pb-6">
        <div className="space-y-2">
          <p className="font-mono text-xs tracking-wider text-[#57534E] uppercase">
            Çalışma İlkeleri ve Kurallar
          </p>
          <h1 className="font-serif text-3xl font-semibold text-[#1C1917]">
            Kullanım Kılavuzu
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#57534E]">
            Okul Proje Asistanı, doğrudan kontrolsüz metin üretmek yerine
            öğretmenin her aşamada onay verdiği 5 adımlı şeffaf bir yöntem izler.
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToWorkspace}
          className="rounded-lg bg-[#1E3A8A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#172E6E] whitespace-nowrap"
        >
          Çalışma Masasına Geç
        </button>
      </div>

      <section className="space-y-4">
        <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-[#1C1917]">
          <BookOpen className="h-5 w-5 text-[#1E3A8A]" />
          Beş Aşamalı Zorunlu İş Akışı
        </h2>
        <div className="divide-y divide-[#E4DDD0] rounded-xl border border-[#E4DDD0] bg-white">
          {STAGE_METADATA.map((s) => (
            <div key={s.id} className="p-4 sm:p-5 flex gap-4">
              <span className="font-mono text-sm font-semibold tabular-nums text-[#1E3A8A]">
                {s.number}
              </span>
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-[#1C1917]">
                  {s.label} — {s.shortDesc}
                </h3>
                <p className="text-xs leading-relaxed text-[#57534E]">
                  {s.id === 'anla' &&
                    'Proje hedefiniz 1-2 cümlede özetlenir. Eksik bilgi varsa en fazla 3 netleştirici soru sorulur.'}
                  {s.id === 'planla' &&
                    'Çalışma numaralı adımlara bölünür. Siz "Evet, Planı Onayla" demeden uygulama başlamaz.'}
                  {s.id === 'uygula' &&
                    'Onaylı adımlar sırayla üretilir. Her adım sonunda çıktıyı inceler, gerekirse revize ister ve onaylayarak ilerlersiniz.'}
                  {s.id === 'dogrula' &&
                    'Tüm taslaklar hedef uyumu, tarih tutarlılığı, sorumlu netliği, kişisel veri ve [DOĞRULANACAK] işareti açısından 5 ölçütlü tabloda denetlenir.'}
                  {s.id === 'teslim' &&
                    'Onaylı bölümler tek taslakta birleşir; sonuna resmî doğrulama uyarısı eklenir ve Markdown veya PDF olarak dışa aktarılır.'}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-[#E4DDD0] bg-white p-6 space-y-4">
        <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-[#1C1917]">
          <ShieldCheck className="h-5 w-5 text-[#15803D]" />
          Güvenlik, Gizlilik ve Doğruluk İlkeleri
        </h2>
        <ul className="space-y-2.5 text-sm leading-relaxed text-[#292524]">
          <li>
            • <strong>Kişisel Veri Koruması:</strong> Öğrenci adı, T.C. kimlik
            numarası, telefon, açık adres ve sağlık bilgisi sisteme girilmez ve
            işlenmez. Bunun yerine <span className="font-mono">Öğrenci 1</span>,{' '}
            <span className="font-mono">Danışman Öğretmen A</span> gibi roller
            kullanılır.
          </li>
          <li>
            • <strong>[DOĞRULANACAK] Etiketi:</strong> Ekli çağrı metninde
            geçmeyen veya kesin olmayan tarih, bütçe tutarı ve resmî kurallar
            asla uydurulmaz; görünür biçimde{' '}
            <span className="font-mono">[DOĞRULANACAK]</span> etiketiyle
            işaretlenir.
          </li>
          <li>
            • <strong>Yalnızca Taslak Üretimi:</strong> Asistan resmî yazı
            göndermez, başvuru sistemine kayıt yapmaz veya harcama onaylamaz;
            öğretmen kontrolünde taslak belgeler hazırlar.
          </li>
        </ul>
      </section>
    </div>
  );
}
