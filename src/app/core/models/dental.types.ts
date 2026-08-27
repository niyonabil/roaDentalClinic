export type PatientType = 'adult' | 'minor' | 'foreign';
export type Gender = 'M' | 'F';

export interface ParentGuardian {
  id: string;
  firstName: string;
  lastName: string;
  relation: 'father' | 'mother' | 'tuteur_legal' | 'autre';
  cin: string;
  phone: string;
  email?: string;
  address?: string;
  profession?: string;
  insuranceName?: string;
  insuranceMatricule?: string;
  consentSigned: boolean;
}

export interface PatientIdentification {
  type: PatientType;
  cin?: string;
  cinDeliveryDate?: string;
  passportNumber?: string;
  residenceCard?: string;
  massarCode?: string;
  birthCertificateNo?: string;
  guardianId?: string;
}

export interface EmergencyContact {
  name: string;
  relation: string;
  phone: string;
}

export interface DentalHabits {
  smoker?: boolean;
  alcohol?: boolean;
  brushingFrequency?: '1' | '2' | '3+' | 'irregular';
  brushingQuality?: 'bonne' | 'moyenne' | 'faible';
}

export interface DentalHistory {
  previousTreatments?: string;
  hasBruxism?: boolean;
  hasPeriodontitis?: boolean;
  hasOrthodonticHistory?: boolean;
  hasBleedingGums?: boolean;
  notes?: string;
}

export interface PatientInsurance {
  provider: 'CNSS' | 'CNOPS' | 'SAHAM_SANLAM' | 'RMA' | 'WAFA_ASSURANCE' | 'MUTUELLE_GENERALE' | 'AUTRE' | 'AUCUNE';
  policyNumber: string;
  immatriculation: string;
  affiliationNumber?: string;
  beneficiaryType: 'assure_principal' | 'conjoint' | 'enfant';
  primaryHolderName?: string;
  primaryHolderCin?: string;
  coveragePercentage: number;
  validityDate?: string;
  complementaryInfo?: string;
  insuredRelation?: string;
}

export interface MedicalHistory {
  chronicDiseases?: string[];
  allergies?: string[];
  currentMedications?: string[];
  hasDiabetes?: boolean;
  hasHypertension?: boolean;
  hasHeartDisease?: boolean;
  hasCoagulationDisorder?: boolean;
  takingAnticoagulants?: boolean;
  isPregnant?: boolean;
  isImmunocompromised?: boolean;
  hasAsthma?: boolean;
  hasHepatitis?: boolean;
  hasEpilepsy?: boolean;
  hasBleedingDisorder?: boolean;
  surgeries?: string[];
  medicalRisks?: string[];
  dentalHistory?: DentalHistory;
  habits?: DentalHabits;
  smoker?: boolean;
  generalNotes?: string;
  notes?: string;
}

export type ToothSurface = 'M' | 'D' | 'V' | 'L' | 'O'; // Mesial, Distal, Vestibular, Lingual/Palatal, Occlusal

export type ToothCondition =
  | 'saine'
  | 'carie'
  | 'plombage'
  | 'couronne'
  | 'extraction_prevue'
  | 'dent_extraite'
  | 'implant'
  | 'endo'
  | 'fracture'
  | 'mobilite'
  | 'prothese'
  | 'bridge';

export interface SurfaceCondition {
  surface: ToothSurface;
  condition: ToothCondition;
  notes?: string;
}

export interface ToothData {
  toothNumber: number; // FDI code e.g. 11-48, 51-85
  isPrimary: boolean; // True for temporary teeth (children)
  overallCondition: ToothCondition;
  surfaces: Record<ToothSurface, ToothCondition>;
  notes?: string;
  history: ToothHistoryEvent[];
}

export interface ToothHistoryEvent {
  id: string;
  date: string;
  practitionerName: string;
  type: string;
  description: string;
  cost?: number;
}

export interface Patient {
  id: string; // e.g. PAT-2026-00001
  patientNumber: string;
  firstName: string;
  lastName: string;
  cin?: string;
  mutuelle?: string;
  allergies?: string[];
  arabicFirstName?: string;
  arabicLastName?: string;
  gender: Gender;
  birthDate: string;
  birthPlace?: string;
  nationality: string;
  photoUrl?: string;
  phone: string;
  secondaryPhone?: string;
  whatsApp?: string;
  email?: string;
  address: string;
  city: string;
  postalCode?: string;
  profession?: string;
  emergencyContact?: EmergencyContact;
  identification: PatientIdentification;
  guardian?: ParentGuardian;
  insurance: PatientInsurance;
  medicalHistory: MedicalHistory;
  teeth: Record<number, ToothData>;
  dentitionType: 'adult' | 'pediatric' | 'mixed';
  status: 'actif' | 'inactif' | 'archive';
  createdAt: string;
  updatedAt: string;
  lastVisitDate?: string;
  nextAppointmentDate?: string;
  balance: number; // Positive = unpaid debt, negative = credit
}

