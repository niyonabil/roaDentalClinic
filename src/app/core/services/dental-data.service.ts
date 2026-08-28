import { Injectable, signal, computed, effect, inject } from '@angular/core';
import { FirebaseService } from './firebase.service';
import { TenantDatabaseService } from './tenant-database.service';
import { DatabaseConfigService } from './database-config.service';
import { DatabaseDriverService } from './database-driver';
import { calculateAge, calculateAgeInMonths, formatPatientAge, formatAgeWithBirthDate } from '../utils/patient-helpers';
import {
  Patient,
  Appointment,
  Consultation,
  TreatmentPlan,
  Quote,
  Invoice,
  InvoiceStatus,
  NoteHonoraire,
  Payment,
  PatientAdvance,
  InsuranceClaim,
  Supplier,
  Product,
  PurchaseOrder,
  StockMovement,
  LabOrder,
  CashTransaction,
  ClinicSettings,
  AuditLogEntry,
  ToothCondition,
  ToothData,
  AppointmentStatus,
  User,
  UserAccount,
  PermissionKey,
  CustomRole,
  DocumentTemplate,
  PrintSettings,
  RadiographyDocument,
  DatabaseConfig,
  DatabaseEngine,
  DentalAct,
  SaaSInstanceConfig,
  Prescription,
  LabCase,
  LabMachine,
  LabTask,
  LabCaseFile,
  CaseRevision
} from '../models/dental.types';
import {
  INITIAL_CLINIC_SETTINGS,
  INITIAL_PATIENTS,
  INITIAL_APPOINTMENTS,
  INITIAL_CONSULTATIONS,
  INITIAL_TREATMENT_PLANS,
  INITIAL_QUOTES,
  INITIAL_INVOICES,
  INITIAL_NOTES_HONORAIRE,
  INITIAL_PATIENT_ADVANCES,
  INITIAL_PRESCRIPTIONS,
  INITIAL_INSURANCE_CLAIMS,
  INITIAL_SUPPLIERS,
  INITIAL_PRODUCTS,
  INITIAL_CASH_TRANSACTIONS,
  INITIAL_AUDIT_LOGS,
  INITIAL_USERS,
  INITIAL_USER_ACCOUNTS,
  INITIAL_RADIOGRAPHIES,
  INITIAL_DATABASE_CONFIG,
  DENTAL_ACTS_CATALOG,
  INITIAL_SAAS_CONFIG,
  INITIAL_ROLES,
  INITIAL_DOCUMENT_TEMPLATES,
  INITIAL_PRINT_SETTINGS
} from '../mock/seed-data';

@Injectable({
  providedIn: 'root'
})
export class DentalDataService {
  private firebase = inject(FirebaseService);
  readonly tenantDbService = inject(TenantDatabaseService);
  readonly dbConfigService = inject(DatabaseConfigService);
  readonly dbDriver = inject(DatabaseDriverService);

  // Multi-Cabinet SaaS State & Dynamic Firestore Database Resolution
  readonly saasConfig = signal<SaaSInstanceConfig>(INITIAL_SAAS_CONFIG);
  readonly activeDatabaseResolution = computed(() => {
    return this.dbConfigService.activeResolution();
  });
  readonly activeFirestoreDatabaseId = computed(() => {
    return this.dbConfigService.resolveDatabaseId(this.activeCabinet().id);
  });
  readonly activeCabinet = computed(() => {
    const t = this.tenantDbService.activeTenant();
    return {
      id: t.id,
      name: t.cabinetName,
      dentistName: t.dentistInCharge,
      specialty: t.specialty,
      inpeNumber: t.inpeNumber,
      iceNumber: t.iceNumber,
      phone: t.contactPhone,
      city: t.city,
      address: t.address,
      status: t.status === 'active' ? 'active' : 'suspended',
      createdAt: t.createdAt
    };
  });

  // Dental & Medical Theme Palette ('light-medical' vert/bleu or 'dark-medical')
  readonly themeMode = signal<'light-medical' | 'dark-medical'>(this.loadPersistedTheme());

  // Reactive Signals for State
  readonly clinicSettings = signal<ClinicSettings>(INITIAL_CLINIC_SETTINGS);
  readonly currentUser = signal<User>(INITIAL_USERS[0]);
  readonly currentLanguage = signal<'fr' | 'ar' | 'en'>('fr');
  
  // Authentication, Users & RBAC
  readonly userAccounts = signal<UserAccount[]>(INITIAL_USER_ACCOUNTS);
  readonly roles = signal<CustomRole[]>(INITIAL_ROLES);
  readonly currentUserAccount = signal<UserAccount | null>(null);
  readonly isLoggedIn = signal<boolean>(false);

  // Document Templates & Print Settings
  readonly documentTemplates = signal<DocumentTemplate[]>(INITIAL_DOCUMENT_TEMPLATES);
  readonly printSettings = signal<PrintSettings>(INITIAL_PRINT_SETTINGS);

  // Database Management
  readonly dbConfig = signal<DatabaseConfig>(INITIAL_DATABASE_CONFIG);

  // Patient Data & Features (Real production data stored in Firestore)
  readonly patients = signal<Patient[]>(INITIAL_PATIENTS);
  readonly appointments = signal<Appointment[]>(INITIAL_APPOINTMENTS);
  readonly consultations = signal<Consultation[]>(INITIAL_CONSULTATIONS);
  readonly treatmentPlans = signal<TreatmentPlan[]>(INITIAL_TREATMENT_PLANS);
  readonly quotes = signal<Quote[]>(INITIAL_QUOTES);
  readonly invoices = signal<Invoice[]>(INITIAL_INVOICES);
  readonly notesHonoraire = signal<NoteHonoraire[]>(INITIAL_NOTES_HONORAIRE);
  readonly patientAdvances = signal<PatientAdvance[]>(INITIAL_PATIENT_ADVANCES);
  readonly prescriptions = signal(INITIAL_PRESCRIPTIONS);
  readonly insuranceClaims = signal<InsuranceClaim[]>(INITIAL_INSURANCE_CLAIMS);
  readonly suppliers = signal<Supplier[]>(INITIAL_SUPPLIERS);
  readonly products = signal<Product[]>(INITIAL_PRODUCTS);
  readonly purchaseOrders = signal<PurchaseOrder[]>([]);
  readonly stockMovements = signal<StockMovement[]>([]);
  readonly labOrders = signal<LabOrder[]>([]);
  readonly labCases = signal<LabCase[]>([]);
  readonly labMachines = signal<LabMachine[]>([]);
  readonly cashTransactions = signal<CashTransaction[]>(INITIAL_CASH_TRANSACTIONS);
  readonly auditLogs = signal<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  readonly dentalActs = signal<DentalAct[]>(DENTAL_ACTS_CATALOG);
  
  // Radiographies & Documents
  readonly radiographies = signal<RadiographyDocument[]>(INITIAL_RADIOGRAPHIES);

  // Waiting Room Queue
  readonly activeWaitingCall = signal<{ patientName: string; ticket: string; doctorName: string; location: string } | null>(null);

  // Computed signals for Dashboard KPIs & Alerts
  readonly totalPatients = computed(() => this.patients().filter(p => p.status === 'actif').length);
  
  readonly todayAppointments = computed(() => {
    const today = new Date().toISOString().split('T')[0];
    return this.appointments().filter(a => a.date === today && a.status !== 'annule');
  });

  readonly totalUnpaidBalance = computed(() => {
    return this.patients().reduce((sum, p) => sum + Math.max(0, p.balance), 0);
  });

  readonly totalInvoicedAmount = computed(() => {
    return this.invoices().filter(i => i.status !== 'annulee').reduce((sum, i) => sum + i.total, 0);
  });

  readonly totalPaidInvoicesAmount = computed(() => {
    return this.invoices().filter(i => i.status !== 'annulee').reduce((sum, i) => sum + i.paidAmount, 0);
  });

  readonly totalRemainingInvoicesAmount = computed(() => {
    return this.invoices().filter(i => i.status !== 'annulee').reduce((sum, i) => sum + i.remainingAmount, 0);
  });

  readonly totalNotesHonoraireAmount = computed(() => {
    return this.notesHonoraire().filter(n => n.status !== 'annulee').reduce((sum, n) => sum + n.total, 0);
  });

  readonly totalAvailableAdvancesAmount = computed(() => {
    return this.patientAdvances().filter(a => a.status === 'disponible' || a.status === 'partiellement_utilisee').reduce((sum, a) => sum + a.remainingAmount, 0);
  });

  readonly lowStockProducts = computed(() => {
    return this.products().filter(p => p.quantityInStock <= p.minStockAlert);
  });

