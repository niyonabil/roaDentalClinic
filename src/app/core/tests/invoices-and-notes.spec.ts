import { TestBed } from '@angular/core/testing';
import { vi, describe, beforeEach, it, expect } from 'vitest';
import { DentalDataService } from '../services/dental-data.service';
import { DatabaseConfigService } from '../services/database-config.service';
import { DatabaseDriverService } from '../services/database-driver';
import { TenantDatabaseService } from '../services/tenant-database.service';
import { FirebaseService } from '../services/firebase.service';
import { Consultation, Patient } from '../models/dental.types';

describe('FACTURES, NOTES D\'HONORAIRES & PRÉVENTION DOUBLE FACTURATION', () => {
  let service: DentalDataService;
  let configService: DatabaseConfigService;
  let patient: Patient;
  const TEST_CABINET_ID = 'tenant-fes-05';

  beforeEach(() => {
    const mockFirebase = {
      saveDocument: vi.fn().mockResolvedValue(true),
      deleteDocument: vi.fn().mockResolvedValue(true),
      subscribeToCollection: vi.fn(),
      switchTenantInstance: vi.fn().mockReturnValue({ success: true, databaseId: 'test-db' })
    };

    TestBed.configureTestingModule({
      providers: [
        DentalDataService,
        DatabaseConfigService,
        DatabaseDriverService,
        TenantDatabaseService,
        { provide: FirebaseService, useValue: mockFirebase }
      ]
    });

    service = TestBed.inject(DentalDataService);
    configService = TestBed.inject(DatabaseConfigService);

    configService.setActiveCabinetId(TEST_CABINET_ID);
    service.switchCabinet(TEST_CABINET_ID);

    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.clear();
    }

    patient = service.addPatient({
      firstName: 'Khadija',
      lastName: 'Bennis',
      gender: 'F',
      birthDate: '1991-03-25',
      phone: '0661998877',
      address: 'Fès',
      status: 'actif',
      dentitionType: 'adult'
    });
  });

  describe('8. TESTS CRUD — FACTURES', () => {
    it('devrait créer une facture avec un ou plusieurs actes, remises et quantités', () => {
      const inv = service.createInvoice({
        patientId: patient.id,
        patientName: `${patient.firstName} ${patient.lastName}`,
        date: '2026-08-26',
        items: [
          { actCode: 'ACT-102', description: 'Détartrage', quantity: 1, unitPrice: 500, totalPrice: 500 },
          { actCode: 'ACT-201', description: 'Composite 2 faces', quantity: 2, unitPrice: 400, totalPrice: 800 }
        ],
        subtotal: 1300,
        discountAmount: 100,
        taxAmount: 0,
        total: 1200,
        createdBy: 'Dr. Idrissi'
      });

      expect(inv.id).toBeDefined();
      expect(inv.invoiceNumber).toContain('FAC-2026-');
      expect(inv.total).toBe(1200);
      expect(inv.remainingAmount).toBe(1200);
      expect(inv.paidAmount).toBe(0);
      expect(inv.status).toBe('validee');
    });

    it('devrait annuler une facture et réinitialiser le solde restant', () => {
      const inv = service.createInvoice({
        patientId: patient.id,
        patientName: `${patient.firstName} ${patient.lastName}`,
        date: '2026-08-26',
        items: [
          { actCode: 'ACT-102', description: 'Détartrage', quantity: 1, unitPrice: 500, totalPrice: 500 }
        ],
        subtotal: 500,
        discountAmount: 0,
        taxAmount: 0,
        total: 500,
        createdBy: 'Dr. Idrissi'
      });

      const success = service.cancelInvoice(inv.id, 'Erreur de saisie');
      expect(success).toBe(true);

      const cancelled = service.invoices().find(i => i.id === inv.id);
      expect(cancelled?.status).toBe('annulee');
      expect(cancelled?.remainingAmount).toBe(0);
    });
  });

  describe('9. TESTS CRUD — NOTES D\'HONORAIRES', () => {
    it('devrait créer une note d\'honoraires distincte d\'une facture fiscale', () => {
      const note = service.createNoteHonoraire({
        patientId: patient.id,
        patientName: `${patient.firstName} ${patient.lastName}`,
        date: '2026-08-26',
        items: [
          { description: 'Prothèse adjointe résine', quantity: 1, unitPrice: 2500, totalPrice: 2500 }
        ],
        subtotal: 2500,
        discountAmount: 200,
        total: 2300,
        practitionerName: 'Dr. Idrissi',
        status: 'validee'
      });

      expect(note.noteNumber).toContain('NH-2026-');
      expect(note.total).toBe(2300);
      expect(note.status).toBe('validee');

      const found = service.notesHonoraire().find(n => n.id === note.id);
      expect(found).toBeDefined();
    });

    it('devrait annuler une note d\'honoraires et libérer les actes associés', () => {
      const consult: Consultation = {
        id: `CNS-NH-CANCEL`,
        consultationNumber: 'CNS-NH-1',
        patientId: patient.id,
        patientName: `${patient.firstName} ${patient.lastName}`,
        date: '2026-08-26',
        practitionerName: 'Dr. Idrissi',
        chiefComplaint: 'Soin prothétique',
        acts: [
          { id: 'act-nh1', actCode: 'ACT-401', actName: 'Couronne Céramo-métallique', category: 'Prothèse', price: 2500, status: 'non_facture' }
        ]
      };
      service.addConsultation(consult);

      const note = service.createNoteHonoraire({
        patientId: patient.id,
        patientName: `${patient.firstName} ${patient.lastName}`,
        date: '2026-08-26',
        items: [{ description: 'Couronne Céramo-métallique', quantity: 1, unitPrice: 2500, totalPrice: 2500 }],
        subtotal: 2500,
        discountAmount: 0,
        total: 2500,
        practitionerName: 'Dr. Idrissi'
      }, [{ consultationId: consult.id, actCode: 'ACT-401' }]);

      // Verify act is marked as note_honoraire
      let consultInStore = service.consultations().find(c => c.id === consult.id);
      expect(consultInStore?.acts[0].status).toBe('note_honoraire');

      // Cancel Note d'honoraire
      const cancelled = service.cancelNoteHonoraire(note.id);
      expect(cancelled).toBe(true);

      // Verify act is released back to 'non_facture'
      consultInStore = service.consultations().find(c => c.id === consult.id);
      expect(consultInStore?.acts[0].status).toBe('non_facture');
    });
  });

  describe('10 & 11. TESTS CRITIQUES — PRÉVENTION DOUBLE FACTURATION & DOUBLE CHARGES', () => {
    let consult: Consultation;

    beforeEach(() => {
      consult = service.addConsultation({
        id: `CNS-DOUBLE-BILL`,
        consultationNumber: 'CNS-DB-1',
        patientId: patient.id,
        patientName: `${patient.firstName} ${patient.lastName}`,
        date: '2026-08-26',
        practitionerName: 'Dr. Idrissi',
        chiefComplaint: 'Soins multiples',
        acts: [
          { id: 'act-db-1', actCode: 'ACT-102', actName: 'Détartrage', category: 'Prévention', price: 500, status: 'non_facture' },
          { id: 'act-db-2', actCode: 'ACT-301', actName: 'Extraction', category: 'Chirurgie', price: 600, status: 'non_facture' }
        ]
      });
    });

    it('CRITIQUE 10: Un acte déjà lié à la Facture F001 NE DOIT PAS pouvoir être ajouté à F002', () => {
      // 1. Facturer l'acte ACT-102 dans la Facture F001
      const inv1 = service.createInvoice({
        patientId: patient.id,
        patientName: `${patient.firstName} ${patient.lastName}`,
        date: '2026-08-26',
        items: [{ actCode: 'ACT-102', description: 'Détartrage', quantity: 1, unitPrice: 500, totalPrice: 500 }],
        subtotal: 500,
        discountAmount: 0,
        taxAmount: 0,
        total: 500,
        createdBy: 'Dr. Idrissi'
      }, undefined, [{ consultationId: consult.id, actCode: 'ACT-102' }]);

      expect(inv1.id).toBeDefined();

      // Verify act status is 'facture' and has invoiceId
      const cUpdated = service.consultations().find(c => c.id === consult.id);
      const act1 = cUpdated?.acts.find(a => a.actCode === 'ACT-102');
      expect(act1?.status).toBe('facture');
      expect(act1?.invoiceId).toBe(inv1.id);

      // 2. Tenter de facturer à nouveau l'acte ACT-102 dans une 2ème facture F002
      const unbilledActs = cUpdated?.acts.filter(a => a.status === 'non_facture') || [];
      const isAlreadyBilled = !unbilledActs.some(a => a.actCode === 'ACT-102');

      // EXPECTATION: The system must recognize that ACT-102 is already billed and reject double inclusion!
      expect(isAlreadyBilled).toBe(true);
    });

    it('CRITIQUE 11: Un acte lié à une Note NH001 NE DOIT PAS être facturé à nouveau dans une Facture F002', () => {
      // 1. Mettre l'acte ACT-301 sur la Note NH001
      const note = service.createNoteHonoraire({
        patientId: patient.id,
        patientName: `${patient.firstName} ${patient.lastName}`,
        date: '2026-08-26',
        items: [{ description: 'Extraction', quantity: 1, unitPrice: 600, totalPrice: 600 }],
        subtotal: 600,
        discountAmount: 0,
        total: 600,
        practitionerName: 'Dr. Idrissi'
      }, [{ consultationId: consult.id, actCode: 'ACT-301' }]);

      expect(note.id).toBeDefined();

      const cUpdated = service.consultations().find(c => c.id === consult.id);
      const act2 = cUpdated?.acts.find(a => a.actCode === 'ACT-301');
      expect(act2?.status).toBe('note_honoraire');

      // 2. Vérifier que l'acte est exclu des actes 'non_facture' pour éviter la double facturation
      const availableForInvoice = cUpdated?.acts.filter(a => a.status === 'non_facture') || [];
      const canBeInvoicedAgain = availableForInvoice.some(a => a.actCode === 'ACT-301');

      expect(canBeInvoicedAgain).toBe(false);
    });
  });
});