export type AppointmentStatus =
  | 'prevu'
  | 'confirme'
  | 'arrive'
  | 'en_consultation'
  | 'termine'
  | 'annule'
  | 'absent';

export interface Appointment {
  id: string;
  appointmentNumber: string;
  patientId: string;
  patientName: string;
  patientPhone: string;
  dentistId: string;
  dentistName: string;
  chairId: string; // 'fauteuil_1', 'fauteuil_2', etc.
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  reason: string;
  status: AppointmentStatus;
  notes?: string;
  sendReminder: boolean;
  reminderSent?: boolean;
}

export interface DentalAct {
  id?: string;
  code: string; // e.g. ACT-001
  codeNGAP?: string;
  category: 'Consultation' | 'Soins' | 'Endodontie' | 'Chirurgie' | 'Prothèse' | 'Orthodontie' | 'Parodontologie' | 'Radiologie';
  name: string;
  tnrCode?: string; // Code cotation
  tnrPrice?: number; // Tarif national de référence in DH
  tnrAmount?: number;
  clinicPrice?: number; // Price charged by clinic in DH
  priceDefault?: number;
  description?: string;
  cnssReimbursementRate?: number; // e.g. 70, 80 %
  consumables?: { productId: string; productName: string; qty: number; unit: string }[];
}

export interface Consultation {
  id: string;
  consultationNumber: string;
  patientId: string;
  patientName?: string;
  dentistId?: string;
  dentistName?: string;
  practitionerName?: string;
  date: string;
  chiefComplaint: string;
  symptoms?: string;
  clinicalExam?: string;
  diagnosis?: string;
  treatedTeeth?: number[];
  acts: {
    id?: string;
    actCode: string;
    actName: string;
    category?: string;
    toothNumber?: number;
    price: number;
    status?: 'non_facture' | 'facture' | 'note_honoraire' | 'paye';
    invoiceId?: string;
    invoiceNumber?: string;
    noteId?: string;
    noteNumber?: string;
    paidAmount?: number;
  }[];
  practitionerNotes?: string; // Private
  administrativeNotes?: string;
  prescriptionId?: string;
  invoiceId?: string;
}

export interface TreatmentPlanItem {
  id: string;
  toothNumber?: number;
  actCode: string;
  actName: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  totalPrice: number;
  status: 'non_realise' | 'en_cours' | 'termine' | 'annule';
  realizedDate?: string;
}

export interface TreatmentPlan {
  id: string;
  planNumber: string;
  patientId: string;
  title: string;
  dentistId: string;
  dentistName: string;
  date: string;
  status: 'brouillon' | 'propose' | 'envoye' | 'accepte' | 'partiellement_accepte' | 'refuse' | 'en_cours' | 'termine';
  items: TreatmentPlanItem[];
  totalAmount: number;
  acceptedAmount: number;
  notes?: string;
}

export interface QuoteLine {
  id: string;
  description: string;
  toothNumber?: number;
  quantity: number;
  unitPrice: number;
  discount: number;
  total: number;
}

export interface Quote {
  id: string;
  quoteNumber: string;
  patientId: string;
  patientName: string;
  dentistName: string;
  date: string;
  validUntil: string;
  lines: QuoteLine[];
  subtotal: number;
  discountTotal: number;
  total: number;
  status: 'brouillon' | 'envoye' | 'accepte' | 'refuse';
  patientSignature?: string;
  notes?: string;
}

export interface InvoiceLine {
  id?: string;
  description: string;
  actCode?: string;
  toothNumber?: number;
  quantity: number;
  unitPrice: number;
  discount?: number;
  total?: number;
  totalPrice?: number;
  consultationId?: string;
  actTempId?: string;
}

export interface Payment {
  id: string;
  receiptNumber: string;
  invoiceId?: string;
  invoiceNumber?: string;
  patientId: string;
  patientName: string;
  date: string;
  amount: number;
  method: 'especes' | 'cheque' | 'carte_bancaire' | 'virement' | 'autre';
  referenceNumber?: string; // Cheque or bank transfer reference
  bankName?: string;
  dueDate?: string;
  notes?: string;
  receivedBy: string;
  type?: 'reglement_facture' | 'avance_acompte' | 'reglement_libre';
  status?: 'valide' | 'annule';
}

