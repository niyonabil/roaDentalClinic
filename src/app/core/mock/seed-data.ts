import {
  ClinicSettings,
  Patient,
  Appointment,
  DentalAct,
  Consultation,
  TreatmentPlan,
  Quote,
  Invoice,
  NoteHonoraire,
  PatientAdvance,
  Prescription,
  InsuranceClaim,
  Supplier,
  Product,
  LabOrder,
  CashTransaction,
  AuditLogEntry,
  User,
  UserAccount,
  RadiographyDocument,
  DatabaseConfig,
  CustomRole,
  DocumentTemplate,
  PrintSettings,
  CabinetTenant,
  SaaSInstanceConfig
} from '../models/dental.types';

export const INITIAL_CLINIC_SETTINGS: ClinicSettings = {
  name: 'ROA DENTAL CLINIC',
  tagline: 'Cabinet Dentaire & Chirurgie Oral - Casablanca',
  dentistName: 'Dr. Amine BERRADA',
  specialty: 'Chirurgie Dentaire & Implantologie',
  inpeNumber: '123456789',
  iceNumber: '002847382000042',
  ifNumber: '40283921',
  rcNumber: '128475',
  address: '145 Boulevard Zerktouni, 3ème étage, N°12',
  city: 'Casablanca',
  phone: '+212 522 34 56 78',
  email: 'contact@roadental.ma',
  chairs: [
    { id: 'fauteuil_1', name: 'Fauteuil 1 (Chirurgie)' },
    { id: 'fauteuil_2', name: 'Fauteuil 2 (Soins)' },
    { id: 'fauteuil_3', name: 'Fauteuil 3 (Pédodontie/Ortho)' }
  ],
  workingHours: 'Lun - Sam: 09:00 - 19:00',
  currency: 'DH',
  cnssRules: {
    consultationTnr: 100,
    extractionTnr: 150,
    compositeTnr: 200,
    endoTnr: 400,
    reimbursementRate: 80
  }
};

export const INITIAL_CABINETS: CabinetTenant[] = [
  {
    id: 'cab-casablanca',
    name: 'ROA Dental - Cabinet Principal Zerktouni',
    dentistName: 'Dr. Amine BERRADA',
    specialty: 'Chirurgie Dentaire & Implantologie',
    inpeNumber: '123456789',
    iceNumber: '002847382000042',
    phone: '+212 522 34 56 78',
    city: 'Casablanca',
    address: '145 Boulevard Zerktouni, 3ème étage',
    status: 'active',
    createdAt: '2026-01-01'
  },
  {
    id: 'cab-rabat',
    name: 'ROA Dental - Cabinet Agdal Rabat',
    dentistName: 'Dr. Sophia TAZI',
    specialty: 'Orthodontie & Pedodontie',
    inpeNumber: '987654321',
    iceNumber: '003920194000088',
    phone: '+212 537 77 88 99',
    city: 'Rabat',
    address: ' Avenue de France, Agdal',
    status: 'active',
    createdAt: '2026-03-15'
  }
];

export const INITIAL_USERS: User[] = [
  { id: 'usr-1', name: 'Dr. Amine Berrada', email: 'dr.berrada@roadental.ma', role: 'admin' },
  { id: 'usr-2', name: 'Dr. Sophia Tazi', email: 'dr.tazi@roadental.ma', role: 'dentist' },
  { id: 'usr-3', name: 'Meryem Alami', email: 'meryem.assistante@roadental.ma', role: 'assistant' },
  { id: 'usr-4', name: 'Khadija Bennani', email: 'reception@roadental.ma', role: 'receptionist' },
  { id: 'usr-5', name: 'Youssef El Fassi', email: 'compta@roadental.ma', role: 'accountant' }
];

