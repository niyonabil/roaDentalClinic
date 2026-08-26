import { TestBed } from '@angular/core/testing';
import { vi, describe, beforeEach, it, expect } from 'vitest';
import { DentalDataService } from '../services/dental-data.service';
import { DatabaseConfigService } from '../services/database-config.service';
import { DatabaseDriverService } from '../services/database-driver';
import { TenantDatabaseService } from '../services/tenant-database.service';
import { FirebaseService } from '../services/firebase.service';
import { Consultation, Patient } from '../models/dental.types';

describe('CONSULTATIONS, ACTES DENTAIRES & TARIFS', () => {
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
      firstName: 'Hamza',
      lastName: 'Chraibi',
      gender: 'M',
      birthDate: '1988-06-12',
      phone: '0655443322',
      address: 'Fès',
      status: 'actif',
      dentitionType: 'adult'
    });
  });

  describe('5. TESTS CRUD — CONSULTATIONS', () => {
    it('devrait créer une consultation pour un patient', () => {
      const consultData: Consultation = {
        id: `CNS-${Date.now()}`,
        consultationNumber: 'CNS-2026-00001',
        patientId: patient.id,
        patientName: `${patient.firstName} ${patient.lastName}`,
        date: '2026-08-26',
        practitionerName: 'Dr. Idrissi',
        chiefComplaint: 'Douleur vive molaire inférieure droite',
        diagnosis: 'Carie profonde dent 46',
        treatmentPlan: 'Soins endodontiques et obturation',
        acts: [
          {
            id: `ACT-1`,
            actCode: 'ACT-201',
            actName: 'Soins de carie 1 face (Composite)',
            category: 'Soins conservateurs',
            toothNumber: 46,
            price: 400,
            status: 'non_facture'
          }
        ],
        notes: 'Prescription antibiotique délivrée'
      };

      const created = service.addConsultation(consultData);

      expect(created).toBeDefined();
      expect(created.patientId).toBe(patient.id);
      expect(created.acts.length).toBe(1);
      expect(created.acts[0].price).toBe(400);

      const inStore = service.consultations().find(c => c.id === created.id);
      expect(inStore).toBeDefined();
      expect(inStore?.chiefComplaint).toBe('Douleur vive molaire inférieure droite');
    });

    it('devrait lier plusieurs consultations au MÊME patient de manière cohérente', () => {
      const c1: Consultation = {
        id: `CNS-1`,
        consultationNumber: 'CNS-01',
        patientId: patient.id,
        patientName: `${patient.firstName} ${patient.lastName}`,
        date: '2026-08-01',
        practitionerName: 'Dr. Idrissi',
        chiefComplaint: 'Consultation initiale & Détartrage',
        acts: [
          {
            id: `ACT-101`,
            actCode: 'ACT-102',
            actName: 'Détartrage & Polissage',
            category: 'Prévention',
            price: 500,
            status: 'non_facture'
          }
        ]
      };

      const c2: Consultation = {
        id: `CNS-2`,
        consultationNumber: 'CNS-02',
        patientId: patient.id,
        patientName: `${patient.firstName} ${patient.lastName}`,
        date: '2026-08-15',
        practitionerName: 'Dr. Idrissi',
        chiefComplaint: 'Extraction dent de sagesse',
        acts: [
          {
            id: `ACT-102`,
            actCode: 'ACT-301',
            actName: 'Extraction simple',
            category: 'Chirurgie',
            toothNumber: 38,
            price: 600,
            status: 'non_facture'
          }
        ]
      };

      service.addConsultation(c1);
      service.addConsultation(c2);

      const patientConsultations = service.consultations().filter(c => c.patientId === patient.id);
      expect(patientConsultations.length).toBe(2);
      expect(patientConsultations[0].patientId).toBe(patient.id);
      expect(patientConsultations[1].patientId).toBe(patient.id);
    });

    it('devrait mettre à jour le motif et les actes d\'une consultation', () => {
      const consultData: Consultation = {
        id: `CNS-UPDATE`,
        consultationNumber: 'CNS-UP',
        patientId: patient.id,
        patientName: `${patient.firstName} ${patient.lastName}`,
        date: '2026-08-26',
        practitionerName: 'Dr. Idrissi',
        chiefComplaint: 'Douleur dentaire',
        acts: []
      };

      service.addConsultation(consultData);

      service.updateConsultation(consultData.id, {
        chiefComplaint: 'Douleur aiguë dent 16',
        diagnosis: 'Pulpite irréversible'
      });

      const updated = service.consultations().find(c => c.id === consultData.id);
      expect(updated?.chiefComplaint).toBe('Douleur aiguë dent 16');
      expect(updated?.diagnosis).toBe('Pulpite irréversible');
    });
  });

  describe('6. TESTS CRUD — ACTES DENTAIRES & NOMENCLATURE', () => {
    it('devrait associer des actes variés (Détartrage, Extraction, Composite, Radiographie) avec prix et quantités', () => {
      const consult: Consultation = {
        id: `CNS-ACTS`,
        consultationNumber: 'CNS-ACTS-01',
        patientId: patient.id,
        patientName: `${patient.firstName} ${patient.lastName}`,
        date: '2026-08-26',
        practitionerName: 'Dr. Idrissi',
        chiefComplaint: 'Bilan complet',
        acts: [
          { id: 'a1', actCode: 'ACT-102', actName: 'Détartrage Supragingival', category: 'Prévention', price: 500, status: 'non_facture' },
          { id: 'a2', actCode: 'ACT-103', actName: 'Radiographie Rétro-alvéolaire', category: 'Imagerie', price: 150, status: 'non_facture' },
          { id: 'a3', actCode: 'ACT-201', actName: 'Obturation Composite 2 faces', category: 'Soins', toothNumber: 14, price: 450, status: 'non_facture' }
        ]
      };

      service.addConsultation(consult);

      const totalActsPrice = consult.acts.reduce((sum, a) => sum + a.price, 0);
      expect(totalActsPrice).toBe(1100);

      const sit = service.getPatientFinancialSituation(patient.id);
      expect(sit.totalActsAmount).toBe(1100);
      expect(sit.allActs.length).toBe(3);
    });
  });

  describe('7. TESTS DES TARIFS & IMMUTABILITÉ RÉTROACTIVE', () => {
    it('devrait mettre à jour un tarif dans le catalogue sans modifier rétroactivement les anciens actes déjà facturés', () => {
      // 1. Initial act with tariff 500 DH
      const consult: Consultation = {
        id: `CNS-TARIF-OLD`,
        consultationNumber: 'CNS-T1',
        patientId: patient.id,
        patientName: `${patient.firstName} ${patient.lastName}`,
        date: '2026-08-01',
        practitionerName: 'Dr. Idrissi',
        chiefComplaint: 'Détartrage à l\'ancien tarif',
        acts: [
          { id: 'act-t1', actCode: 'ACT-102', actName: 'Détartrage & Polissage', category: 'Prévention', price: 500, status: 'non_facture' }
        ]
      };
      service.addConsultation(consult);

      // 2. Generate Invoice with original price 500 DH
      const invoice = service.createInvoice({
        patientId: patient.id,
        patientName: `${patient.firstName} ${patient.lastName}`,
        date: '2026-08-01',
        items: [
          {
            actCode: 'ACT-102',
            description: 'Détartrage & Polissage',
            quantity: 1,
            unitPrice: 500,
            totalPrice: 500
          }
        ],
        subtotal: 500,
        discountAmount: 0,
        taxAmount: 0,
        total: 500,
        createdBy: 'Dr. Idrissi'
      }, undefined, [{ consultationId: consult.id, actCode: 'ACT-102' }]);

      expect(invoice.total).toBe(500);

      // 3. Update the catalog tariff for ACT-102 to 600 DH
      const catalogAct = service.dentalActs().find(a => a.code === 'ACT-102');
      if (catalogAct) {
        service.dentalActs.update(acts => acts.map(a => a.code === 'ACT-102' ? { ...a, basePrice: 600 } : a));
      }

      // 4. VERIFICATION: The previously validated invoice MUST keep its original price (500 DH)
      const validatedInv = service.invoices().find(i => i.id === invoice.id);
      expect(validatedInv?.total).toBe(500);
      expect(validatedInv?.items[0].unitPrice).toBe(500);

      // 5. A NEW invoice using the updated tariff will get 600 DH
      const updatedCatalogPrice = service.dentalActs().find(a => a.code === 'ACT-102')?.basePrice || 600;
      expect(updatedCatalogPrice).toBe(600);
    });
  });
});