export interface PatientAdvance {
  id: string;
  receiptNumber: string;
  patientId: string;
  patientName: string;
  date: string;
  amount: number;
  usedAmount: number;
  remainingAmount: number;
  method: 'especes' | 'cheque' | 'carte_bancaire' | 'virement' | 'autre';
  referenceNumber?: string;
  bankName?: string;
  notes?: string;
  receivedBy: string;
  status: 'disponible' | 'partiellement_utilisee' | 'utilisee' | 'annulee';
  appliedInvoices?: {
    invoiceId: string;
    invoiceNumber: string;
    amount: number;
    date: string;
  }[];
}

export interface NoteHonoraireLine {
  id?: string;
  description: string;
  actCode?: string;
  toothNumber?: number;
  quantity: number;
  unitPrice: number;
  total?: number;
  totalPrice?: number;
  consultationId?: string;
  actTempId?: string;
}

export interface NoteHonoraire {
  id: string;
  noteNumber: string;
  patientId: string;
  patientName: string;
  patientCin?: string;
  dentistName: string;
  practitionerName?: string;
  createdBy?: string;
  date: string;
  lines: NoteHonoraireLine[];
  items?: NoteHonoraireLine[];
  subtotal?: number;
  discountAmount?: number;
  total: number;
  status: 'brouillon' | 'validee' | 'annulee';
  internalNotes?: string;
}

export type InvoiceStatus = 'brouillon' | 'validee' | 'payee' | 'partiellement_payee' | 'annulee';

export interface Invoice {
  id: string;
  invoiceNumber: string;
  patientId: string;
  patientName: string;
  patientCin?: string;
  dentistName: string;
  practitionerName?: string;
  createdBy?: string;
  date: string;
  dueDate?: string;
  lines: InvoiceLine[];
  items?: InvoiceLine[];
  subtotal: number;
  discountTotal: number;
  discountAmount?: number;
  taxAmount: number;
  total: number;
  appliedAdvanceAmount?: number;
  advanceDeductions?: {
    advanceId: string;
    receiptNumber: string;
    amount: number;
  }[];
  paidAmount: number;
  remainingAmount: number;
  status: InvoiceStatus;
  internalNotes?: string;
  publicNotes?: string;
  payments: Payment[];
  cancelledAt?: string;
  cancelReason?: string;
}

export interface PrescriptionLine {
  medicationName: string;
  dosage: string;
  form: string; // e.g. Comprimé, Gélule, Sirop, Bain de bouche
  posology: string; // e.g. 1 cp 3x par jour après repas
  durationDays: number;
  instructions?: string;
}

export interface Prescription {
  id: string;
  prescriptionNumber?: string;
  patientId: string;
  patientName: string;
  dentistId?: string;
  dentistName?: string;
  inpeNumber?: string;
  date: string;
  lines: PrescriptionLine[];
  notes?: string;
  cabinetId?: string;
}

export interface InsuranceClaim {
  id: string;
  claimNumber: string;
  patientId: string;
  patientName: string;
  insuranceProvider: string;
  policyNumber: string;
  immatriculation: string;
  acts: { actName: string; toothNumber?: number; tnrCode?: string; amount: number; tnrAmount: number }[];
  totalClaimed: number;
  estimatedReimbursement: number;
  patientShare: number;
  status: 'a_preparer' | 'soumis' | 'en_cours' | 'rembourse' | 'rejete';
  submissionDate?: string;
  preApprovalRequired: boolean;
  preApprovalStatus?: 'non_necessaire' | 'a_preparer' | 'envoyee' | 'en_attente' | 'acceptee' | 'refusee';
  documents: string[]; // List of attached document names
}

export interface Supplier {
  id: string;
  code?: string;
  companyName?: string;
  name?: string;
  contactPerson: string;
  phone: string;
  email: string;
  address?: string;
  city: string;
  category?: string;
  ice?: string;
  ifNumber?: string;
  rcNumber?: string;
  bankDetails?: string;
  paymentTerms?: string;
}