export const INITIAL_ROLES: CustomRole[] = [
  {
    id: 'role-admin',
    code: 'admin',
    name: 'Administrateur Général',
    description: 'Accès complet à tous les modules, paramètres du cabinet, gestion des utilisateurs et rôles',
    isSystem: true,
    permissions: [
      'view_dashboard',
      'manage_patients',
      'view_patients',
      'manage_appointments',
      'manage_clinical',
      'manage_invoices',
      'manage_treasury',
      'manage_stock',
      'manage_settings',
      'manage_database',
      'control_waiting_room',
      'manage_radiology',
      'manage_documents_templates',
      'manage_users_roles'
    ]
  },
  {
    id: 'role-dentist',
    code: 'dentist',
    name: 'Chirurgien Dentiste',
    description: 'Accès clinique complet, consultations, soins, ordonnances, devis et radiologie',
    isSystem: true,
    permissions: [
      'view_dashboard',
      'manage_patients',
      'view_patients',
      'manage_appointments',
      'manage_clinical',
      'manage_invoices',
      'control_waiting_room',
      'manage_radiology',
      'manage_documents_templates'
    ]
  },
  {
    id: 'role-receptionist',
    code: 'receptionist',
    name: 'Secrétaire / Réceptionniste',
    description: 'Gestion de l\'accueil, rendez-vous, facturation, encaissement et salle d\'attente',
    isSystem: true,
    permissions: [
      'view_dashboard',
      'manage_patients',
      'view_patients',
      'manage_appointments',
      'manage_invoices',
      'manage_treasury',
      'control_waiting_room',
      'manage_documents_templates'
    ]
  },
  {
    id: 'role-assistant',
    code: 'assistant',
    name: 'Assistant(e) Dentaire',
    description: 'Gestion du stock, stérilisation, imagerie et appel des patients en salle d\'attente',
    isSystem: true,
    permissions: [
      'view_dashboard',
      'view_patients',
      'manage_appointments',
      'manage_stock',
      'control_waiting_room',
      'manage_radiology'
    ]
  },
  {
    id: 'role-accountant',
    code: 'accountant',
    name: 'Comptable / Gestionnaire Caisse',
    description: 'Suivi de la caisse, des règlements, dépense et feuilles de soins AMO/CNSS',
    isSystem: true,
    permissions: [
      'view_dashboard',
      'manage_invoices',
      'manage_treasury'
    ]
  }
];

export const INITIAL_USER_ACCOUNTS: UserAccount[] = [
  {
    id: 'usr-acc-adminsystem',
    username: 'adminsystem',
    passwordHash: 'admin123',
    name: 'Administrateur Système',
    email: 'admin@roadental.ma',
    role: 'admin',
    roleTitle: 'Administrateur Général & Direction Cabinet (Master)',
    phone: '+212 600 00 00 00',
    active: true,
    permissions: [
      'view_dashboard',
      'manage_patients',
      'view_patients',
      'manage_appointments',
      'manage_clinical',
      'manage_invoices',
      'manage_treasury',
      'manage_stock',
      'manage_settings',
      'manage_database',
      'control_waiting_room',
      'manage_radiology',
      'manage_documents_templates',
      'manage_users_roles'
    ]
  }
];

