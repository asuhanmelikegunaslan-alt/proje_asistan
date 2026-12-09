export type ProjectTemplateId =
  | 'tubitak-4006'
  | 'erasmus-plus'
  | 'okul-etkinligi'
  | 'ozel';

export type WorkflowStage =
  | 'anla'
  | 'planla'
  | 'uygula'
  | 'dogrula'
  | 'teslim';

export interface ReferenceDocument {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  kind: 'text' | 'pdf';
  textContent?: string;
  base64Data?: string;
  addedAt: string;
}

export interface ClarifyingQuestion {
  id: string;
  question: string;
  hint: string;
  answer: string;
}

export interface AnlaState {
  summary: string;
  questions: ClarifyingQuestion[];
  sourcesUsed: string[];
  outOfScopeMessage?: string;
  completed: boolean;
}

export interface PlanStep {
  stepNumber: number;
  title: string;
  description: string;
  deliverableType: 'takvim' | 'gorev-listesi' | 'kontrol-listesi' | 'duyuru' | 'diger';
}

export interface PlanlaState {
  steps: PlanStep[];
  approvalPrompt: string;
  status: 'idle' | 'pending_approval' | 'approved' | 'revision_requested';
  revisionNote: string;
  sourcesUsed: string[];
}

export interface StepExecutionResult {
  stepNumber: number;
  title: string;
  markdownContent: string;
  sourcesCited: string[];
  verifiableItems: string[];
  revisionNote: string;
  status: 'pending' | 'generated' | 'approved';
}

export interface VerificationCheckRow {
  criterion: string;
  status: 'Uygun' | 'Dikkat' | 'Sorun Var';
  note: string;
}

export interface DogrulaState {
  rows: VerificationCheckRow[];
  markdownTable: string;
  verifiableSummary: string[];
  overallNote: string;
  approved: boolean;
}

export interface ProjectWorkspace {
  id: string;
  templateId: ProjectTemplateId;
  schoolName: string;
  title: string;
  goal: string;
  targetPeriod: string;
  coordinatorRole: string;
  documents: ReferenceDocument[];
  currentStage: WorkflowStage;
  anla: AnlaState | null;
  planla: PlanlaState | null;
  uygula: StepExecutionResult[];
  activeExecutionIndex: number;
  dogrula: DogrulaState | null;
  updatedAt: string;
  createdAt: string;
}

export interface ProjectTemplateMeta {
  id: ProjectTemplateId;
  label: string;
  shortLabel: string;
  subtitle: string;
  defaultTitle: string;
  defaultGoal: string;
  defaultPeriod: string;
  defaultCoordinator: string;
  recommendedDeliverables: string[];
}