export interface Product {
  id: string;
  code: string;
  reference: string;
  designation: string;
  category: 'Consommable' | 'Anesthésie' | 'Orthodontie' | 'Infection Control' | 'Prothèse' | 'Instrument';
  supplierId: string;
  supplierName: string;
  unit: 'boite' | 'flacon' | 'unite' | 'paquet' | 'rouleau' | 'carpule' | 'tube';
  quantityInStock: number;
  minStockAlert: number;
  maxStockLimit: number;
  purchasePrice: number;
  salePrice: number;
  location: string;
  batches: ProductBatch[];
}

export interface ProductBatch {
  id: string;
  batchNumber: string;
  quantity: number;
  expiryDate: string; // YYYY-MM-DD
  purchaseDate: string;
}

export interface StockMovement {
  id: string;
  date: string;
  productId: string;
  productName: string;
  type: 'entree' | 'sortie_patient' | 'sortie_perte' | 'sortie_expiration' | 'ajustement';
  quantity: number;
  batchNumber?: string;
  patientId?: string;
  patientName?: string;
  consultationId?: string;
  reason?: string;
  performedBy: string;
}

export interface PurchaseOrderLine {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface PurchaseOrder {
  id: string;
  orderNumber: string;
  supplierId: string;
  supplierName: string;
  date: string;
  expectedDeliveryDate?: string;
  lines: PurchaseOrderLine[];
  totalAmount: number;
  status: 'brouillon' | 'envoyee' | 'partiellement_recue' | 'recue' | 'annulee';
}

export interface LabCaseFile {
  id: string;
  name: string;
  url: string;
  size: number;
  type: 'stl' | 'scan_intraoral' | 'photo' | 'autre';
  uploadDate: string;
  uploadedBy: string;
  version: 'V1' | 'V2' | 'FINAL';
  notes?: string;
}

export interface LabTask {
  id: string;
  name: string; // e.g. "CAD Design", "3D Printing", "Glazing"
  status: 'en_attente' | 'en_cours' | 'termine' | 'suspendu';
  assignedTo?: string;
  startDate?: string;
  endDate?: string;
  machineId?: string;
  notes?: string;
}

export interface LabMachine {
  id: string;
  name: string;
  type: 'fraiseuse' | 'imprimante_3d' | 'four_frittage' | 'scanner_table' | 'autre';
  brand: string;
  status: 'disponible' | 'en_production' | 'maintenance' | 'panne';
  lastMaintenance?: string;
  totalCycles: number;
}

export interface LabOutsourcing {
  partnerLabName: string;
  sentDate: string;
  expectedDate: string;
  receivedDate?: string;
  cost: number;
  trackingNumber?: string;
  notes?: string;
}

export interface CaseRevision {
  id: string;
  date: string;
  reason: string;
  reportedBy: string; // Dentist name
  status: 'approuve' | 'refuse' | 'resolu';
  actionTaken?: string;
}

export interface LabCase {
  id: string;
  cabinetId: string;
  orderNumber: string;
  labName: string;
  patientId: string;
  patientName: string;
  dentistName: string;
  toothNumbers: number[];
  workType: 'couronne_zircone' | 'couronne_ceramometallique' | 'stellite' | 'appareil_resine' | 'facette' | 'inlay_onlay' | 'gouttiere' | 'bridge_zircone' | 'guide_chirurgical' | 'prothese_sur_implant';
  shade?: string; // Teinte e.g. A1, A2, A3, B1
  sentDate: string;
  expectedDate: string;
  receivedDate?: string;
  cost: number;
  patientCharge: number;
  status: 'brouillon' | 'conception_cad' | 'impression_3d' | 'usinage' | 'frittage' | 'finition_glazure' | 'controle_qualite' | 'livre' | 'rejete' | 'a_retoucher';
  priority: 'haute' | 'normale' | 'basse';
  materials: string[]; // e.g. ['Zircone', 'PMMA', 'Resine', 'Cire', 'Titane']
  outsourced: boolean;
  outsourcing?: LabOutsourcing;
  machineId?: string;
  files: LabCaseFile[];
  tasks: LabTask[];
  revisions: CaseRevision[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LabOrder {
  id: string;
  orderNumber: string;
  labName: string;
  patientId: string;
  patientName: string;
  dentistName: string;
  toothNumber?: number;
  workType: 'couronne_zircone' | 'couronne_ceramometallique' | 'stellite' | 'appareil_resine' | 'facette' | 'inlay_onlay' | 'gouttiere';
  shade?: string; // Teinte e.g. A2, A3
  sentDate: string;
  expectedDate: string;
  receivedDate?: string;
  cost: number;
  patientCharge: number;
  status: 'envoye' | 'en_fabrication' | 'recu' | 'essayage' | 'pose' | 'a_retoucher';
  notes?: string;
}

export interface CashTransaction {
  id: string;
  date: string;
  type: 'recette' | 'depense' | 'transfert';
  category: 'Consultation' | 'Paiement Patient' | 'Achat Stock' | 'Loyer' | 'Laboratoire' | 'Salaires' | 'Électricité' | 'Autre' | 'Acompte / Avance Patient' | 'Paiement Facture' | 'Règlement Patient';
  amount: number;
  paymentMethod: 'especes' | 'cheque' | 'virement' | 'carte_bancaire';
  description: string;
  performedBy: string;
  proofDocumentUrl?: string;
}

export interface ClinicSettings {
  name: string;
  tagline: string;
  dentistName: string;
  specialty: string;
  inpeNumber: string; // Identifiant National des Professionnels de Santé
  iceNumber: string;  // Identifiant Commun de l'Entreprise
  ifNumber: string;   // Identifiant Fiscal
  rcNumber: string;   // Registre de Commerce
  address: string;
  city: string;
  phone: string;
  email: string;
  chairs: { id: string; name: string }[];
  workingHours: string;
  currency: string;
  cnssRules: {
    consultationTnr: number;
    extractionTnr: number;
    compositeTnr: number;
    endoTnr: number;
    reimbursementRate: number;
  };
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  user: string;
  userRole: string;
  action: string;
  module: string;
  details: string;
  ipAddress: string;
}

export type UserRole = 'admin' | 'dentist' | 'assistant' | 'receptionist' | 'accountant' | string;

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
}

export type PermissionKey =
  | 'view_dashboard'
  | 'manage_patients'
  | 'view_patients'
  | 'patient.edit'
  | 'manage_appointments'
  | 'manage_clinical'
  | 'treatment.create'
  | 'manage_invoices'
  | 'billing.view'
  | 'manage_treasury'
  | 'manage_stock'
  | 'stock.exit'
  | 'manage_settings'
  | 'manage_database'
  | 'control_waiting_room'
  | 'manage_radiology'
  | 'manage_documents_templates'
  | 'manage_users_roles';

export interface CustomRole {
  id: string;
  code: string;
  name: string;
  description: string;
  permissions: PermissionKey[];
  isSystem?: boolean;
}

export interface UserAccount {
  id: string;
  username: string;
  passwordHash: string; // Plain/Demo hashed password
  name: string;
  email: string;
  role: UserRole;
  roleTitle: string;
  phone?: string;
  avatarUrl?: string;
  active: boolean;
  permissions: PermissionKey[];
  lastLogin?: string;
}

export type DocumentCategory =
  | 'facture'
  | 'devis'
  | 'ordonnance'
  | 'note_honoraires'
  | 'certificat'
  | 'attestation'
  | 'consentement'
  | 'autre';

export type PaperSize = 'A4' | 'A5' | 'A3' | 'TICKET_80MM';

export interface DocumentTemplate {
  id: string;
  title: string;
  category: DocumentCategory;
  paperSize: PaperSize;
  orientation: 'portrait' | 'landscape';
  showHeader: boolean;
  showFooter: boolean;
  showWatermark: boolean;
  headerText?: string;
  footerText?: string;
  customCss?: string;
  bodyTemplate: string;
  isDefault?: boolean;
  createdAt: string;
}

export interface PrintSettings {
  defaultPaperSize: PaperSize;
  showHeader: boolean;
  showFooter: boolean;
  showLogo: boolean;
  showWatermark: boolean;
  marginTopMm: number;
  marginBottomMm: number;
  marginLeftMm: number;
  marginRightMm: number;
  clinicHeaderStyle: 'standard' | 'centered' | 'minimal' | 'modern_side';
  footerNotice: string;
}

export type RadioCategory = 'PAN' | 'RPA' | 'TEL' | 'CBCT' | 'DOCUMENT' | 'ANALYSE' | 'CERTIFICAT';

export interface RadiographyDocument {
  id: string;
  patientId: string;
  patientName: string;
  title: string;
  category: RadioCategory;
  date: string;
  imageUrl: string;
  toothNumber?: number;
  notes?: string;
  fileSize?: string;
  uploadedBy: string;
  annotations?: { x: number; y: number; label: string }[];
}

export type DatabaseEngine = 'cloud_firestore' | 'sqlite' | 'sqlserver' | 'postgresql' | 'mysql' | 'indexeddb' | 'localstorage' | 'sql_rest';

export interface DatabaseTableDefinition {
  name: string;
  description: string;
  columnsCount: number;
  primaryKey: string;
  ddl: string;
}

export interface DatabaseViewDefinition {
  name: string;
  description: string;
  sql: string;
  returnType: string;
}

export interface DatabaseQueryDefinition {
  id: string;
  title: string;
  category: 'clinical' | 'financial' | 'administrative' | 'statistiques';
  sqlOrNoSql: string;
  engine: DatabaseEngine;
  description: string;
  sampleParams?: Record<string, string | number>;
}

export interface DatabaseStoredProcedure {
  name: string;
  description: string;
  parameters: { name: string; type: string; mode: 'IN' | 'OUT' }[];
  definitionSql: string;
}

export interface CabinetSchemaBlueprint {
  cabinetId: string;
  cabinetName: string;
  engine: DatabaseEngine;
  databaseOrSchemaName: string;
  generatedAt: string;
  tables: DatabaseTableDefinition[];
  views: DatabaseViewDefinition[];
  queries: DatabaseQueryDefinition[];
  storedProcedures?: DatabaseStoredProcedure[];
  firestoreCollections?: { name: string; sampleDoc: string; indexes: string[] }[];
  rawFullScript: string;
  status: 'provisioned' | 'pending' | 'ready';
}

export interface DatabaseMigrationReport {
  migrationId: string;
  sourceEngine: DatabaseEngine;
  targetEngine: DatabaseEngine;
  sourceCabinetId: string;
  targetCabinetId: string;
  startedAt: string;
  completedAt?: string;
  status: 'in_progress' | 'success' | 'failed';
  totalEntitiesMigrated: number;
  breakdown: {
    patients: number;
    appointments: number;
    invoices: number;
    prescriptions: number;
    radiologies: number;
    stockItems: number;
    treasuryTransactions: number;
  };
  integrityCheckPassed: boolean;
  logs: string[];
}

export interface CabinetDatabaseConfig {
  cabinetId: string;
  cabinetName: string;
  tenantCode: string;
  firestoreProjectId: string;
  firestoreDatabaseId: string;
  collectionPrefix: string;
  region?: string;
  dbEngine: DatabaseEngine;
  dbHost?: string;
  dbPort?: number;
  dbName?: string;
  dbUser?: string;
  apiKey?: string;
  sslEnabled: boolean;
  isolationLevel: 'database_instance' | 'collection_partition' | 'hybrid';
  maxStorageMb: number;
  status: 'active' | 'standby' | 'suspended';
  lastHealthCheck?: string;
}

export interface DatabaseInstanceResolution {
  cabinetId: string;
  firestoreProjectId: string;
  firestoreDatabaseId: string;
  collectionPrefix: string;
  isIsolated: boolean;
  resolutionSource: 'config_registry' | 'tenant_default' | 'fallback_system';
  resolvedAt: string;
}

export interface TenantDatabaseCredentials {
  id: string;
  tenantCode: string; // e.g. CAB-CASABLANCA-01
  cabinetName: string;
  dentistInCharge: string;
  specialty: string;
  inpeNumber: string;
  iceNumber: string;
  ifNumber: string;
  contactEmail: string;
  contactPhone: string;
  city: string;
  address: string;
  