export const INITIAL_SAAS_CONFIG: SaaSInstanceConfig = {
  activeTenantId: 'cab-roadental-casa',
  systemMode: 'saas_cloud',
  globalEncryptionEnabled: true,
  lastMasterBackup: new Date().toISOString().split('T')[0],
  tenants: [
    {
      id: 'cab-roadental-casa',
      tenantCode: 'CAB-CASABLANCA-01',
      cabinetName: 'Cabinet Dentaire Dr. Amine Berrada',
      dentistInCharge: 'Dr. Amine Berrada',
      specialty: 'Chirurgie Dentaire & Implantologie',
      inpeNumber: '001234567',
      iceNumber: '001928374000032',
      ifNumber: '45892100',
      contactEmail: 'contact@roadental.ma',
      contactPhone: '+212 522 98 76 54',
      city: 'Casablanca',
      address: 'Angle Bd Zerktouni & Rue d\'Alger, 3ème Étage',
      dbEngine: 'cloud_firestore',
      dbHost: 'firestore.googleapis.com',
      dbPort: 443,
      dbName: 'ai-studio-roadental-1d531b4e-24fc-4ca4-9a9d-6a8b47bb994b',
      dbUser: 'applet-service-account',
      firestoreProjectId: 'ai-studio-roadental-1d531b4e-24fc-4ca4-9a9d-6a8b47bb994b',
      firestoreDatabaseId: '(default)',
      collectionPrefix: 'tenant_cab_casablanca_01',
      sslEnabled: true,
      status: 'active',
      isPrimary: true,
      storageUsedMb: 14.8,
      maxStorageMb: 5000,
      lastSyncTimestamp: new Date().toISOString(),
      createdAt: '2026-01-01'
    },
    {
      id: 'cab-roadental-rabat',
      tenantCode: 'CAB-RABAT-AGDAL',
      cabinetName: 'Cabinet d\'Orthodontie & Esthétique Agdal',
      dentistInCharge: 'Dr. Sofia Tazi',
      specialty: 'Orthodontie & Dentisterie Esthétique',
      inpeNumber: '007891234',
      iceNumber: '002839401000045',
      ifNumber: '58920114',
      contactEmail: 'contact@cabinet-agdal.ma',
      contactPhone: '+212 537 77 88 99',
      city: 'Rabat',
      address: 'Avenue de France, Agdal, Rabat',
      dbEngine: 'postgresql',
      dbHost: 'db-rabat.roadental-cloud.ma',
      dbPort: 5432,
      dbName: 'cabinet_rabat_prod',
      dbUser: 'rabat_admin',
      collectionPrefix: 'tenant_cab_rabat_agdal',
      sslEnabled: true,
      status: 'active',
      isPrimary: false,
      storageUsedMb: 8.2,
      maxStorageMb: 5000,
      lastSyncTimestamp: new Date().toISOString(),
      createdAt: '2026-02-15'
    }
  ]
};

export const INITIAL_PRINT_SETTINGS: PrintSettings = {
  defaultPaperSize: 'A4',
  showHeader: true,
  showFooter: true,
  showLogo: true,
  showWatermark: true,
  marginTopMm: 10,
  marginBottomMm: 10,
  marginLeftMm: 10,
  marginRightMm: 10,
  clinicHeaderStyle: 'standard',
  footerNotice: 'Document émis par le système informatique certifié du Cabinet Dentaire. Ne pas jeter sur la voie publique.'
};