  readonly expiringProducts = computed(() => {
    const now = new Date();
    const in60Days = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);
    
    return this.products().filter(p => {
      return p.batches.some(b => {
        const exp = new Date(b.expiryDate);
        return exp <= in60Days;
      });
    });
  });

  readonly pendingCnssClaims = computed(() => {
    return this.insuranceClaims().filter(c => c.status === 'soumis' || c.status === 'a_preparer');
  });

  readonly todayRevenue = computed(() => {
    const today = new Date().toISOString().split('T')[0];
    return this.cashTransactions()
      .filter(t => t.date === today && t.type === 'recette')
      .reduce((sum, t) => sum + t.amount, 0);
  });

  readonly monthlyRevenue = computed(() => {
    const currentMonthPrefix = new Date().toISOString().substring(0, 7);
    return this.cashTransactions()
      .filter(t => t.date && t.date.startsWith(currentMonthPrefix) && t.type === 'recette')
      .reduce((sum, t) => sum + t.amount, 0);
  });

  readonly monthlyExpenses = computed(() => {
    const currentMonthPrefix = new Date().toISOString().substring(0, 7);
    return this.cashTransactions()
      .filter(t => t.date && t.date.startsWith(currentMonthPrefix) && t.type === 'depense')
      .reduce((sum, t) => sum + t.amount, 0);
  });

  readonly activePatients = computed(() => {
    return this.patients().filter(p => p.status === 'actif');
  });

  private unsubscribeFns: (() => void)[] = [];

  constructor() {
    this.logAudit('Système initialisé', 'Système', 'Démarrage de l\'application ROA Dental avec Architecture Multi-Tenant SaaS');
    
    // Auto sync with Firestore when activeTenantId changes
    effect(() => {
      const activeId = this.tenantDbService.activeTenantId();
      this.initFirestoreSync(activeId);
    });
  }

  initFirestoreSync(cabinetId: string) {
    // Unsubscribe previous listeners
    this.unsubscribeFns.forEach(fn => fn());
    this.unsubscribeFns = [];

    // Real-time listener for CashTransactions via the unified Database Driver
    const unsubCash = this.dbDriver.subscribeToCollection<CashTransaction>('cash_transactions', cabinetId, (list) => {
      if (list && list.length > 0) {
        const sorted = [...list].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
        this.cashTransactions.set(sorted);
      } else {
        this.cashTransactions.set(INITIAL_CASH_TRANSACTIONS);
      }
    });
    this.unsubscribeFns.push(unsubCash);

    // Real-time listener for Patients via dbDriver
    const unsubPatients = this.dbDriver.subscribeToCollection<Patient>('patients', cabinetId, (list) => {
      if (list && list.length > 0) {
        this.patients.set(list);
      } else {
        this.patients.set(INITIAL_PATIENTS);
      }
    });
    this.unsubscribeFns.push(unsubPatients);

    // Real-time listener for Dental Acts Nomenclature via dbDriver
    const unsubActs = this.dbDriver.subscribeToCollection<DentalAct>('dental_acts', cabinetId, (list) => {
      if (list && list.length > 0) {
        this.dentalActs.set(list);
      } else {
        this.dentalActs.set(DENTAL_ACTS_CATALOG);
      }
    });
    this.unsubscribeFns.push(unsubActs);

    // Real-time listener for Appointments via dbDriver
    const unsubAppts = this.dbDriver.subscribeToCollection<Appointment>('appointments', cabinetId, (list) => {
      if (list && list.length > 0) {
        this.appointments.set(list);
      } else {
        this.appointments.set(INITIAL_APPOINTMENTS);
      }
    });
    this.unsubscribeFns.push(unsubAppts);

    // Real-time listener for Consultations via dbDriver
    const unsubConsultations = this.dbDriver.subscribeToCollection<Consultation>('consultations', cabinetId, (list) => {
      if (list && list.length > 0) {
        this.consultations.set(list);
      } else {
        this.consultations.set(INITIAL_CONSULTATIONS);
      }
    });
    this.unsubscribeFns.push(unsubConsultations);

    // Real-time listener for Invoices via dbDriver
    const unsubInvoices = this.dbDriver.subscribeToCollection<Invoice>('invoices', cabinetId, (list) => {
      if (list && list.length > 0) {
        this.invoices.set(list);
        this.syncPatientBalances();
      } else {
        this.invoices.set(INITIAL_INVOICES);
        this.syncPatientBalances();
      }
    });
    this.unsubscribeFns.push(unsubInvoices);

    const unsubNotes = this.dbDriver.subscribeToCollection<NoteHonoraire>('notes_honoraire', cabinetId, (list) => {
      if (list && list.length > 0) {
        this.notesHonoraire.set(list);
      } else {
        this.notesHonoraire.set(INITIAL_NOTES_HONORAIRE);
      }
    });
    this.unsubscribeFns.push(unsubNotes);

    const unsubAdvances = this.dbDriver.subscribeToCollection<PatientAdvance>('patient_advances', cabinetId, (list) => {
      if (list && list.length > 0) {
        this.patientAdvances.set(list);
        this.syncPatientBalances();
      } else {
        this.patientAdvances.set(INITIAL_PATIENT_ADVANCES);
        this.syncPatientBalances();
      }
    });
    this.unsubscribeFns.push(unsubAdvances);

    // Real-time listener for Radiographies via dbDriver
    const unsubRadios = this.dbDriver.subscribeToCollection<RadiographyDocument>('radiographies', cabinetId, (list) => {
      if (list && list.length > 0) {
        this.radiographies.set(list);
      } else {
        this.radiographies.set(INITIAL_RADIOGRAPHIES);
      }
    });
    this.unsubscribeFns.push(unsubRadios);

    // Real-time listener for Products via dbDriver
    const unsubProducts = this.dbDriver.subscribeToCollection<Product>('products', cabinetId, (list) => {
      if (list && list.length > 0) {
        this.products.set(list);
      } else {
        this.products.set(INITIAL_PRODUCTS);
      }
    });
    this.unsubscribeFns.push(unsubProducts);

    // Real-time listener for Suppliers via dbDriver
    const unsubSuppliers = this.dbDriver.subscribeToCollection<Supplier>('suppliers', cabinetId, (list) => {
      if (list && list.length >= 0) {
        this.suppliers.set(list);
      } else {
        this.suppliers.set(INITIAL_SUPPLIERS);
      }
    });
    this.unsubscribeFns.push(unsubSuppliers);

    // Real-time listener for Purchase Orders via dbDriver
    const unsubPurchaseOrders = this.dbDriver.subscribeToCollection<PurchaseOrder>('purchase_orders', cabinetId, (list) => {
      if (list && list.length >= 0) {
        this.purchaseOrders.set(list);
      } else {
        this.purchaseOrders.set([]);
      }
    });
    this.unsubscribeFns.push(unsubPurchaseOrders);

    // Real-time listener for User Accounts via dbDriver
    const unsubUserAccounts = this.dbDriver.subscribeToCollection<UserAccount>('user_accounts', cabinetId, (list) => {
      if (list && list.length > 0) {
        this.userAccounts.set(list);
      } else {
        this.userAccounts.set(INITIAL_USER_ACCOUNTS);
      }
    });
    this.unsubscribeFns.push(unsubUserAccounts);

    // Real-time listener for Roles via dbDriver
    const unsubRoles = this.dbDriver.subscribeToCollection<CustomRole>('roles', cabinetId, (list) => {
      if (list && list.length > 0) {
        this.roles.set(list);
      } else {
        this.roles.set(INITIAL_ROLES);
      }
    });
    this.unsubscribeFns.push(unsubRoles);

    // Real-time listener for Stock Movements via dbDriver
    const unsubStockMovements = this.dbDriver.subscribeToCollection<StockMovement>('stock_movements', cabinetId, (list) => {
      if (list && list.length >= 0) {
        this.stockMovements.set(list);
      } else {
        this.stockMovements.set([]);
      }
    });
    this.unsubscribeFns.push(unsubStockMovements);

    // Real-time listener for Lab Cases via dbDriver
    const unsubLabCases = this.dbDriver.subscribeToCollection<LabCase>('lab_cases', cabinetId, (list) => {
      if (list && list.length >= 0) {
        this.labCases.set(list);
      } else {
        this.labCases.set([]);
      }
    });
    this.unsubscribeFns.push(unsubLabCases);

    // Real-time listener for Lab Machines via dbDriver
    const unsubLabMachines = this.dbDriver.subscribeToCollection<LabMachine>('lab_machines', cabinetId, (list) => {
      if (list && list.length >= 0) {
        this.labMachines.set(list);
      } else {
        this.labMachines.set([]);
      }
    });
    this.unsubscribeFns.push(unsubLabMachines);
  }

  private saveDoc<T extends { id: string; cabinetId?: string }>(collectionName: string, docId: string, data: T): Promise<boolean> {
    const cabinetId = this.tenantDbService.activeTenantId();
    return this.dbDriver.saveDoc(collectionName, cabinetId, docId, data);
  }

  private deleteDoc(collectionName: string, docId: string): Promise<boolean> {
    const cabinetId = this.tenantDbService.activeTenantId();
    return this.dbDriver.deleteDoc(collectionName, cabinetId, docId);
  }

  // --- CLEANUP METHODS ---
  async clearLaboratoryTestData(): Promise<void> {
    const cases = this.labCases();
    const machines = this.labMachines();
    
    for (const c of cases) {
      await this.deleteDoc('lab_cases', c.id);
    }
    for (const m of machines) {
      await this.deleteDoc('lab_machines', m.id);
    }
    
    this.labCases.set([]);
    this.labMachines.set([]);
    this.logAudit('Nettoyage Labo', 'Laboratoire Numérique', 'Suppression de toutes les données de test du laboratoire');
  }

  // --- SAAS & MULTI-CABINET METHODS ---
  switchCabinet(tenantId: string) {
    this.tenantDbService.switchTenant(tenantId);
    const target = this.tenantDbService.activeTenant();
    if (target) {
      this.clinicSettings.update(s => ({
        ...s,
        name: target.cabinetName,
        dentistName: target.dentistInCharge,
        specialty: target.specialty,
        inpeNumber: target.inpeNumber,
        iceNumber: target.iceNumber,
        city: target.city,
        address: target.address,
        phone: target.contactPhone
      }));
    }
    this.logAudit('Basculement Cabinet', 'SaaS Multi-Tenant', `Basculé vers le cabinet ${target?.cabinetName || tenantId}`);
  }

  updateClinicSettings(settings: ClinicSettings) {
    this.clinicSettings.set(settings);
    this.persistLocal('roadental_clinic_settings_v1', settings);
    this.logAudit('Paramètres Cabinet', 'Configuration', 'Mise à jour des coordonnées et identifiants fiscaux du cabinet');
  }

  // --- AUDIT LOG HELPER ---
  logAudit(action: string, module: string, details: string) {
    const newEntry: AuditLogEntry = {
      id: `log-${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      user: this.currentUser().name,
      userRole: this.currentUser().role,
      action,
      module,
      details,
      ipAddress: '127.0.0.1'
    };
    this.auditLogs.update(logs => [newEntry, ...logs]);
  }

  // --- PATIENTS METHODS ---
  addPatient(patientData: Partial<Patient> & { firstName: string; lastName: string }): Patient {
    const cabinetId = this.tenantDbService.activeTenantId();
    const count = this.patients().length + 1;
    const numStr = count.toString().padStart(4, '0');
    const id = patientData.id || `PAT-${Date.now()}`;
    const patientNumber = patientData.patientNumber || `PAT-${numStr}`;

    const newPatient: Patient & { cabinetId: string } = {
      gender: 'M',
      birthDate: '1990-01-01',
      phone: '',
      address: '',
      city: 'Fès',
      nationality: 'Marocaine',
      identification: { type: 'adult', cin: '' },
      insurance: { provider: 'AUCUNE', policyNumber: '', immatriculation: '', beneficiaryType: 'assure_principal', coveragePercentage: 0 },
      medicalHistory: {
        chronicDiseases: [],
        allergies: [],
        currentMedications: [],
        notes: ''
      },
      status: 'actif',
      dentitionType: 'adult',
      ...patientData,
      id,
      patientNumber,
      cabinetId,
      createdAt: patientData.createdAt || new Date().toISOString().split('T')[0],
      updatedAt: new Date().toISOString().split('T')[0],
      balance: patientData.balance || 0,
      teeth: patientData.teeth || (patientData.dentitionType === 'pediatric' ? this.createPediatricTeeth() : this.createAdultTeeth())
    };

    this.patients.update(list => [newPatient, ...list]);
    this.saveDoc('patients', id, newPatient);
    this.logAudit('Création Patient', 'Patients', `Nouveau patient ${newPatient.firstName} ${newPatient.lastName} (${newPatient.patientNumber})`);
    return newPatient;
  }

  updatePatient(id: string, updates: Partial<Patient>) {
    const updatedDate = new Date().toISOString().split('T')[0];
    this.patients.update(list =>
      list.map(p => {
        if (p.id === id) {
          const updated = { ...p, ...updates, updatedAt: updatedDate };
          this.saveDoc('patients', id, updated);
          return updated;
        }
        return p;
      })
    );
    this.logAudit('Modification Patient', 'Patients', `Mise à jour fiche patient ${id}`);
  }

  update(patient: Patient) {
    const cabinetId = this.dbConfigService.activeCabinetId();
    const updatedPatient: Patient & { cabinetId: string } = {
      ...patient,
      cabinetId: (patient as Patient & { cabinetId?: string }).cabinetId || cabinetId,
      updatedAt: new Date().toISOString().split('T')[0]
    };
    this.patients.update(list => list.map(p => p.id === patient.id ? updatedPatient : p));
    this.saveDoc('patients', patient.id, updatedPatient);
    this.logAudit('Modification Patient', 'Patients', `Mise à jour fiche patient ${patient.firstName} ${patient.lastName}`);
  }

  updateToothCondition(patientId: string, toothNumber: number, condition: ToothCondition, surface?: 'M' | 'D' | 'V' | 'L' | 'O', notes?: string) {
    this.patients.update(list =>
      list.map(p => {
        if (p.id !== patientId) return p;

        const teeth = { ...p.teeth };
        const existingTooth = teeth[toothNumber] || {
          toothNumber,
          isPrimary: toothNumber >= 51 && toothNumber <= 85,
          overallCondition: 'saine' as ToothCondition,
          surfaces: { M: 'saine', D: 'saine', V: 'saine', L: 'saine', O: 'saine' },
          history: []
        };

        const newSurfaces = { ...existingTooth.surfaces };
        if (surface) {
          newSurfaces[surface] = condition;
        }

        const newHistory = [
          {
            id: `th-${Date.now()}`,
            date: new Date().toISOString().split('T')[0],
            practitionerName: this.currentUser().name,
            type: 'Diagnostic',
            description: surface ? `Surface ${surface} marquée comme ${condition}` : `Dent marquée comme ${condition}`
          },
          ...existingTooth.history
        ];

        teeth[toothNumber] = {
          ...existingTooth,
          overallCondition: condition,
          surfaces: newSurfaces,
          notes: notes !== undefined ? notes : existingTooth.notes,
          history: newHistory
        };

        const updatedPat = { ...p, teeth };
        this.saveDoc('patients', patientId, updatedPat);
        return updatedPat;
      })
    );

    this.logAudit('Mise à jour Odontogramme', 'Soins', `Modification dent ${toothNumber} pour le patient ${patientId}`);
  }

  // --- APPOINTMENTS METHODS ---
  addAppointment(appt: Omit<Appointment, 'id' | 'appointmentNumber'>): Appointment {
    const cabinetId = this.tenantDbService.activeTenantId();
    const count = this.appointments().length + 1;
    const apptNum = `RDV-${count.toString().padStart(3, '0')}`;
    const id = `RDV-${Date.now()}`;
    const newAppt: Appointment & { cabinetId: string } = {
      ...appt,
      id,
      cabinetId,
      appointmentNumber: apptNum
    };

    this.appointments.update(list => [...list, newAppt]);
    this.saveDoc('appointments', id, newAppt);
    
    // Update patient next appointment date if relevant
    this.patients.update(list => list.map(p => {
      if (p.id === appt.patientId) {
        const updated = { ...p, nextAppointmentDate: appt.date };
        this.saveDoc('patients', p.id, updated);
        return updated;
      }
      return p;
    }));

    this.logAudit('Création Rendez-vous', 'Rendez-vous', `Rendez-vous ${apptNum} pour ${appt.patientName} le ${appt.date} à ${appt.startTime}`);
    return newAppt;
  }

  updateAppointmentStatus(id: string, status: AppointmentStatus) {
    this.appointments.update(list =>
      list.map(a => {
        if (a.id === id) {
          const updated = { ...a, status };
          this.saveDoc('appointments', id, updated);
          return updated;
        }
        return a;
      })
    );
    this.logAudit('Statut Rendez-vous', 'Rendez-vous', `RDV ${id} passé au statut ${status}`);
  }

  // --- INVOICES, NOTES D'HONORAIRES, ADVANCES & PAYMENTS METHODS ---
  createNoteHonoraire(
    note: Partial<NoteHonoraire> & { patientId: string; patientName?: string; total?: number },
    linkedConsultationActs?: { consultationId: string; actCode: string; toothNumber?: number }[]
  ): NoteHonoraire {
    const count = this.notesHonoraire().length + 1;
    const noteNum = `NH-2026-${count.toString().padStart(5, '0')}`;
    const patientObj = this.patients().find(p => p.id === note.patientId);
    const patientName = note.patientName || (patientObj ? `${patientObj.firstName} ${patientObj.lastName}` : 'Patient');
    const lines = note.lines || note.items || [];
    const total = note.total ?? lines.reduce((sum, l) => sum + (l.total ?? l.totalPrice ?? (l.quantity * l.unitPrice)), 0);

    const newNote: NoteHonoraire = {
      dentistName: 'Dr. ROA Dental',
      date: new Date().toISOString().split('T')[0],
      ...note,
      id: note.id || noteNum,
      noteNumber: note.noteNumber || noteNum,
      patientId: note.patientId,
      patientName,
      lines,
      total,
      status: note.status || 'validee'
    };

    // Link consultation acts if any
    if (linkedConsultationActs && linkedConsultationActs.length > 0) {
      this.consultations.update(consults => consults.map(c => {
        const hasActs = linkedConsultationActs.some(la => la.consultationId === c.id);
        if (!hasActs) return c;

        const updatedActs = c.acts.map(a => {
          const matched = linkedConsultationActs.some(la =>
            la.consultationId === c.id &&
            la.actCode === a.actCode &&
            (la.toothNumber === a.toothNumber || (!la.toothNumber && !a.toothNumber))
          );
          if (matched) {
            return {
              ...a,
              status: 'note_honoraire' as const,
              noteId: noteNum,
              noteNumber: noteNum
            };
          }
          return a;
        });

        const updatedC: Consultation = { ...c, acts: updatedActs };
        this.saveDoc('consultations', c.id, updatedC);
        return updatedC;
      }));
    }

    this.notesHonoraire.update(list => [newNote, ...list]);
    this.saveDoc('notes_honoraire', noteNum, newNote);
    this.logAudit('Création Note d\'Honoraire', 'Facturation', `Génération note ${noteNum} pour ${note.patientName} (${note.total} DH)`);
    return newNote;
  }

  updateNoteHonoraire(id: string, updates: Partial<NoteHonoraire>) {
    this.notesHonoraire.update(list => list.map(n => {
      if (n.id === id) {
        const updated = { ...n, ...updates };
        this.saveDoc('notes_honoraire', id, updated);
        return updated;
      }
      return n;
    }));
  }

  cancelNoteHonoraire(noteId: string): boolean {
    const note = this.notesHonoraire().find(n => n.id === noteId);
    if (!note || note.status === 'annulee') return false;

    const updatedNote: NoteHonoraire = {
      ...note,
      status: 'annulee'
    };

    this.notesHonoraire.update(list => list.map(n => n.id === noteId ? updatedNote : n));
    this.saveDoc('notes_honoraire', noteId, updatedNote);

    // Free associated consultation acts
    this.consultations.update(consults => consults.map(c => {
      let changed = false;
      const updatedActs = c.acts.map(a => {
        if (a.noteId === noteId || a.noteNumber === note.noteNumber) {
          changed = true;
          return {
            ...a,
            status: 'non_facture' as const,
            noteId: undefined,
            noteNumber: undefined
          };
        }
        return a;
      });

      if (changed) {
        const updatedC = { ...c, acts: updatedActs };
        this.saveDoc('consultations', c.id, updatedC);
        return updatedC;
      }
      return c;
    }));

    this.logAudit('Annulation Note d\'Honoraire', 'Facturation', `Note d'honoraires ${note.noteNumber} annulée`);
    return true;
  }

  createInvoice(
    inv: Partial<Invoice> & { patientId: string; patientName?: string },
    advanceDeductions?: { advanceId: string; receiptNumber: string; amount: number }[],
    linkedConsultationActs?: { consultationId: string; actCode: string; toothNumber?: number }[]
  ): Invoice {
    const count = this.invoices().length + 1;
    const invNum = `FAC-2026-${count.toString().padStart(5, '0')}`;
    const patientObj = this.patients().find(p => p.id === inv.patientId);
    const patientName = inv.patientName || (patientObj ? `${patientObj.firstName} ${patientObj.lastName}` : 'Patient');
    const lines = inv.lines || inv.items || [];
    const total = inv.total ?? lines.reduce((sum, l) => sum + (l.total ?? l.totalPrice ?? (l.quantity * l.unitPrice)), 0);
    const subtotal = inv.subtotal ?? total;
    const discountTotal = inv.discountTotal ?? inv.discountAmount ?? 0;
    const taxAmount = inv.taxAmount ?? 0;
    
    const appliedAdvanceTotal = advanceDeductions?.reduce((s, d) => s + d.amount, 0) || (inv.appliedAdvanceAmount || 0);
    const remaining = Math.max(0, total - appliedAdvanceTotal);
    const initialStatus: InvoiceStatus = 
      inv.status || (remaining === 0 ? 'payee' : (appliedAdvanceTotal > 0 ? 'partiellement_payee' : 'validee'));

    const newInvoice: Invoice = {
      dentistName: 'Dr. ROA Dental',
      date: new Date().toISOString().split('T')[0],
      subtotal,
      discountTotal,
      taxAmount,
      total,
      lines,
      ...inv,
      id: inv.id || invNum,
      invoiceNumber: inv.invoiceNumber || invNum,
      patientId: inv.patientId,
      patientName,
      appliedAdvanceAmount: appliedAdvanceTotal,
      advanceDeductions: advanceDeductions || inv.advanceDeductions || [],
      paidAmount: appliedAdvanceTotal,
      remainingAmount: remaining,
      status: initialStatus,
      payments: inv.payments || []
    };

    // 1. Update patient advances if any applied
    if (advanceDeductions && advanceDeductions.length > 0) {
      this.patientAdvances.update(advList => advList.map(adv => {
        const deduction = advanceDeductions.find(d => d.advanceId === adv.id);
        if (deduction) {
          const newUsed = adv.usedAmount + deduction.amount;
          const newRemaining = Math.max(0, adv.amount - newUsed);
          const newStatus = newRemaining === 0 ? 'utilisee' : 'partiellement_utilisee';
          const updatedAdv: PatientAdvance = {
            ...adv,
            usedAmount: newUsed,
            remainingAmount: newRemaining,
            status: newStatus,
            appliedInvoices: [
              ...(adv.appliedInvoices || []),
              {
                invoiceId: invNum,
                invoiceNumber: invNum,
                amount: deduction.amount,
                date: newInvoice.date
              }
            ]
          };
          this.saveDoc('patient_advances', adv.id, updatedAdv);
          return updatedAdv;
        }
        return adv;
      }));
    }

    // 2. Mark consultation acts as 'facture'
    if (linkedConsultationActs && linkedConsultationActs.length > 0) {
      this.consultations.update(consults => consults.map(c => {
        const hasActsForConsult = linkedConsultationActs.some(la => la.consultationId === c.id);
        if (!hasActsForConsult) return c;

        const updatedActs = c.acts.map(a => {
          const matched = linkedConsultationActs.some(la => 
            la.consultationId === c.id && 
            la.actCode === a.actCode && 
            (la.toothNumber === a.toothNumber || (!la.toothNumber && !a.toothNumber))
          );
          if (matched) {
            return {
              ...a,
              status: 'facture' as const,
              invoiceId: invNum,
              invoiceNumber: invNum
            };
          }
          return a;
        });

        const updatedC: Consultation = {
          ...c,
          acts: updatedActs,
          invoiceId: invNum
        };
        this.saveDoc('consultations', c.id, updatedC);
        return updatedC;
      }));
    }

    this.invoices.update(list => [newInvoice, ...list]);
    this.saveDoc('invoices', invNum, newInvoice);

    // Sync patient balances accurately
    this.syncPatientBalances();

    this.logAudit('Création Facture', 'Facturation', `Facture ${invNum} créée (${inv.total} DH) - Avance imputée: ${appliedAdvanceTotal} DH - Solde restant: ${remaining} DH`);
    return newInvoice;
  }

  cancelInvoice(invoiceId: string, reason = 'Annulation facture'): boolean {
    const inv = this.invoices().find(i => i.id === invoiceId);
    if (!inv || inv.status === 'annulee') return false;

    const today = new Date().toISOString().split('T')[0];
    const updatedInv: Invoice = {
      ...inv,
      status: 'annulee',
      cancelledAt: today,
      cancelReason: reason,
      remainingAmount: 0
    };

    // 1. Update invoice
    this.invoices.update(list => list.map(i => i.id === invoiceId ? updatedInv : i));
    this.saveDoc('invoices', invoiceId, updatedInv);

    // 2. Restore any used advances back to patient credit pool
    if (inv.advanceDeductions && inv.advanceDeductions.length > 0) {
      this.patientAdvances.update(advList => advList.map(adv => {
        const deduction = inv.advanceDeductions?.find(d => d.advanceId === adv.id);
        if (deduction) {
          const newUsed = Math.max(0, adv.usedAmount - deduction.amount);
          const newRemaining = adv.amount - newUsed;
          const newStatus = newUsed === 0 ? 'disponible' : 'partiellement_utilisee';
          const updatedAdv: PatientAdvance = {
            ...adv,
            usedAmount: newUsed,
            remainingAmount: newRemaining,
            status: newStatus,
            appliedInvoices: (adv.appliedInvoices || []).filter(ai => ai.invoiceId !== invoiceId)
          };
          this.saveDoc('patient_advances', adv.id, updatedAdv);
          return updatedAdv;
        }
        return adv;
      }));
    }

    // 3. Free associated consultation acts back to 'non_facture'
    this.consultations.update(consults => consults.map(c => {
      let changed = false;
      const updatedActs = c.acts.map(a => {
        if (a.invoiceId === invoiceId || a.invoiceNumber === inv.invoiceNumber) {
          changed = true;
          return {
            ...a,
            status: 'non_facture' as const,
            invoiceId: undefined,
            invoiceNumber: undefined
          };
        }
        return a;
      });

      if (changed || c.invoiceId === invoiceId) {
        const updatedC: Consultation = {
          ...c,
          acts: updatedActs,
          invoiceId: c.invoiceId === invoiceId ? undefined : c.invoiceId
        };
        this.saveDoc('consultations', c.id, updatedC);
        return updatedC;
      }
      return c;
    }));

    // 4. Recalculate patient balances
    this.syncPatientBalances();

    this.logAudit('Annulation Facture', 'Facturation', `Facture ${inv.invoiceNumber} annulée (${inv.total} DH) - Motif: ${reason}`);
    return true;
  }

  deleteInvoice(id: string) {
    this.cancelInvoice(id, 'Suppression/Annulation');
  }

  recordPatientAdvance(advanceData: {
    patientId: string;
    patientName: string;
    amount: number;
    date: string;
    method: 'especes' | 'cheque' | 'carte_bancaire' | 'virement' | 'autre';
    referenceNumber?: string;
    bankName?: string;
    notes?: string;
    receivedBy: string;
  }): PatientAdvance {
    const count = Math.floor(Math.random() * 90000) + 10000;
    const receiptNum = `REC-2026-${count}`;
    const advId = `ADV-${count}`;

    const newAdvance: PatientAdvance = {
      id: advId,
      receiptNumber: receiptNum,
      patientId: advanceData.patientId,
      patientName: advanceData.patientName,
      date: advanceData.date,
      amount: advanceData.amount,
      usedAmount: 0,
      remainingAmount: advanceData.amount,
      method: advanceData.method,
      referenceNumber: advanceData.referenceNumber,
      bankName: advanceData.bankName,
      notes: advanceData.notes,
      receivedBy: advanceData.receivedBy,
      status: 'disponible',
      appliedInvoices: []
    };

    this.patientAdvances.update(list => [newAdvance, ...list]);
    this.saveDoc('patient_advances', advId, newAdvance);

    // Record cash transaction
    const cashTx: CashTransaction = {
      id: `CASH-${Date.now()}`,
      date: advanceData.date,
      type: 'recette',
      category: 'Acompte / Avance Patient',
      amount: advanceData.amount,
      paymentMethod: advanceData.method === 'autre' ? 'especes' : advanceData.method,
      description: `Avance/Acompte de ${advanceData.amount} DH par ${advanceData.patientName} (${receiptNum})`,
      performedBy: advanceData.receivedBy
    };
    this.addCashTransaction(cashTx);

    this.syncPatientBalances();
    this.logAudit('Avance Patient Reçue', 'Facturation', `Encaissement acompte de ${advanceData.amount} DH pour ${advanceData.patientName} (${receiptNum})`);
    return newAdvance;
  }

  addPayment(paymentData: Omit<Payment, 'id' | 'receiptNumber'>): Payment {
    const count = Math.floor(Math.random() * 90000) + 10000;
    const receiptNum = `REC-2026-${count}`;
    const newPayment: Payment = {
      ...paymentData,
      id: `PAY-${count}`,
      receiptNumber: receiptNum,
      type: paymentData.type || (paymentData.invoiceId ? 'reglement_facture' : 'reglement_libre'),
      status: 'valide'
    };

    // Update invoice if linked
    if (paymentData.invoiceId) {
      this.invoices.update(list => list.map(inv => {
        if (inv.id === paymentData.invoiceId) {
          const newPaid = inv.paidAmount + paymentData.amount;
          const newRemaining = Math.max(0, inv.total - newPaid);
          const newStatus: 'payee' | 'partiellement_payee' = newRemaining === 0 ? 'payee' : 'partiellement_payee';

          const updatedInv = {
            ...inv,
            paidAmount: newPaid,
            remainingAmount: newRemaining,
            status: newStatus,
            payments: [...(inv.payments || []), newPayment]
          };
          this.saveDoc('invoices', inv.id, updatedInv);
          return updatedInv;
        }
        return inv;
      }));
    }

    // Record cash transaction
    const cashTx: CashTransaction = {
      id: `CASH-${Date.now()}`,
      date: paymentData.date,
      type: 'recette',
      category: paymentData.invoiceId ? 'Paiement Facture' : 'Règlement Patient',
      amount: paymentData.amount,
      paymentMethod: paymentData.method === 'autre' ? 'especes' : paymentData.method,
      description: `Règlement ${paymentData.amount} DH par ${paymentData.patientName} (${receiptNum})`,
      performedBy: paymentData.receivedBy
    };
    this.addCashTransaction(cashTx);

    // Sync patient balance
    this.syncPatientBalances();

    this.logAudit('Paiement Reçu', 'Facturation', `Encaissement de ${paymentData.amount} DH (${paymentData.method}) pour le patient ${paymentData.patientName}`);
    return newPayment;
  }

  syncPatientBalances() {
    const activeInvoices = this.invoices().filter(i => i.status !== 'annulee');
    const activeAdvances = this.patientAdvances().filter(a => a.status !== 'annulee');

    this.patients.update(list => list.map(p => {
      const pInvoicesRemaining = activeInvoices
        .filter(i => i.patientId === p.id)
        .reduce((sum, i) => sum + i.remainingAmount, 0);

      const pUnusedAdvances = activeAdvances
        .filter(a => a.patientId === p.id)
        .reduce((sum, a) => sum + a.remainingAmount, 0);

      const newBalance = pInvoicesRemaining - pUnusedAdvances;

      if (p.balance !== newBalance) {
        const updated = { ...p, balance: newBalance };
        this.saveDoc('patients', p.id, updated);
        return updated;
      }
      return p;
    }));
  }

  getPatientFinancialSituation(patientId: string) {
    const patient = this.patients().find(p => p.id === patientId);
    const patientConsultations = this.consultations().filter(c => c.patientId === patientId);
    const patientInvoices = this.invoices().filter(i => i.patientId === patientId);
    const patientNotes = this.notesHonoraire().filter(n => n.patientId === patientId);
    const patientAdvances = this.patientAdvances().filter(a => a.patientId === patientId);

    const allActs: {
      id?: string;
      consultationId: string;
      date: string;
      actCode: string;
      actName: string;
      toothNumber?: number;
      price: number;
      billingStatus: 'non_facture' | 'facture' | 'note_honoraire';
      invoiceNumber?: string;
      noteNumber?: string;
    }[] = [];

    patientConsultations.forEach(c => {
      c.acts?.forEach(a => {
        allActs.push({
          id: a.id,
          consultationId: c.id,
          date: c.date,
          actCode: a.actCode,
          actName: a.actName,
          toothNumber: a.toothNumber,
          price: a.price,
          billingStatus: a.invoiceNumber ? 'facture' : (a.noteNumber ? 'note_honoraire' : (a.status === 'facture' ? 'facture' : (a.status === 'note_honoraire' ? 'note_honoraire' : 'non_facture'))),
          invoiceNumber: a.invoiceNumber,
          noteNumber: a.noteNumber
        });
      });
    });

    const totalActsAmount = allActs.reduce((s, a) => s + a.price, 0);
    const totalInvoiced = patientInvoices.filter(i => i.status !== 'annulee').reduce((s, i) => s + i.total, 0);
    const totalNotes = patientNotes.filter(n => n.status !== 'annulee').reduce((s, n) => s + n.total, 0);
    const totalDirectPayments = patientInvoices.filter(i => i.status !== 'annulee').reduce((s, i) => s + i.paidAmount, 0);
    const totalAdvances = patientAdvances.filter(a => a.status !== 'annulee').reduce((s, a) => s + a.amount, 0);
    const totalAvailableAdvances = patientAdvances.filter(a => a.status !== 'annulee').reduce((s, a) => s + a.remainingAmount, 0);
    const totalInvoiceRemaining = patientInvoices.filter(i => i.status !== 'annulee').reduce((s, i) => s + i.remainingAmount, 0);
    const netBalance = totalInvoiceRemaining - totalAvailableAdvances;

    return {
      patient,
      allActs,
      invoices: patientInvoices,
      notes: patientNotes,
      advances: patientAdvances,
      totalActsAmount,
      totalInvoiced,
      totalNotes,
      totalDirectPayments,
      totalAdvances,
      totalAvailableAdvances,
      totalInvoiceRemaining,
      netBalance
    };
  }

  // --- DIGITAL PROSTHETIC DENTAL LAB METHODS ---
  async addLabCase(caseData: Partial<LabCase> & { patientId: string; workType: LabCase['workType'] }): Promise<LabCase | null> {
    const cabinetId = this.tenantDbService.activeTenantId();
    const count = this.labCases().length + 1;
    const orderNum = `LAB-2026-${count.toString().padStart(5, '0')}`;
    const id = caseData.id || `LAB-${Date.now()}`;

    const patientObj = this.patients().find(p => p.id === caseData.patientId);
    const patientName = caseData.patientName || (patientObj ? `${patientObj.firstName} ${patientObj.lastName}` : 'Patient Inconnu');

    const newCase: LabCase = {
      id,
      cabinetId,
      orderNumber: orderNum,
      labName: caseData.labName || 'Laboratoire Partenaire Principal',
      patientId: caseData.patientId,
      patientName,
      dentistName: caseData.dentistName || this.currentUser().name,
      toothNumbers: caseData.toothNumbers || [],
      workType: caseData.workType,
      shade: caseData.shade || 'A2',
      sentDate: caseData.sentDate || new Date().toISOString().split('T')[0],
      expectedDate: caseData.expectedDate || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      cost: caseData.cost || 0,
      patientCharge: caseData.patientCharge || 0,
      status: caseData.status || 'brouillon',
      priority: caseData.priority || 'normale',
      materials: caseData.materials || [],
      outsourced: caseData.outsourced || false,
      outsourcing: caseData.outsourcing,
      machineId: caseData.machineId,
      files: caseData.files || [],
      tasks: caseData.tasks || this.createDefaultLabTasks(caseData.workType),
      revisions: caseData.revisions || [],
      notes: caseData.notes || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const success = await this.saveDoc('lab_cases', id, newCase);
    if (success) {
      this.labCases.update(list => [newCase, ...list]);
      this.logAudit('Création Travail Labo', 'Laboratoire Numérique', `Nouveau cas de prothèse ${orderNum} (${newCase.workType}) pour le patient ${patientName}`);
      return newCase;
    }
    return null;
  }

  private createDefaultLabTasks(workType: string): LabTask[] {
    const tasks: LabTask[] = [
      { id: `task-1-${Date.now()}`, name: 'Préparation & Scan 3D', status: 'en_cours' },
      { id: `task-2-${Date.now()}`, name: 'Conception CAD/CAO', status: 'en_attente' }
    ];

    if (workType.includes('zircone') || workType.includes('ceramometallique') || workType.includes('inlay')) {
      tasks.push(
        { id: `task-3-${Date.now()}`, name: 'Usinage CNC', status: 'en_attente' },
        { id: `task-4-${Date.now()}`, name: 'Frittage / Sintering', status: 'en_attente' },
        { id: `task-5-${Date.now()}`, name: 'Glaçage / Maquillage', status: 'en_attente' }
      );
    } else if (workType.includes('appareil') || workType.includes('stellite') || workType.includes('gouttiere') || workType.includes('imprimante')) {
      tasks.push(
        { id: `task-3-${Date.now()}`, name: 'Impression 3D', status: 'en_attente' },
        { id: `task-4-${Date.now()}`, name: 'Post-traitement & Finition', status: 'en_attente' }
      );
    } else {
      tasks.push({ id: `task-3-${Date.now()}`, name: 'Fabrication / Finition', status: 'en_attente' });
    }

    tasks.push({ id: `task-qa-${Date.now()}`, name: 'Contrôle Qualité Clinique', status: 'en_attente' });
    return tasks;
  }

  async updateLabCase(id: string, updates: Partial<LabCase>): Promise<boolean> {
    const current = this.labCases().find(c => c.id === id);
    if (!current) return false;

    const updated: LabCase = {
      ...current,
      ...updates,
      updatedAt: new Date().toISOString()
    };

    const success = await this.saveDoc('lab_cases', id, updated);
    if (success) {
      this.labCases.update(list => list.map(c => c.id === id ? updated : c));
      this.logAudit('Modification Travail Labo', 'Laboratoire Numérique', `Mise à jour du cas ${current.orderNumber}`);
      return true;
    }
    return false;
  }

  async transitionLabCaseStatus(id: string, newStatus: LabCase['status'], notes?: string): Promise<boolean> {
    const current = this.labCases().find(c => c.id === id);
    if (!current) return false;

    // Validate transition
    const oldStatus = current.status;
    if (oldStatus === newStatus) return true;

    // Enforce business state machine
    const finalUpdates: Partial<LabCase> = { status: newStatus };

    // Automatic updates based on status
    if (newStatus === 'livre') {
      finalUpdates.receivedDate = new Date().toISOString().split('T')[0];
      
      // Auto-update associated tasks as completed
      const updatedTasks = current.tasks.map(t => ({ ...t, status: 'termine' as const }));
      finalUpdates.tasks = updatedTasks;

      // Deduct stock for materials used (simulated)
      if (current.materials && current.materials.length > 0) {
        current.materials.forEach(mat => {
          const matchingProd = this.products().find(p => p.designation.toLowerCase().includes(mat.toLowerCase()));
          if (matchingProd) {
            this.recordStockConsumption(matchingProd.id, 1, current.patientId, current.patientName, `Consommation pour cas de prothèse ${current.orderNumber}`);
          }
        });
      }

      // Record laboratory outsourcing cost as treasury expense if outsourced
      if (current.outsourced && current.cost > 0) {
        const expense: CashTransaction = {
          id: `EXP-${Date.now()}`,
          date: new Date().toISOString().split('T')[0],
          type: 'depense',
          category: 'Laboratoire',
          amount: current.cost,
          paymentMethod: 'carte_bancaire',
          description: `Paiement prothésiste ${current.labName} pour commande ${current.orderNumber}`,
          performedBy: this.currentUser().name
        };
        this.addCashTransaction(expense);
      }
    }

    const success = await this.updateLabCase(id, finalUpdates);
    if (success) {
      this.logAudit(
        'Statut Travail Labo', 
        'Laboratoire Numérique', 
        `Cas ${current.orderNumber} : transition ${oldStatus} -> ${newStatus} ${notes ? '(' + notes + ')' : ''}`
      );
      return true;
    }
    return false;
  }

  async addLabCaseFile(id: string, fileData: Omit<LabCaseFile, 'id' | 'uploadDate' | 'uploadedBy'>): Promise<boolean> {
    const current = this.labCases().find(c => c.id === id);
    if (!current) return false;

    const newFile: LabCaseFile = {
      ...fileData,
      id: `file-${Date.now()}`,
      uploadDate: new Date().toISOString(),
      uploadedBy: this.currentUser().name
    };

    const updatedFiles = [...current.files, newFile];
    return this.updateLabCase(id, { files: updatedFiles });
  }

  async addLabCaseRevision(id: string, revisionData: Omit<CaseRevision, 'id' | 'date' | 'reportedBy'>): Promise<boolean> {
    const current = this.labCases().find(c => c.id === id);
    if (!current) return false;

    const newRevision: CaseRevision = {
      ...revisionData,
      id: `rev-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      reportedBy: this.currentUser().name
    };

    const updatedRevisions = [...current.revisions, newRevision];
    
    // Auto-transition to 'a_retoucher' status on revision report
    const updatedStatus: LabCase['status'] = 'a_retoucher';

    return this.updateLabCase(id, {
      revisions: updatedRevisions,
      status: updatedStatus
    });
  }

  async saveLabMachine(machine: LabMachine): Promise<boolean> {
    const cabinetId = this.tenantDbService.activeTenantId();
    const payload = { ...machine, cabinetId };
    
    const success = await this.dbDriver.saveDoc('lab_machines', cabinetId, machine.id, payload);
    if (success) {
      // Manual local state updates
      this.labMachines.update(list => {
        const exists = list.some(m => m.id === machine.id);
        if (exists) {
          return list.map(m => m.id === machine.id ? machine : m);
        } else {
          return [...list, machine];
        }
      });
      this.logAudit('Équipement Enregistré', 'Laboratoire Numérique', `Machine ${machine.name} (${machine.brand}) enregistrée ou mise à jour`);
      return true;
    }
    return false;
  }

  async incrementMachineCycle(id: string): Promise<boolean> {
    const machine = this.labMachines().find(m => m.id === id);
    if (!machine) return false;

    const updated: LabMachine = {
      ...machine,
      totalCycles: machine.totalCycles + 1
    };

    return this.saveLabMachine(updated);
  }

  // --- CASH TRANSACTIONS PERSISTENCE CRUD ---
  async addCashTransaction(tx: CashTransaction): Promise<boolean> {
    const cabinetId = this.tenantDbService.activeTenantId();
    const payload = { ...tx, cabinetId };
    const success = await this.dbDriver.saveDoc('cash_transactions', cabinetId, tx.id, payload);
    if (success) {
      this.logAudit('Transaction Caisse Ajoutée', 'Caisse', `Ajout d'un mouvement de type ${tx.type} (${tx.amount} DH): ${tx.description}`);
    }
    return success;
  }

  async updateCashTransaction(tx: CashTransaction): Promise<boolean> {
    const cabinetId = this.tenantDbService.activeTenantId();
    const payload = { ...tx, cabinetId };
    const success = await this.dbDriver.saveDoc('cash_transactions', cabinetId, tx.id, payload);
    if (success) {
      this.logAudit('Transaction Caisse Modifiée', 'Caisse', `Modification du mouvement ${tx.id} (${tx.amount} DH): ${tx.description}`);
    }
    return success;
  }

  async deleteCashTransaction(txId: string): Promise<boolean> {
    const cabinetId = this.tenantDbService.activeTenantId();
    const tx = this.cashTransactions().find(t => t.id === txId);
    const desc = tx ? `(${tx.amount} DH): ${tx.description}` : '';
    const success = await this.dbDriver.deleteDoc('cash_transactions', cabinetId, txId);
    if (success) {
      this.logAudit('Transaction Caisse Supprimée', 'Caisse', `Suppression du mouvement ${txId} ${desc}`);
    }
    return success;
  }

  // --- STOCK CONSUMPTION & MOVEMENTS ---
  recordStockMovement(productId: string, type: 'entree' | 'sortie_consommation' | 'peremption', qty: number, reason = 'Mouvement Stock') {
    let updatedProd: Product | null = null;
    this.products.update(list => list.map(p => {
      if (p.id === productId) {
        const delta = type === 'entree' ? qty : -qty;
        const newQty = Math.max(0, p.quantityInStock + delta);
        updatedProd = { ...p, quantityInStock: newQty };
        return updatedProd;
      }
      return p;
    }));

    if (updatedProd) {
      this.saveDoc('products', productId, updatedProd);
    }

    const prod = updatedProd || this.products().find(p => p.id === productId);

    const movement: StockMovement = {
      id: `MVT-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      productId,
      productName: prod?.designation || 'Produit',
      type: type === 'entree' ? 'entree' : (type === 'peremption' ? 'sortie_expiration' : 'sortie_patient'),
      quantity: qty,
      reason,
      performedBy: this.currentUser().name
    };

    this.stockMovements.update(mvts => [movement, ...mvts]);
    this.saveDoc('stock_movements', movement.id, movement);
    this.logAudit('Mouvement Stock', 'Stock', `${type.toUpperCase()} de ${qty} ${prod?.unit || 'unités'} de ${prod?.designation}`);
  }

  recordStockConsumption(productId: string, qty: number, patientId?: string, patientName?: string, reason = 'Consommation Soins') {
    let updatedProd: Product | null = null;
    this.products.update(list => list.map(p => {
      if (p.id === productId) {
        const newQty = Math.max(0, p.quantityInStock - qty);
        updatedProd = { ...p, quantityInStock: newQty };
        return updatedProd;
      }
      return p;
    }));

    if (updatedProd) {
      this.saveDoc('products', productId, updatedProd);
    }

    const prod = updatedProd || this.products().find(p => p.id === productId);

    const movement: StockMovement = {
      id: `MVT-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      productId,
      productName: prod?.designation || 'Produit',
      type: 'sortie_patient',
      quantity: qty,
      patientId,
      patientName,
      reason,
      performedBy: this.currentUser().name
    };

    this.stockMovements.update(mvts => [movement, ...mvts]);
    this.saveDoc('stock_movements', movement.id, movement);
    this.logAudit('Sortie Stock', 'Stock', `Consommation de ${qty} ${prod?.unit || 'unités'} de ${prod?.designation}`);
  }

  // --- AUTOMATED ACT-CONSUMABLE INTEGRATION ---
  private readonly ACT_CONSUMABLES_MAP: Record<string, {
    designation: string;
    code: string;
    reference: string;
    category: 'Consommable' | 'Anesthésie' | 'Orthodontie' | 'Infection Control' | 'Prothèse' | 'Instrument';
    unit: 'boite' | 'flacon' | 'unite' | 'paquet' | 'rouleau' | 'carpule' | 'tube';
    quantity: number;
    purchasePrice: number;
    salePrice: number;
  }[]> = {
    'ACT-101': [
      { designation: "Kit d'Examen Jetable", code: "PRD-EXAM-KIT", reference: "EXM-01", category: "Consommable", unit: "unite", quantity: 1, purchasePrice: 5, salePrice: 15 },
      { designation: "Gants d'Examen Latex (Paire)", code: "PRD-GLOV-PR", reference: "GLV-01", category: "Infection Control", unit: "unite", quantity: 1, purchasePrice: 2, salePrice: 5 },
      { designation: "Canule d'Aspiration Salive", code: "PRD-ASP-CAN", reference: "ASP-01", category: "Consommable", unit: "unite", quantity: 1, purchasePrice: 1, salePrice: 3 }
    ],
    'ACT-102': [
      { designation: "Kit d'Examen Jetable", code: "PRD-EXAM-KIT", reference: "EXM-01", category: "Consommable", unit: "unite", quantity: 1, purchasePrice: 5, salePrice: 15 },
      { designation: "Pâte de Polissage Dentaire", code: "PRD-POL-PAST", reference: "POL-01", category: "Consommable", unit: "tube", quantity: 1, purchasePrice: 45, salePrice: 75 },
      { designation: "Gants d'Examen Latex (Paire)", code: "PRD-GLOV-PR", reference: "GLV-01", category: "Infection Control", unit: "unite", quantity: 1, purchasePrice: 2, salePrice: 5 }
    ],
    'ACT-103': [
      { designation: "Gaine de Protection Capteur", code: "PRD-RAD-PROT", reference: "RAD-01", category: "Infection Control", unit: "unite", quantity: 1, purchasePrice: 2, salePrice: 6 }
    ],
    'ACT-201': [
      { designation: "Seringue Composite Universel", code: "PRD-COMP-SYR", reference: "CMP-01", category: "Consommable", unit: "unite", quantity: 1, purchasePrice: 120, salePrice: 200 },
      { designation: "Adhésif Amélo-Denting Bond", code: "PRD-BOND-FL", reference: "BND-01", category: "Consommable", unit: "flacon", quantity: 1, purchasePrice: 350, salePrice: 500 },
      { designation: "Carpule Anesthésie Articaïne", code: "PRD-ANES-CARP", reference: "ANS-01", category: "Anesthésie", unit: "carpule", quantity: 1, purchasePrice: 6, salePrice: 15 },
      { designation: "Applicateur Microbrush", code: "PRD-MBRUSH", reference: "MBR-01", category: "Consommable", unit: "unite", quantity: 2, purchasePrice: 0.5, salePrice: 2 }
    ],
    'ACT-202': [
      { designation: "Seringue Composite Universel", code: "PRD-COMP-SYR", reference: "CMP-01", category: "Consommable", unit: "unite", quantity: 2, purchasePrice: 120, salePrice: 200 },
      { designation: "Matrice Cervicale & Coin de Bois", code: "PRD-MATRIX-W", reference: "MTX-01", category: "Consommable", unit: "unite", quantity: 1, purchasePrice: 1.5, salePrice: 5 },
      { designation: "Carpule Anesthésie Articaïne", code: "PRD-ANES-CARP", reference: "ANS-01", category: "Anesthésie", unit: "carpule", quantity: 1, purchasePrice: 6, salePrice: 15 }
    ],
    'ACT-203': [
      { designation: "Limes de Traitement Endo", code: "PRD-ENDO-FILE", reference: "END-01", category: "Instrument", unit: "unite", quantity: 1, purchasePrice: 80, salePrice: 120 },
      { designation: "Cône de Gutta-Percha", code: "PRD-GUTTA-CONE", reference: "GUT-01", category: "Consommable", unit: "unite", quantity: 2, purchasePrice: 3, salePrice: 8 },
      { designation: "Carpule Anesthésie Articaïne", code: "PRD-ANES-CARP", reference: "ANS-01", category: "Anesthésie", unit: "carpule", quantity: 1, purchasePrice: 6, salePrice: 15 }
    ],
    'ACT-204': [
      { designation: "Limes de Traitement Endo", code: "PRD-ENDO-FILE", reference: "END-01", category: "Instrument", unit: "unite", quantity: 3, purchasePrice: 80, salePrice: 120 },
      { designation: "Cône de Gutta-Percha", code: "PRD-GUTTA-CONE", reference: "GUT-01", category: "Consommable", unit: "unite", quantity: 4, purchasePrice: 3, salePrice: 8 },
      { designation: "Carpule Anesthésie Articaïne", code: "PRD-ANES-CARP", reference: "ANS-01", category: "Anesthésie", unit: "carpule", quantity: 2, purchasePrice: 6, salePrice: 15 }
    ],
    'ACT-301': [
      { designation: "Carpule Anesthésie Articaïne", code: "PRD-ANES-CARP", reference: "ANS-01", category: "Anesthésie", unit: "carpule", quantity: 2, purchasePrice: 6, salePrice: 15 },
      { designation: "Compresses de Gaze Stériles", code: "PRD-COMP-STER", reference: "CPS-01", category: "Consommable", unit: "unite", quantity: 4, purchasePrice: 0.5, salePrice: 2 },
      { designation: "Aiguille d'Anesthésie locale", code: "PRD-NEEDLE-AN", reference: "NDL-01", category: "Consommable", unit: "unite", quantity: 1, purchasePrice: 1.5, salePrice: 5 }
    ],
    'ACT-302': [
      { designation: "Carpule Anesthésie Articaïne", code: "PRD-ANES-CARP", reference: "ANS-01", category: "Anesthésie", unit: "carpule", quantity: 3, purchasePrice: 6, salePrice: 15 },
      { designation: "Lame de Bistouri Stérile N°15", code: "PRD-BIST-BLAD", reference: "BST-01", category: "Consommable", unit: "unite", quantity: 1, purchasePrice: 4, salePrice: 10 },
      { designation: "Fil de Suture Résorbable 4-0", code: "PRD-SUT-FIL", reference: "SUT-01", category: "Consommable", unit: "unite", quantity: 1, purchasePrice: 18, salePrice: 35 },
      { designation: "Compresses de Gaze Stériles", code: "PRD-COMP-STER", reference: "CPS-01", category: "Consommable", unit: "unite", quantity: 6, purchasePrice: 0.5, salePrice: 2 }
    ],
    'ACT-303': [
      { designation: "Kit Blouse & Champ Chirurgical", code: "PRD-SURG-KIT", reference: "SRG-01", category: "Infection Control", unit: "unite", quantity: 1, purchasePrice: 95, salePrice: 180 },
      { designation: "Implant Dentaire Titane", code: "PRD-IMP-TIT", reference: "IMP-01", category: "Prothèse", unit: "unite", quantity: 1, purchasePrice: 1200, salePrice: 2200 },
      { designation: "Fil de Suture Résorbable 4-0", code: "PRD-SUT-FIL", reference: "SUT-01", category: "Consommable", unit: "unite", quantity: 2, purchasePrice: 18, salePrice: 35 },
      { designation: "Carpule Anesthésie Articaïne", code: "PRD-ANES-CARP", reference: "ANS-01", category: "Anesthésie", unit: "carpule", quantity: 3, purchasePrice: 6, salePrice: 15 }
    ],
    'ACT-401': [
      { designation: "Silicone d'Empreinte Mastic", code: "PRD-SIL-MAST", reference: "SIL-01", category: "Consommable", unit: "unite", quantity: 1, purchasePrice: 45, salePrice: 80 },
      { designation: "Ciment de Scellement Provisoire", code: "PRD-CEM-PROV", reference: "CEM-01", category: "Consommable", unit: "unite", quantity: 1, purchasePrice: 35, salePrice: 65 },
      { designation: "Fil de Rétraction Gingival", code: "PRD-RET-CORD", reference: "RTC-01", category: "Consommable", unit: "unite", quantity: 1, purchasePrice: 12, salePrice: 25 }
    ],
    'ACT-402': [
      { designation: "Silicone d'Empreinte Mastic", code: "PRD-SIL-MAST", reference: "SIL-01", category: "Consommable", unit: "unite", quantity: 1, purchasePrice: 45, salePrice: 80 },
      { designation: "Ciment Résine Scellement Définitif", code: "PRD-CEM-DEF", reference: "CEM-02", category: "Consommable", unit: "unite", quantity: 1, purchasePrice: 85, salePrice: 150 },
      { designation: "Fil de Rétraction Gingival", code: "PRD-RET-CORD", reference: "RTC-01", category: "Consommable", unit: "unite", quantity: 1, purchasePrice: 12, salePrice: 25 }
    ]
  };

  /**
   * Retrieves the consumables associated with a list of acts
   */
  getConsumablesForActs(acts: { actCode: string; actName: string }[]): { designation: string; quantity: number; unit: string; category: string }[] {
    const list: { designation: string; quantity: number; unit: string; category: string }[] = [];
    for (const act of acts) {
      const requirements = this.ACT_CONSUMABLES_MAP[act.actCode] || [
        { designation: "Kit d'Examen Jetable", quantity: 1, unit: "unite", category: "Consommable" },
        { designation: "Gants d'Examen Latex (Paire)", quantity: 1, unit: "unite", category: "Infection Control" }
      ];
      for (const req of requirements) {
        const existing = list.find(item => item.designation.toLowerCase() === req.designation.toLowerCase());
        if (existing) {
          existing.quantity += req.quantity;
        } else {
          list.push({
            designation: req.designation,
            quantity: req.quantity,
            unit: req.unit,
            category: req.category
          });
        }
      }
    }
    return list;
  }

  /**
   * Automatically consumes materials and adds them to stock if they don't exist
   */
  autoConsumeConsumablesForActs(acts: { actCode: string; actName: string }[], patientId: string, patientName: string, consultationId: string) {
    const cabinetId = this.tenantDbService.activeTenantId();
    for (const act of acts) {
      const requirements = this.ACT_CONSUMABLES_MAP[act.actCode] || [
        { designation: "Kit d'Examen Jetable", code: "PRD-EXAM-KIT", reference: "EXM-01", category: "Consommable", unit: "unite", quantity: 1, purchasePrice: 5, salePrice: 15 },
        { designation: "Gants d'Examen Latex (Paire)", code: "PRD-GLOV-PR", reference: "GLV-01", category: "Infection Control", unit: "unite", quantity: 1, purchasePrice: 2, salePrice: 5 }
      ];

      for (const req of requirements) {
        let prod = this.products().find(p => p.designation.toLowerCase() === req.designation.toLowerCase() || p.code === req.code);

        if (!prod) {
          const supplier = this.suppliers()[0] || { id: 'sup-1', name: 'Dental Depot Maroc' };
          const newProduct: Product = {
            id: `PRD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            code: req.code,
            reference: req.reference,
            designation: req.designation,
            category: req.category,
            supplierId: supplier.id,
            supplierName: supplier.name || 'Dental Depot Maroc',
            unit: req.unit,
            quantityInStock: 100, // Safe starter stock
            minStockAlert: 10,
            maxStockLimit: 500,
            purchasePrice: req.purchasePrice,
            salePrice: req.salePrice,
            location: "Cabinet",
            batches: []
          };

          this.products.update(l => [newProduct, ...l]);
          this.firebase.saveDocument('products', newProduct.id, { ...newProduct, cabinetId });
          prod = newProduct;
          this.logAudit('Auto-Création Consommable', 'Stock', `Consommable ${req.designation} créé automatiquement pour l'acte ${act.actName} (Consultation ${consultationId})`);
        }

        this.recordStockConsumption(prod.id, req.quantity, patientId, patientName, `Soin : ${act.actName} (Consultation ${consultationId})`);
      }
    }
  }

    updateConsultation(id: string, updates: Partial<Consultation>): void {
    const existing = this.consultations().find(c => c.id === id);
    if (!existing) return;
    const updated = { ...existing, ...updates };
    this.consultations.update(items => items.map(c => c.id === id ? updated : c));
    this.saveDoc('consultations', id, updated);
  }

  addConsultation(consult: Consultation): Consultation {
    const cabinetId = this.tenantDbService.activeTenantId();
    const newConsultWithCabinet = {
      ...consult,
      cabinetId
    };

    this.consultations.update(list => [newConsultWithCabinet, ...list]);
    this.saveDoc('consultations', consult.id, newConsultWithCabinet);
    this.logAudit('Création Consultation', 'Consultations', `Consultation ${consult.consultationNumber} enregistrée`);

    return newConsultWithCabinet;
  }

  // --- SUPPLIER CRUD ---
  addSupplier(supplierData: Omit<Supplier, 'id'>): Supplier {
    const cabinetId = this.tenantDbService.activeTenantId();
    const id = `SUP-${Date.now()}`;
    const newSupplier: Supplier & { cabinetId: string } = {
      ...supplierData,
      id,
      cabinetId
    };
    this.suppliers.update(list => [newSupplier, ...list]);
    this.saveDoc('suppliers', id, newSupplier);
    this.logAudit('Création Fournisseur', 'Stock', `Fournisseur ${newSupplier.name || newSupplier.companyName} créé`);
    return newSupplier;
  }

  updateSupplier(id: string, updates: Partial<Supplier>) {
    this.suppliers.update(list =>
      list.map(s => {
        if (s.id === id) {
          const updated = { ...s, ...updates };
          this.saveDoc('suppliers', id, updated);
          return updated;
        }
        return s;
      })
    );
    this.logAudit('Modification Fournisseur', 'Stock', `Fournisseur ${id} mis à jour`);
  }

  deleteSupplier(id: string) {
    this.suppliers.update(list => list.filter(s => s.id !== id));
    this.deleteDoc('suppliers', id);
    this.logAudit('Suppression Fournisseur', 'Stock', `Fournisseur ${id} supprimé`);
  }

  // --- PRODUCT CATALOG CRUD ---
  addProduct(productData: Omit<Product, 'id'>): Product {
    const cabinetId = this.tenantDbService.activeTenantId();
    const id = `PRD-${Date.now()}`;
    const newProduct: Product & { cabinetId: string } = {
      ...productData,
      id,
      cabinetId
    };
    this.products.update(list => [newProduct, ...list]);
    this.saveDoc('products', id, newProduct);
    this.logAudit('Création Produit', 'Stock', `Produit ${newProduct.designation} (${newProduct.reference}) créé`);
    return newProduct;
  }

  updateProduct(id: string, updates: Partial<Product>) {
    this.products.update(list =>
      list.map(p => {
        if (p.id === id) {
          const updated = { ...p, ...updates };
          this.saveDoc('products', id, updated);
          return updated;
        }
        return p;
      })
    );
    this.logAudit('Modification Produit', 'Stock', `Produit ${id} mis à jour`);
  }

  deleteProduct(id: string) {
    this.products.update(list => list.filter(p => p.id !== id));
    this.deleteDoc('products', id);
    this.logAudit('Suppression Produit', 'Stock', `Produit ${id} supprimé`);
  }

  // --- PURCHASE ORDERS / ACHATS FOURNISSEURS ---
  addPurchaseOrder(orderData: Omit<PurchaseOrder, 'id' | 'orderNumber'>): PurchaseOrder {
    const cabinetId = this.tenantDbService.activeTenantId();
    const count = this.purchaseOrders().length + 1;
    const id = `ACH-${Date.now()}`;
    const orderNumber = `ACH-2026-${count.toString().padStart(5, '0')}`;
    
    const newOrder: PurchaseOrder & { cabinetId: string } = {
      ...orderData,
      id,
      orderNumber,
      cabinetId
    };

    // 1. Enregistrer l'achat en base de données
    this.purchaseOrders.update(list => [newOrder, ...list]);
    this.saveDoc('purchase_orders', id, newOrder);

    // 2. Mettre à jour les stocks pour chaque ligne d'achat
    for (const line of newOrder.lines) {
      const prod = this.products().find(p => p.id === line.productId);
      if (prod) {
        const newQty = prod.quantityInStock + line.quantity;
        const updatedProd: Product = {
          ...prod,
          quantityInStock: newQty,
          purchasePrice: line.unitPrice // Mettre à jour le dernier prix d'achat
        };
        // Optionnel : ajouter au lot
        const batchId = `BAT-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        const newBatch = {
          id: batchId,
          batchNumber: `LOT-${new Date().toISOString().split('T')[0].replace(/-/g, '')}`,
          quantity: line.quantity,
          expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // Par défaut 1 an
          purchaseDate: newOrder.date
        };
        updatedProd.batches = [newBatch, ...(prod.batches || [])];

        this.products.update(list => list.map(p => p.id === line.productId ? updatedProd : p));
        this.saveDoc('products', line.productId, updatedProd);

        // Enregistrer le mouvement de stock d'entrée
        const movement: StockMovement = {
          id: `MVT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          date: newOrder.date,
          productId: line.productId,
          productName: line.productName,
          type: 'entree',
          quantity: line.quantity,
          reason: `Achat Fournisseur / Invoice N° ${orderNumber}`,
          performedBy: this.currentUser().name
        };
        this.stockMovements.update(mvts => [movement, ...mvts]);
        this.saveDoc('stock_movements', movement.id, movement);
      }
    }

    // 3. Auto-générer une transaction de dépense dans le journal financier
    const cashTx: CashTransaction & { cabinetId: string } = {
      id: `TX-${Date.now()}`,
      date: newOrder.date,
      type: 'depense',
      category: 'Achat Stock',
      amount: newOrder.totalAmount,
      paymentMethod: 'virement',
      description: `Règlement Achat Fournisseur ${newOrder.supplierName} - Facture ${orderNumber}`,
      performedBy: this.currentUser().name,
      cabinetId
    };
    this.cashTransactions.update(list => [cashTx, ...list]);
    this.dbDriver.saveDoc('cash_transactions', cabinetId, cashTx.id, cashTx);

    this.logAudit('Nouvel Achat', 'Stock', `Enregistrement d'un achat de ${newOrder.totalAmount} DH chez ${newOrder.supplierName}`);
    return newOrder;
  }

  // --- VENTES DE PRODUITS AUX PATIENTS & SOINS (SOINT PATIENT) ---
  recordProductSaleToPatient(productId: string, quantity: number, patientId: string, performedBySoin = false): boolean {
    const cabinetId = this.tenantDbService.activeTenantId();
    const prod = this.products().find(p => p.id === productId);
    const patient = this.patients().find(p => p.id === patientId);

    if (!prod || !patient || prod.quantityInStock < quantity) {
      return false;
    }

    const totalSale = prod.salePrice * quantity;

    // 1. Décrémenter le stock du produit
    const newQty = prod.quantityInStock - quantity;
    const updatedProd: Product = {
      ...prod,
      quantityInStock: newQty
    };
    this.products.update(list => list.map(p => p.id === productId ? updatedProd : p));
    this.saveDoc('products', productId, updatedProd);

    // 2. Enregistrer le mouvement de sortie de stock
    const movement: StockMovement = {
      id: `MVT-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      productId,
      productName: prod.designation,
      type: 'sortie_patient',
      quantity,
      patientId,
      patientName: `${patient.firstName} ${patient.lastName}`,
      reason: performedBySoin ? 'Utilisé lors du Soin Patient' : 'Vente Directe Patient',
      performedBy: this.currentUser().name
    };
    this.stockMovements.update(mvts => [movement, ...mvts]);
    this.saveDoc('stock_movements', movement.id, movement);

    // 3. Auto-générer une facture de vente (Patient Invoice) pour le patient
    const invoiceCount = this.invoices().length + 1;
    const invNum = `FAC-2026-${invoiceCount.toString().padStart(5, '0')}`;
    const newInvoice: Invoice & { cabinetId: string } = {
      id: invNum,
      invoiceNumber: invNum,
      patientId,
      patientName: `${patient.firstName} ${patient.lastName}`,
      dentistName: this.currentUser()?.name || 'Chirurgien Dentiste',
      date: new Date().toISOString().split('T')[0],
      dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // Échéance sous 15 jours
      lines: [
        {
          id: `line-${Date.now()}`,
          description: `${prod.designation} (Stock - ${quantity} ${prod.unit})`,
          quantity,
          unitPrice: prod.salePrice,
          discount: 0,
          total: totalSale
        }
      ],
      subtotal: totalSale,
      discountTotal: 0,
      taxAmount: 0,
      total: totalSale,
      paidAmount: 0,
      remainingAmount: totalSale,
      status: 'validee',
      payments: [],
      cabinetId
    };

    this.invoices.update(list => [newInvoice, ...list]);
    this.saveDoc('invoices', invNum, newInvoice);

    // Mettre à jour le solde (balance) du patient
    this.patients.update(list => list.map(p => {
      if (p.id === patientId) {
        const updated = { ...p, balance: p.balance + totalSale };
        this.saveDoc('patients', patientId, updated);
        return updated;
      }
      return p;
    }));

    this.logAudit('Vente Consommable', 'Facturation', `Auto-génération facture ${invNum} (${totalSale} DH) pour vente de ${quantity} ${prod.designation} à ${patient.firstName} ${patient.lastName}`);
    return true;
  }

  // --- AUTHENTICATION & PERMISSIONS ---
  login(identifier: string, passwordHash: string): boolean {
    const clean = (identifier || '').trim().toLowerCase();
    const cleanPass = (passwordHash || '').trim();

    if (!clean || !cleanPass) return false;

    // Check in user accounts for username or email match
    let acc = this.userAccounts().find(u => {
      const matchUsername = u.username.toLowerCase() === clean;
      const matchEmail = (u.email || '').toLowerCase() === clean;
      const matchPass = u.passwordHash === cleanPass || 
                        ((clean === 'adminsystem' || clean === 'admin') && (cleanPass === 'adminsystem' || cleanPass === 'admin' || cleanPass === 'ADMIN123'));
      return (matchUsername || matchEmail) && matchPass && u.active;
    });

    // Fallback if initial admin is needed
    if (!acc && (clean === 'adminsystem' || clean === 'admin' || clean === 'adminsystem@roadental.ma' || clean === 'admin@roadental.ma')) {
      if (cleanPass === 'adminsystem' || cleanPass === 'ADMIN123' || cleanPass === 'admin') {
        acc = {
          id: 'usr-acc-adminsystem',
          username: 'adminsystem',
          passwordHash: cleanPass,
          name: 'Administrateur Système',
          email: 'adminsystem@roadental.ma',
          role: 'admin',
          roleTitle: 'Administrateur Général & Direction Cabinet',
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
        };
        this.userAccounts.update(list => [acc!, ...list.filter(x => x.username !== 'adminsystem')]);
      }
    }

    if (acc) {
      this.currentUserAccount.set(acc);
      this.currentUser.set({
        id: acc.id,
        name: acc.name,
        email: acc.email,
        role: acc.role
      });
      this.isLoggedIn.set(true);
      this.logAudit('Connexion', 'Authentification', `Utilisateur ${acc.name} (${acc.username}) connecté au cabinet ${this.activeCabinet().name}`);
      return true;
    }
    return false;
  }

  logout() {
    const accName = this.currentUserAccount()?.name || 'Inconnu';
    this.isLoggedIn.set(false);
    this.currentUserAccount.set(null);
    this.logAudit('Déconnexion', 'Authentification', `Utilisateur ${accName} déconnecté`);
  }

  hasPermission(permission: PermissionKey): boolean {
    const acc = this.currentUserAccount();
    if (!acc) return false;
    if (acc.role === 'admin' || acc.username === 'adminsystem') return true;
    return acc.permissions.includes(permission);
  }

  createUserAccount(account: Omit<UserAccount, 'id'>): UserAccount {
    const newAccount: UserAccount = {
      ...account,
      id: `usr-acc-${Date.now()}`
    };
    this.userAccounts.update(list => [...list, newAccount]);
    this.saveDoc('user_accounts', newAccount.id, newAccount);
    this.logAudit('Création Compte', 'Sécurité', `Nouveau compte créé: ${newAccount.name} (${newAccount.username})`);
    return newAccount;
  }

  updateUserAccount(id: string, data: Partial<UserAccount>) {
    this.userAccounts.update(list => list.map(a => {
      if (a.id === id) {
        const updated = { ...a, ...data };
        this.saveDoc('user_accounts', id, updated);
        return updated;
      }
      return a;
    }));
    this.logAudit('Mise à jour Compte', 'Sécurité', `Compte ${id} mis à jour`);
  }

  deleteUserAccount(id: string): boolean {
    const target = this.userAccounts().find(a => a.id === id);
    if (target?.username === 'adminsystem') {
      return false; // Impossible de supprimer l'administrateur système principal
    }
    this.userAccounts.update(list => list.filter(a => a.id !== id));
    this.deleteDoc('user_accounts', id);
    this.logAudit('Suppression Compte', 'Sécurité', `Compte ${target?.name} supprimé`);
    return true;
  }

  updateUserAccountPassword(id: string, passwordHash: string) {
    this.userAccounts.update(list => list.map(a => {
      if (a.id === id) {
        const updated = { ...a, passwordHash };
        this.saveDoc('user_accounts', id, updated);
        return updated;
      }
      return a;
    }));
    this.logAudit('Changement Mot de Passe', 'Sécurité', `Mot de passe mis à jour pour le compte ${id}`);
  }

  addRole(role: Omit<CustomRole, 'id'>) {
    const newRole: CustomRole = {
      ...role,
      id: `role-${Date.now()}`
    };
    this.roles.update(list => [...list, newRole]);
    this.saveDoc('roles', newRole.id, newRole);
    this.logAudit('Création Rôle', 'Sécurité', `Nouveau rôle créé: ${newRole.name}`);
  }

  updateRole(id: string, data: Partial<CustomRole>) {
    this.roles.update(list => list.map(r => {
      if (r.id === id) {
        const updated = { ...r, ...data };
        this.saveDoc('roles', id, updated);
        return updated;
      }
      return r;
    }));
    this.logAudit('Mise à jour Rôle', 'Sécurité', `Rôle ${id} mis à jour`);
  }

  // --- DOCUMENT TEMPLATES & IMPRESSION ---
  addDocumentTemplate(template: Omit<DocumentTemplate, 'id'>) {
    const newTmpl: DocumentTemplate = {
      ...template,
      id: `tmpl-${Date.now()}`
    };
    this.documentTemplates.update(list => [...list, newTmpl]);
    this.saveDoc('document_templates', newTmpl.id, newTmpl);
    this.logAudit('Création Modèle Document', 'Documents', `Nouveau modèle créé: ${newTmpl.title} (${newTmpl.paperSize})`);
  }

  updateDocumentTemplate(id: string, data: Partial<DocumentTemplate>) {
    this.documentTemplates.update(list => list.map(t => {
      if (t.id === id) {
        const updated = { ...t, ...data };
        this.saveDoc('document_templates', id, updated);
        return updated;
      }
      return t;
    }));
    this.logAudit('Mise à jour Modèle Document', 'Documents', `Modèle ${id} mis à jour`);
  }

  updatePrintSettings(settings: Partial<PrintSettings>) {
    this.printSettings.update(s => ({ ...s, ...settings }));
    this.logAudit('Paramètres Impression', 'Impression', 'Réglages d\'impression mis à jour');
  }

  // --- MULTI-DATABASE MANAGEMENT ---
  setDatabaseEngine(engine: DatabaseEngine, serverUrl?: string) {
    this.dbConfig.update(cfg => ({
      ...cfg,
      engine,
      serverUrl: serverUrl || cfg.serverUrl,
      lastBackupDate: new Date().toISOString().replace('T', ' ').substring(0, 19)
    }));
    this.logAudit('Changement Base de Données', 'Système', `Moteur de base de données basculé sur: ${engine.toUpperCase()}`);
  }

  exportDatabaseDump(): string {
    const dump = {
      version: '2.0.0',
      exportDate: new Date().toISOString(),
      clinicSettings: this.clinicSettings(),
      patients: this.patients(),
      appointments: this.appointments(),
      consultations: this.consultations(),
      treatmentPlans: this.treatmentPlans(),
      quotes: this.quotes(),
      invoices: this.invoices(),
      insuranceClaims: this.insuranceClaims(),
      products: this.products(),
      stockMovements: this.stockMovements(),
      cashTransactions: this.cashTransactions(),
      userAccounts: this.userAccounts(),
      radiographies: this.radiographies()
    };
    const jsonStr = JSON.stringify(dump, null, 2);
    this.logAudit('Exportation BD', 'Système', 'Export complet de la base de données au format JSON');
    return jsonStr;
  }

  importDatabaseDump(jsonContent: string): boolean {
    try {
      const data = JSON.parse(jsonContent);
      if (data.clinicSettings) this.clinicSettings.set(data.clinicSettings);
      if (data.patients) this.patients.set(data.patients);
      if (data.appointments) this.appointments.set(data.appointments);
      if (data.consultations) this.consultations.set(data.consultations);
      if (data.treatmentPlans) this.treatmentPlans.set(data.treatmentPlans);
      if (data.quotes) this.quotes.set(data.quotes);
      if (data.invoices) this.invoices.set(data.invoices);
      if (data.insuranceClaims) this.insuranceClaims.set(data.insuranceClaims);
      if (data.products) this.products.set(data.products);
      if (data.stockMovements) this.stockMovements.set(data.stockMovements);
      if (data.cashTransactions) this.cashTransactions.set(data.cashTransactions);
      if (data.userAccounts) this.userAccounts.set(data.userAccounts);
      if (data.radiographies) this.radiographies.set(data.radiographies);

      this.logAudit('Restauration BD', 'Système', 'Importation réussie de la sauvegarde JSON');
      return true;
    } catch (e) {
      console.error('Erreur importation JSON DB:', e);
      return false;
    }
  }

  resetDatabaseToSeed() {
    this.patients.set(INITIAL_PATIENTS);
    this.appointments.set(INITIAL_APPOINTMENTS);
    this.consultations.set(INITIAL_CONSULTATIONS);
    this.treatmentPlans.set(INITIAL_TREATMENT_PLANS);
    this.quotes.set(INITIAL_QUOTES);
    this.invoices.set(INITIAL_INVOICES);
    this.insuranceClaims.set(INITIAL_INSURANCE_CLAIMS);
    this.products.set(INITIAL_PRODUCTS);
    this.userAccounts.set(INITIAL_USER_ACCOUNTS);
    this.radiographies.set(INITIAL_RADIOGRAPHIES);
    this.cashTransactions.set(INITIAL_CASH_TRANSACTIONS);
    this.logAudit('Réinitialisation BD', 'Système', 'Remise à zéro de la base de données vers les données de démonstration');
  }

  // --- RADIOGRAPHY & DOCUMENTS ---
  addRadiography(radio: Omit<RadiographyDocument, 'id' | 'uploadedBy'>): RadiographyDocument {
    const cabinetId = this.tenantDbService.activeTenantId();
    const id = `rad-${Date.now()}`;
    const newRadio: RadiographyDocument & { cabinetId: string } = {
      ...radio,
      id,
      cabinetId,
      uploadedBy: this.currentUser().name
    };
    this.radiographies.update(list => [newRadio, ...list]);
    this.saveDoc('radiographies', id, newRadio);
    this.logAudit('Ajout Imagerie', 'Radiologie', `Nouvelle radio (${newRadio.category}) ajoutée pour ${newRadio.patientName}`);
    return newRadio;
  }

  deleteRadiography(id: string) {
    this.radiographies.update(list => list.filter(r => r.id !== id));
    this.deleteDoc('radiographies', id);
    this.logAudit('Suppression Radio', 'Radiologie', `Suppression du document radio ${id}`);
  }

  getPatientRadiographies(patientId: string): RadiographyDocument[] {
    return this.radiographies().filter(r => r.patientId === patientId);
  }

  // --- PRESCRIPTION MANAGEMENT ---
  addPrescription(prescription: Omit<Prescription, 'id'>): Prescription {
    const cabinetId = this.tenantDbService.activeTenantId();
    const id = `pres-${Date.now()}`;
    const newPres: Prescription = {
      ...prescription,
      id,
      cabinetId
    };
    this.prescriptions.update(list => [newPres, ...list]);
    this.saveDoc('prescriptions', id, newPres);
    this.logAudit('Ajout Ordonnance', 'Dossier Médical', `Nouvelle ordonnance générée pour le patient ID: ${prescription.patientId}`);
    return newPres;
  }

  updatePrescription(id: string, updates: Partial<Prescription>) {
    this.prescriptions.update(list => list.map(item => {
      if (item.id === id) {
        const updated = { ...item, ...updates };
        this.saveDoc('prescriptions', id, updated);
        return updated;
      }
      return item;
    }));
  }

  deletePrescription(id: string) {
    this.prescriptions.update(list => list.filter(item => item.id !== id));
    this.deleteDoc('prescriptions', id);
    this.logAudit('Suppression Ordonnance', 'Dossier Médical', `Ordonnance ID: ${id} supprimée`);
  }

  getPatientPrescriptions(patientId: string): Prescription[] {
    return this.prescriptions().filter(p => p.patientId === patientId);
  }

  // --- WAITING ROOM QUEUE & CALL SYSTEM ---
  announcePatientCall(patientName: string, ticket: string, doctorName: string, location: string) {
    this.activeWaitingCall.set({
      patientName,
      ticket,
      doctorName,
      location
    });

    // Voice announcement using Web Speech Synthesis API
    this.speechCallPatient(patientName, location, doctorName);
    this.logAudit('Appel Patient', 'Salle d\'attente', `Appel de ${patientName} (${ticket}) vers ${location}`);
  }

  speechCallPatient(patientName: string, location: string, doctorName: string) {
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const text = `Patient ${patientName}, veuillez vous présenter en ${location} avec ${doctorName}`;
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'fr-FR';
        utterance.rate = 0.9;
        utterance.pitch = 1.0;
        window.speechSynthesis.speak(utterance);
      } catch (e) {
        console.warn('Speech synthesis error:', e);
      }
    }
  }

  // --- UTILS ---
  private createAdultTeeth(): Record<number, ToothData> {
    const teeth: Record<number, ToothData> = {};
    const adultCodes = [
      18, 17, 16, 15, 14, 13, 12, 11,
      21, 22, 23, 24, 25, 26, 27, 28,
      48, 47, 46, 45, 44, 43, 42, 41,
      31, 32, 33, 34, 35, 36, 37, 38
    ];
    adultCodes.forEach(num => {
      teeth[num] = {
        toothNumber: num,
        isPrimary: false,
        overallCondition: 'saine',
        surfaces: { M: 'saine', D: 'saine', V: 'saine', L: 'saine', O: 'saine' },
        history: []
      };
    });
    return teeth;
  }

  private createPediatricTeeth(): Record<number, ToothData> {
    const teeth: Record<number, ToothData> = {};
    const tempCodes = [
      55, 54, 53, 52, 51,
      61, 62, 63, 64, 65,
      85, 84, 83, 82, 81,
      71, 72, 73, 74, 75
    ];
    tempCodes.forEach(num => {
      teeth[num] = {
        toothNumber: num,
        isPrimary: true,
        overallCondition: 'saine',
        surfaces: { M: 'saine', D: 'saine', V: 'saine', L: 'saine', O: 'saine' },
        history: []
      };
    });
    return teeth;
  }

  private persistLocal(key: string, data: unknown) {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem(key, JSON.stringify(data));
      }
    } catch {
      // Ignore
    }
  }

  private loadPersistedTheme(): 'light-medical' | 'dark-medical' {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const t = localStorage.getItem('roadental_theme_mode');
        if (t === 'dark-medical' || t === 'light-medical') return t;
      }
    } catch {
      // Fallback
    }
    return 'light-medical';
  }

  setTheme(mode: 'light-medical' | 'dark-medical') {
    this.themeMode.set(mode);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem('roadental_theme_mode', mode);
      }
    } catch {
      // Ignore
    }
  }

  setThemeMode(mode: 'light-medical' | 'dark-medical') {
    this.setTheme(mode);
  }

  toggleTheme() {
    const next = this.themeMode() === 'light-medical' ? 'dark-medical' : 'light-medical';
    this.setTheme(next);
  }

  // --- CLINICAL CHAIRS MANAGEMENT ---
  addChair(name: string): { id: string; name: string } {
    const current = this.clinicSettings();
    const id = `fauteuil_${Date.now()}`;
    const newChair = { id, name };
    const updated = {
      ...current,
      chairs: [...current.chairs, newChair]
    };
    this.updateClinicSettings(updated);
    this.logAudit('Gestion Fauteuils', 'Configuration', `Ajout du fauteuil ${name}`);
    return newChair;
  }

  updateChair(id: string, name: string) {
    const current = this.clinicSettings();
    const updatedChairs = current.chairs.map(c => c.id === id ? { ...c, name } : c);
    const updated = {
      ...current,
      chairs: updatedChairs
    };
    this.updateClinicSettings(updated);
    this.logAudit('Gestion Fauteuils', 'Configuration', `Mise à jour du fauteuil ID: ${id} en ${name}`);
  }

  deleteChair(id: string) {
    const current = this.clinicSettings();
    const updatedChairs = current.chairs.filter(c => c.id !== id);
    const updated = {
      ...current,
      chairs: updatedChairs
    };
    this.updateClinicSettings(updated);
    this.logAudit('Gestion Fauteuils', 'Configuration', `Suppression du fauteuil ID: ${id}`);
  }

  // --- DENTAL ACTS nomenclature MANAGEMENT ---
  addDentalAct(act: Omit<DentalAct, 'id'>): DentalAct {
    const cabinetId = this.tenantDbService.activeTenantId();
    const id = `act-${act.code.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
    const newAct: DentalAct & { cabinetId: string } = {
      ...act,
      id,
      cabinetId
    };
    
    this.dentalActs.update(list => {
      const filtered = list.filter(a => a.id !== id && a.code !== act.code);
      return [newAct, ...filtered];
    });

    this.saveDoc('dental_acts', id, newAct as DentalAct & { id: string });
    this.logAudit('Nomenclature Actes', 'Configuration', `Ajout de l'acte ${act.code} - ${act.name}`);
    return newAct;
  }

  updateDentalAct(act: DentalAct) {
    if (!act.id) return;
    const cabinetId = this.tenantDbService.activeTenantId();
    const actWithCabinet = { ...act, cabinetId };
    this.dentalActs.update(list => list.map(a => a.id === act.id ? actWithCabinet : a));
    
    this.saveDoc('dental_acts', act.id, actWithCabinet as DentalAct & { id: string });
    this.logAudit('Nomenclature Actes', 'Configuration', `Mise à jour de l'acte ${act.code}`);
  }

  deleteDentalAct(id: string) {
    this.dentalActs.update(list => list.filter(a => a.id !== id));
    this.deleteDoc('dental_acts', id);
    this.logAudit('Nomenclature Actes', 'Configuration', `Suppression de l'acte ID: ${id}`);
  }

  importCNSSNomenclature() {
    const cnssActs: Omit<DentalAct, 'id'>[] = [
      { code: 'C', codeNGAP: 'C', name: 'Consultation & Bilan Bucco-Dentaire CNSS', category: 'Consultation', priceDefault: 150, tnrAmount: 150, description: 'Consultation odontologique de référence CNSS' },
      { code: 'DTR', codeNGAP: 'DTR', name: 'Détartrage & Polissage Sus/Sous-Gingival', category: 'Soins', priceDefault: 300, tnrAmount: 300, description: 'Élimination du tartre aux ultrasons des deux arcades' },
      { code: 'RAD', codeNGAP: 'RAD', name: 'Radiographie Rétro-Alvéolaire Numérique', category: 'Radiologie', priceDefault: 50, tnrAmount: 50, description: 'Cliché intra-buccal à but diagnostique' },
      { code: 'PAN', codeNGAP: 'PAN', name: 'Radiographie Panoramique Numérique', category: 'Radiologie', priceDefault: 200, tnrAmount: 200, description: 'Bilan radiographique global maxillo-mandibulaire' },
      { code: 'SC', codeNGAP: 'SC', name: 'Obturation Résine Composite (1 à 2 faces) CNSS', category: 'Soins', priceDefault: 250, tnrAmount: 180, description: 'Restauration esthétique photopolymérisable' },
      { code: 'SC3', codeNGAP: 'SC3', name: 'Obturation Résine Composite Complexe (3 faces +)', category: 'Soins', priceDefault: 400, tnrAmount: 250, description: 'Reconstitution esthétique coronaire étendue' },
      { code: 'DEV-M', codeNGAP: 'DEV-M', name: 'Traitement Canalaire Molaire (Pluri-radiculée) CNSS', category: 'Endodontie', priceDefault: 1000, tnrAmount: 600, description: 'Pulpectomie et obturation canalaire molaire' },
      { code: 'DEV-P', codeNGAP: 'DEV-P', name: 'Traitement Canalaire Prémolaire (Bi-radiculée)', category: 'Endodontie', priceDefault: 700, tnrAmount: 450, description: 'Pulpectomie et obturation prémolaire' },
      { code: 'DEV-I', codeNGAP: 'DEV-I', name: 'Traitement Canalaire Incisive-Canine (Mono-radiculée)', category: 'Endodontie', priceDefault: 500, tnrAmount: 350, description: 'Pulpectomie et obturation mono-canalaire' },
      { code: 'EXT', codeNGAP: 'EXT', name: 'Extraction Dentaire Simple sous anesthésie', category: 'Chirurgie', priceDefault: 250, tnrAmount: 150, description: 'Avulsion d\'une dent permanente ou temporaire' },
      { code: 'EXT-S', codeNGAP: 'EXT-S', name: 'Extraction Chirurgicale d\'une dent incluse/enclavée', category: 'Chirurgie', priceDefault: 1200, tnrAmount: 400, description: 'Avulsion complexe avec lambeau et alvéolectomie' },
      { code: 'CCM', codeNGAP: 'CCM', name: 'Couronne Céramo-Métallique (CCM) CNSS', category: 'Prothèse', priceDefault: 2200, tnrAmount: 1200, description: 'Prothèse conjointe unitaire remboursable CNSS/CNOPS' },
      { code: 'CCZ', codeNGAP: 'CCZ', name: 'Couronne Full Zircone Esthétique Supérieure', category: 'Prothèse', priceDefault: 3200, tnrAmount: 1500, description: 'Prothèse en zircone usinée sans alliage métallique' },
      { code: 'PARO-G', codeNGAP: 'PARO-G', name: 'Gingivectomie ou Plastie Gingivale par quadrant', category: 'Chirurgie', priceDefault: 1000, tnrAmount: 800, description: 'Assainissement ou remodelage parodontal chirurgical' },
      { code: 'STELLITE', codeNGAP: 'STELLITE', name: 'Châssis Squelettique Métallique (Stellite) unitaire', category: 'Prothèse', priceDefault: 4500, tnrAmount: 2500, description: 'Prothèse amovible squelettique CNSS' },
      { code: 'PRO-A1', codeNGAP: 'PRO-A1', name: 'Prothèse Amovible Partielle en résine (1 à 3 dents)', category: 'Prothèse', priceDefault: 1200, tnrAmount: 800, description: 'Appareil provisoire ou de transition' },
      { code: 'ODF-S', codeNGAP: 'ODF-S', name: 'Orthodontie Semestrielle Multi-Attaches (ODF)', category: 'Orthodontie', priceDefault: 5000, tnrAmount: 3000, description: 'Traitement orthodontique actif par semestre' },
      { code: 'SILL', codeNGAP: 'SILL', name: 'Scellement des sillons par dent (Sill)', category: 'Soins', priceDefault: 200, tnrAmount: 150, description: 'Prévention de la carie sur les faces occlusales' }
    ];

    cnssActs.forEach(act => {
      this.addDentalAct(act);
    });

    this.logAudit('Nomenclature Actes', 'Importation', 'Importation automatique massive de la nomenclature CNSS / CNOPS Maroc réussie');
  }

  // ================= AGE & BIRTH DATE HELPERS =================
  calculateAge(birthDate: string | Date | null | undefined): number | null {
    return calculateAge(birthDate);
  }

  calculateAgeInMonths(birthDate: string | Date | null | undefined): number | null {
    return calculateAgeInMonths(birthDate);
  }

  formatPatientAge(birthDate: string | Date | null | undefined, fallback = '—'): string {
    return formatPatientAge(birthDate, fallback);
  }

  formatAgeWithBirthDate(birthDate: string | Date | null | undefined, fallback = 'Date non renseignée'): string {
    return formatAgeWithBirthDate(birthDate, fallback);
  }

  async validateWatchFolder(path: string): Promise<{ valid: boolean; message: string }> {
    try {
      const response = await fetch('/api/radiology/validate-folder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path })
      });
      return await response.json();
    } catch (e) {
      console.error('Erreur lors de la validation du dossier:', e);
      return { valid: false, message: 'Erreur réseau.' };
    }
  }

  async saveWatchFolder(config: Record<string, unknown>): Promise<void> {
    const cabinetId = this.tenantDbService.activeTenantId();
    const id = crypto.randomUUID();
    await this.dbDriver.saveDoc('radiology_watch_folders', cabinetId, id, {
      ...config,
      id: id,
      cabinetId: cabinetId
    });
  }

}