  // Database Configuration Details
  dbEngine: DatabaseEngine;
  dbHost: string;
  dbPort: number;
  dbName: string;
  dbUser: string;
  dbPassword?: string;
  apiKey?: string;
  firestoreProjectId?: string;
  firestoreDatabaseId?: string;
  collectionPrefix: string;
  sslEnabled: boolean;
  
  // Operational Status
  status: 'active' | 'standby' | 'suspended';
  isPrimary: boolean;
  storageUsedMb: number;
  maxStorageMb: number;
  lastSyncTimestamp: string;
  createdAt: string;
}

export interface CabinetTenant {
  id: string;
  name: string;
  dentistName: string;
  specialty: string;
  inpeNumber: string;
  iceNumber: string;
  phone: string;
  city: string;
  address: string;
  status: 'active' | 'suspended';
  createdAt: string;
}

export interface SaaSInstanceConfig {
  activeTenantId: string;
  tenants: TenantDatabaseCredentials[];
  systemMode: 'saas_cloud' | 'on_premise' | 'hybrid';
  globalEncryptionEnabled: boolean;
  lastMasterBackup?: string;
}

export interface DatabaseConfig {
  engine: DatabaseEngine;
  dbName: string;
  serverUrl?: string;
  apiKey?: string;
  autoSave: boolean;
  lastBackupDate?: string;
  totalRecordsCount: number;
}