export const INITIAL_DOCUMENT_TEMPLATES: DocumentTemplate[] = [
  {
    id: 'tmpl-facture-a4',
    title: 'Facture Officielle avec Détail des Actes (Format A4)',
    category: 'facture',
    paperSize: 'A4',
    orientation: 'portrait',
    showHeader: true,
    showFooter: true,
    showWatermark: true,
    isDefault: true,
    createdAt: '2026-01-01',
    bodyTemplate: `
      <div class="mb-6">
        <div class="flex justify-between items-start border-b border-slate-200 pb-4">
          <div>
            <h2 class="text-xl font-bold text-slate-800 uppercase">FACTURE N° {{DOCUMENT_NO}}</h2>
            <p class="text-xs text-slate-600 font-medium mt-1">Date d'émission: <strong>{{DATE}}</strong></p>
          </div>
          <div class="text-right bg-slate-50 p-3 rounded border border-slate-200">
            <p class="text-xs font-bold text-slate-700">PATIENT(E) :</p>
            <p class="text-sm font-black text-slate-900">{{PATIENT_NAME}}</p>
            <p class="text-xs text-slate-600">CIN: {{PATIENT_CIN}} | Tél: {{PATIENT_PHONE}}</p>
          </div>
        </div>
      </div>

      <div class="my-6">
        {{TABLE_CONTENT}}
      </div>

      <div class="flex justify-end mt-6">
        <div class="w-64 bg-slate-50 p-4 rounded border border-slate-200 space-y-2">
          <div class="flex justify-between text-xs text-slate-600">
            <span>Montant Total HT/TTC:</span>
            <span class="font-bold text-slate-900">{{TOTAL_AMOUNT}} DH</span>
          </div>
          <div class="flex justify-between text-xs text-slate-600">
            <span>Montant Réglé:</span>
            <span class="font-bold text-emerald-600">{{PAID_AMOUNT}} DH</span>
          </div>
          <div class="flex justify-between text-sm font-black text-slate-900 border-t border-slate-300 pt-2">
            <span>Reste à Payer:</span>
            <span class="text-red-600">{{REMAINING_AMOUNT}} DH</span>
          </div>
        </div>
      </div>
    `
  },
  {
    id: 'tmpl-ordonnance-a5',
    title: 'Ordonnance Médicale Standard (Format A5)',
    category: 'ordonnance',
    paperSize: 'A5',
    orientation: 'portrait',
    showHeader: true,
    showFooter: true,
    showWatermark: false,
    isDefault: true,
    createdAt: '2026-01-01',
    bodyTemplate: `
      <div class="my-4 text-right">
        <p class="text-xs text-slate-600">Casablanca, le <strong>{{DATE}}</strong></p>
      </div>

      <div class="my-3 p-2 bg-slate-50 border border-slate-200 rounded">
        <p class="text-xs font-bold text-slate-800">Ordonnance pour : <span class="text-sm font-black text-blue-900">{{PATIENT_NAME}}</span> ({{PATIENT_AGE}} ans)</p>
      </div>

      <div class="my-6 min-h-[180px]">
        <h3 class="text-sm font-bold text-slate-800 underline mb-3">Prescription Médicale :</h3>
        <div class="space-y-4">
          {{PRESCRIPTION_LINES}}
        </div>
      </div>

      <div class="mt-8 flex justify-end">
        <div class="text-center w-48 border-t border-slate-300 pt-2">
          <p class="text-xs font-bold text-slate-800">Signature & Cachet du Médecin</p>
          <p class="text-[10px] text-slate-500 mt-1">{{DOCTOR_NAME}}</p>
        </div>
      </div>
    `
  },
  {
    id: 'tmpl-honoraires-a4',
    title: 'Note d\'Honoraires Officielle CNSS / CNOPS / Assurance (Format A4)',
    category: 'note_honoraires',
    paperSize: 'A4',
    orientation: 'portrait',
    showHeader: true,
    showFooter: true,
    showWatermark: true,
    isDefault: true,
    createdAt: '2026-01-01',
    bodyTemplate: `
      <div class="mb-6 text-center border-b pb-4">
        <h2 class="text-2xl font-black text-slate-900 uppercase">NOTE D'HONORAIRES ET DE SOINS DENTAIRES</h2>
        <p class="text-xs text-slate-600 font-medium">Conforme à la Nomenclature Générale des Actes Professionnels (NGAP/TNR)</p>
      </div>

      <div class="grid grid-cols-2 gap-4 my-6 p-4 bg-slate-50 rounded border border-slate-200 text-xs">
        <div>
          <p class="font-bold text-slate-700">MÉDECIN TRAITANT :</p>
          <p class="font-black text-slate-900 text-sm">{{DOCTOR_NAME}}</p>
          <p class="text-slate-600">INPE: {{CLINIC_INPE}} | ICE: {{CLINIC_ICE}}</p>
        </div>
        <div>
          <p class="font-bold text-slate-700">PATIENT(E) / ASSURÉ(E) :</p>
          <p class="font-black text-slate-900 text-sm">{{PATIENT_NAME}}</p>
          <p class="text-slate-600">CIN: {{PATIENT_CIN}} | Mutuelle: {{PATIENT_MUTUELLE}}</p>
        </div>
      </div>

      <div class="my-6">
        {{TABLE_CONTENT}}
      </div>

      <div class="my-6 p-4 bg-blue-50 border border-blue-200 rounded flex justify-between items-center">
        <div>
          <p class="text-xs text-blue-900 font-bold">Certification des Soins :</p>
          <p class="text-[11px] text-blue-800">Je soussigné certifie avoir dispensé les actes ci-dessus indiqués.</p>
        </div>
        <div class="text-right">
          <p class="text-xs text-slate-500">Montant Total perçu :</p>
          <p class="text-xl font-black text-slate-900">{{TOTAL_AMOUNT}} DH</p>
        </div>
      </div>
    `
  },
  {
    id: 'tmpl-certificat-a5',
    title: 'Certificat Médical de Présence / Repos (Format A5)',
    category: 'certificat',
    paperSize: 'A5',
    orientation: 'portrait',
    showHeader: true,
    showFooter: true,
    showWatermark: false,
    isDefault: true,
    createdAt: '2026-01-01',
    bodyTemplate: `
      <div class="text-center my-6">
        <h2 class="text-xl font-black text-slate-900 uppercase tracking-wide border-b-2 border-slate-800 inline-block pb-1">CERTIFICAT MÉDICAL</h2>
      </div>

      <div class="my-6 text-xs leading-relaxed text-slate-800 space-y-4">
        <p>Je soussigné, <strong>{{DOCTOR_NAME}}</strong>, docteur en chirurgie dentaire, certifie avoir examiné ce jour :</p>
        <p class="text-sm font-black text-blue-900 p-2 bg-slate-50 border rounded text-center">M. / Mme / Mlle : {{PATIENT_NAME}} (CIN: {{PATIENT_CIN}})</p>
        <p>Et que son état de santé bucco-dentaire a nécessité des soins médico-chirurgicaux au cabinet.</p>
        <p>En foi de quoi, ce certificat lui est délivré pour servir et valoir ce que de droit.</p>
      </div>

      <div class="mt-8 flex justify-between items-end">
        <p class="text-xs text-slate-600">Fait à Casablanca, le {{DATE}}</p>
        <div class="text-center w-48 border-t border-slate-300 pt-2">
          <p class="text-xs font-bold text-slate-800">Signature et Cachet du Médecin</p>
        </div>
      </div>
    `
  }
];