export const PROJECT_TEMPLATES: ProjectTemplateMeta[] = [
  {
    id: 'tubitak-4006',
    label: 'TÜBİTAK 4006 Bilim Fuarı',
    shortLabel: 'TÜBİTAK 4006',
    subtitle: 'Başvuru hazırlığı, alt proje takibi, görev dağılımı ve sergi duyurusu',
    defaultTitle: 'TÜBİTAK 4006 Bilim Fuarı Hazırlık Dosyası',
    defaultGoal:
      'Okulumuzda düzenlenecek TÜBİTAK 4006 Bilim Fuarı için alt proje başvuru hazırlık takvimini, danışman öğretmen görev dağılımını, başvuru kontrol listesini ve veli/öğretmen duyuru taslağını oluşturmak istiyorum.',
    defaultPeriod: '2026-2027 Eğitim Öğretim Yılı Bahar Dönemi',
    defaultCoordinator: 'Proje Yürütücüsü Öğretmen',
    recommendedDeliverables: [
      'Haftalık Hazırlık Takvimi Tablosu',
      'Komisyon ve Danışman Görev Dağılımı',
      'TÜBİTAK Başvuru Kontrol Listesi',
      'Öğretmen ve Veli Bilgilendirme Duyurusu',
    ],
  },
  {
    id: 'erasmus-plus',
    label: 'Erasmus+ Okul Eğitimi',
    shortLabel: 'Erasmus+',
    subtitle: 'KA122/KA210 başvuru süreci, ekip iş bölümü ve hazırlık takvimi',
    defaultTitle: 'Erasmus+ Okul Eğitimi Başvuru Planı',
    defaultGoal:
      'Okulumuzun Erasmus+ KA122 kısa dönem öğrenci ve öğretmen hareketliliği başvurusu için hazırlık takvimi, ekip görev listesi, evrak kontrol listesi ve okul içi duyuru taslağı hazırlamak istiyorum.',
    defaultPeriod: 'Önümüzdeki 12 Haftalık Başvuru Dönemi',
    defaultCoordinator: 'Erasmus+ Proje Koordinatörü',
    recommendedDeliverables: [
      'Başvuru Öncesi Hazırlık Takvimi',
      'Proje Ekibi Görev Listesi',
      'Resmî Evrak ve Ortaklık Kontrol Listesi',
      'Personel Bilgilendirme Duyurusu',
    ],
  },
  {
    id: 'okul-etkinligi',
    label: 'Okul Etkinliği ve Şenlik',
    shortLabel: 'Okul Etkinliği',
    subtitle: 'Bilim şenliği, kariyer günü veya kültür etkinliği organizasyonu',
    defaultTitle: 'Okul Bilim ve Kültür Günü Planlaması',
    defaultGoal:
      'Okulumuzda tüm sınıfların katılımıyla gerçekleştirilecek Bilim ve Kültür Günü etkinliği için hazırlık takvimi, alan/görev dağılımı, güvenlik ve lojistik kontrol listesi ile davet duyurusu hazırlamak istiyorum.',
    defaultPeriod: 'Nisan Ayı İçerisinde (4 Haftalık Hazırlık)',
    defaultCoordinator: 'Etkinlik Düzenleme Kurulu Başkanı',
    recommendedDeliverables: [
      'Etkinlik Öncesi ve Günü Zaman Çizelgesi',
      'Öğretmen ve Kulüp Görev Listesi',
      'Lojistik ve İzin Kontrol Listesi',
      'Veli ve Öğrenci Davet Duyuru Taslağı',
    ],
  },
  {
    id: 'ozel',
    label: 'Özel Okul Projesi',
    shortLabel: 'Özel Proje',
    subtitle: 'Öğretmenin kendi ihtiyacına göre sıfırdan tanımladığı proje planı',
    defaultTitle: 'Yeni Okul Projesi Hazırlık Taslağı',
    defaultGoal: '',
    defaultPeriod: '',
    defaultCoordinator: 'Proje Koordinatörü',
    recommendedDeliverables: [
      'Proje Hazırlık Takvimi',
      'Görev Dağılım Tablosu',
      'Başvuru / Uygulama Kontrol Listesi',
      'Bilgilendirme Duyurusu',
    ],
  },
];

export const STAGE_METADATA: {
  id: WorkflowStage;
  number: string;
  label: string;
  shortDesc: string;
}[] = [
  { id: 'anla', number: '01', label: 'ANLA', shortDesc: 'Hedef özeti ve sorular' },
  { id: 'planla', number: '02', label: 'PLANLA', shortDesc: 'Adımlar ve onay' },
  { id: 'uygula', number: '03', label: 'UYGULA', shortDesc: 'Sıralı taslak üretimi' },
  { id: 'dogrula', number: '04', label: 'DOĞRULA', shortDesc: '5 ölçütlü denetim' },
  { id: 'teslim', number: '05', label: 'TESLİM', shortDesc: 'Nihai taslak ve çıktı' },
];

export const MANDATORY_DISCLAIMER =
  'Bu çıktı bir taslaktır; resmî kaynaklarla doğrulayınız.';