export const INITIAL_DATABASE_CONFIG: DatabaseConfig = {
  engine: 'cloud_firestore',
  dbName: 'gen-lang-client-0995817677 (Firestore Cloud)',
  autoSave: true,
  lastBackupDate: new Date().toISOString().split('T')[0],
  totalRecordsCount: 0
};

// ZERO DEMO DATA / REAL PRODUCTION INSTANCE STATE
export const INITIAL_PATIENTS: Patient[] = [];
export const INITIAL_APPOINTMENTS: Appointment[] = [];
export const INITIAL_CONSULTATIONS: Consultation[] = [];
export const INITIAL_TREATMENT_PLANS: TreatmentPlan[] = [];
export const INITIAL_QUOTES: Quote[] = [];
export const INITIAL_INVOICES: Invoice[] = [];
export const INITIAL_NOTES_HONORAIRE: NoteHonoraire[] = [];
export const INITIAL_PATIENT_ADVANCES: PatientAdvance[] = [];
export const INITIAL_PRESCRIPTIONS: Prescription[] = [];
export const INITIAL_INSURANCE_CLAIMS: InsuranceClaim[] = [];
export const INITIAL_PRODUCTS: Product[] = [];
export const INITIAL_LAB_ORDERS: LabOrder[] = [];
export const INITIAL_CASH_TRANSACTIONS: CashTransaction[] = [];
export const INITIAL_RADIOGRAPHIES: RadiographyDocument[] = [];
export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [];

export const INITIAL_SUPPLIERS: Supplier[] = [
  { id: 'sup-1', name: 'Dental Depot Maroc', contactPerson: 'Karim Othmani', phone: '+212 522 11 22 33', email: 'orders@dentaldepot.ma', city: 'Casablanca', category: 'Consommables & Anesthésie' },
  { id: 'sup-2', name: 'Henry Schein MA', contactPerson: 'Sara Mansouri', phone: '+212 522 44 55 66', email: 'contact@henryschein.ma', city: 'Casablanca', category: 'Matériel Chirurgical & Implants' }
];

export const DENTAL_ACTS_CATALOG: DentalAct[] = [
  { id: 'act-101', code: 'ACT-101', codeNGAP: 'C', name: 'Consultation & Bilan Bucco-Dentaire', category: 'Consultation', priceDefault: 200, tnrAmount: 100, description: 'Examen clinique complet et établissement du plan de traitement' },
  { id: 'act-102', code: 'ACT-102', codeNGAP: 'DTR', name: 'Détartrage & Polissage Sus/Sous-Gingival', category: 'Consultation', priceDefault: 400, tnrAmount: 200, description: 'Elimination du tartre aux ultrasons et polissage des surfaces' },
  { id: 'act-103', code: 'ACT-103', codeNGAP: 'RAD', name: 'Radiographie Rétro-Alvéolaire Numérique', category: 'Radiologie', priceDefault: 100, tnrAmount: 50, description: 'Cliché radiologique intra-buccin' },
  { id: 'act-201', code: 'ACT-201', codeNGAP: 'SC', name: 'Obturation Résine Composite 1-2 Faces', category: 'Soins', priceDefault: 350, tnrAmount: 180, description: 'Restauration esthétique photopolymérisable' },
  { id: 'act-202', code: 'ACT-202', codeNGAP: 'SC3', name: 'Restauration Composite Complexe (3+ Faces)', category: 'Soins', priceDefault: 500, tnrAmount: 250, description: 'Reconstitution esthétique coronaire' },
  { id: 'act-203', code: 'ACT-203', codeNGAP: 'DEV', name: 'Traitement Endodontique (Dévitalisation Mono-Radiculée)', category: 'Endodontie', priceDefault: 700, tnrAmount: 350, description: 'Parage et obturation canalaire à la gutta-percha' },
  { id: 'act-204', code: 'ACT-204', codeNGAP: 'DEV-M', name: 'Traitement Endodontique Pluri-Radiculée (Molaire)', category: 'Endodontie', priceDefault: 1200, tnrAmount: 500, description: 'Mise en forme mécanisée et obturation tridimensionnelle' },
  { id: 'act-301', code: 'ACT-301', codeNGAP: 'EXT', name: 'Extraction Dentaire Simple / Anesthésie', category: 'Chirurgie', priceDefault: 350, tnrAmount: 150, description: 'Avulsion dentaire non chirurgicale' },
  { id: 'act-302', code: 'ACT-302', codeNGAP: 'EXT-S', name: 'Extraction Chirurgicale / Dent de Sagesse Incluse', category: 'Chirurgie', priceDefault: 1500, tnrAmount: 400, description: 'Avulsion complexe avec séparation de racines' },
  { id: 'act-303', code: 'ACT-303', codeNGAP: 'IMP', name: 'Pose d\'Implant Osteointégré Titanium', category: 'Chirurgie', priceDefault: 7500, description: 'Pose d\'implant de marque certifiée' },
  { id: 'act-401', code: 'ACT-401', codeNGAP: 'CR-C', name: 'Couronne Céramo-Métallique (CCM)', category: 'Prothèse', priceDefault: 2500, tnrAmount: 1200, description: 'Restauration prothétique scellée' },
  { id: 'act-402', code: 'ACT-402', codeNGAP: 'CR-Z', name: 'Couronne Full Zircone / Esthétique', category: 'Prothèse', priceDefault: 3500, description: 'Couronne haute translucidité sans métal' }
];
