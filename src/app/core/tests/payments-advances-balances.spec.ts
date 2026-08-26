import { TestBed } from '@angular/core/testing';
import { vi, describe, beforeEach, it, expect } from 'vitest';
import { DentalDataService } from '../services/dental-data.service';
import { DatabaseConfigService } from '../services/database-config.service';
import { DatabaseDriverService } from '../services/database-driver';
import { TenantDatabaseService } from '../services/tenant-database.service';
import { FirebaseService } from '../services/firebase.service';
import { Patient, Invoice } from '../models/dental.types';

describe('PAIEMENTS, AVANCES, SURPAIEMENTS & SOLDES PATIENTS', () => {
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
      firstName: 'Nabil',
      lastName: 'Ouazzani',
      gender: 'M',
      birthDate: '1982-11-30',
      phone: '0662334455',
      address: 'Fès',
      status: 'actif',
      dentitionType: 'adult'
    });
  });

  describe('12. TESTS PAIEMENTS (TOTAL, PARTIEL, MULTIPLES)', () => {
    let invoice: Invoice;

    beforeEach(() => {
      invoice = service.createInvoice({
        patientId: patient.id,
        patientName: `${patient.firstName} ${patient.lastName}`,
        date: '2026-08-26',
        items: [{ actCode: 'ACT-201', description: 'Composite 2 faces', quantity: 2, unitPrice: 500, totalPrice: 1000 }],
        subtotal: 1000,
        discountAmount: 0,
        taxAmount: 0,
        total: 1000,
        createdBy: 'Dr. Idrissi'
      });
    });

    it('devrait effectuer un paiement TOTAL (1000 DH) -> Reste = 0, Statut = PAYÉE', () => {
      service.addPayment({
        invoiceId: invoice.id,
        patientId: patient.id,
        patientName: `${patient.firstName} ${patient.lastName}`,
        amount: 1000,
        date: '2026-08-26',
        method: 'especes',
        receivedBy: 'Secrétaire'
      });

      const updated = service.invoices().find(i => i.id === invoice.id);
      expect(updated?.paidAmount).toBe(1000);
      expect(updated?.remainingAmount).toBe(0);
      expect(updated?.status).toBe('payee');
    });

    it('devrait effectuer un paiement PARTIEL (400 DH) -> Reste = 600, Statut = PARTIELLEMENT PAYÉE', () => {
      service.addPayment({
        invoiceId: invoice.id,
        patientId: patient.id,
        patientName: `${patient.firstName} ${patient.lastName}`,
        amount: 400,
        date: '2026-08-26',
        method: 'carte_bancaire',
        receivedBy: 'Secrétaire'
      });

      const updated = service.invoices().find(i => i.id === invoice.id);
      expect(updated?.paidAmount).toBe(400);
      expect(updated?.remainingAmount).toBe(600);
      expect(updated?.status).toBe('partiellement_payee');
    });

    it('devrait accumuler PLUSIEURS PAIEMENTS (300 DH + 200 DH + 500 DH = 1000 DH) sans double comptabilisation', () => {
      service.addPayment({ invoiceId: invoice.id, patientId: patient.id, patientName: `${patient.firstName} ${patient.lastName}`, amount: 300, date: '2026-08-26', method: 'especes', receivedBy: 'Secrétaire' });
      service.addPayment({ invoiceId: invoice.id, patientId: patient.id, patientName: `${patient.firstName} ${patient.lastName}`, amount: 200, date: '2026-08-26', method: 'cheque', receivedBy: 'Secrétaire' });
      service.addPayment({ invoiceId: invoice.id, patientId: patient.id, patientName: `${patient.firstName} ${patient.lastName}`, amount: 500, date: '2026-08-26', method: 'virement', receivedBy: 'Secrétaire' });

      const updated = service.invoices().find(i => i.id === invoice.id);
      expect(updated?.paidAmount).toBe(1000);
      expect(updated?.remainingAmount).toBe(0);
      expect(updated?.status).toBe('payee');
      expect(updated?.payments.length).toBe(3);
    });
  });

  describe('13. TESTS AVANCES / ACOMPTES & INTERDICTION DE RÉUTILISATION', () => {
    it('devrait enregistrer une avance de 500 DH et mettre à jour le crédit disponible du patient', () => {
      const advance = service.recordPatientAdvance({
        patientId: patient.id,
        patientName: `${patient.firstName} ${patient.lastName}`,
        amount: 500,
        date: '2026-08-26',
        method: 'especes',
        receivedBy: 'Secrétaire'
      });

      expect(advance.id).toBeDefined();
      expect(advance.amount).toBe(500);
      expect(advance.remainingAmount).toBe(500);
      expect(advance.status).toBe('disponible');

      // Check patient financial situation
      const sit = service.getPatientFinancialSituation(patient.id);
      expect(sit.totalAvailableAdvances).toBe(500);
      expect(sit.netBalance).toBe(-500); // Patient is in credit by 500 DH
    });

    it('devrait imputer l\'avance de 500 DH sur une facture de 1500 DH -> Reste facture = 1000 DH, Crédit restant = 0', () => {
      // 1. Record advance 500 DH
      const advance = service.recordPatientAdvance({
        patientId: patient.id,
        patientName: `${patient.firstName} ${patient.lastName}`,
        amount: 500,
        date: '2026-08-26',
        method: 'especes',
        receivedBy: 'Secrétaire'
      });

      // 2. Create invoice 1500 DH applying 500 DH advance
      const invoice = service.createInvoice({
        patientId: patient.id,
        patientName: `${patient.firstName} ${patient.lastName}`,
        date: '2026-08-26',
        items: [{ actCode: 'ACT-401', description: 'Couronne', quantity: 1, unitPrice: 1500, totalPrice: 1500 }],
        subtotal: 1500,
        discountAmount: 0,
        taxAmount: 0,
        total: 1500,
        createdBy: 'Dr. Idrissi'
      }, [{ advanceId: advance.id, receiptNumber: advance.receiptNumber, amount: 500 }]);

      expect(invoice.paidAmount).toBe(500);
      expect(invoice.remainingAmount).toBe(1000);
      expect(invoice.status).toBe('partiellement_payee');

      // Verify advance is marked fully used
      const updatedAdv = service.patientAdvances().find(a => a.id === advance.id);
      expect(updatedAdv?.remainingAmount).toBe(0);
      expect(updatedAdv?.status).toBe('utilisee');

      // 3. REUSE PREVENTION TEST: Attempting to use the SAME advance again must fail or yield 0 remaining credit!
      const availableAdvances = service.patientAdvances().filter(a => a.patientId === patient.id && a.remainingAmount > 0);
      expect(availableAdvances.length).toBe(0);
    });
  });

  describe('14, 15, 16 & 17. TESTS SURPAIEMENT, ACTES IMPAYÉS & ISOLEMENT NOUVELLE CONSULTATION', () => {
    it('15 & 16: Un acte facturé mais non payé conserve le statut IMPAYÉ / Reste dû', () => {
      const invoice = service.createInvoice({
        patientId: patient.id,
        patientName: `${patient.firstName} ${patient.lastName}`,
        date: '2026-08-26',
        items: [{ actCode: 'ACT-201', description: 'Composite', quantity: 1, unitPrice: 1000, totalPrice: 1000 }],
        subtotal: 1000,
        discountAmount: 0,
        taxAmount: 0,
        total: 1000,
        createdBy: 'Dr. Idrissi'
      });

      expect(invoice.paidAmount).toBe(0);
      expect(invoice.remainingAmount).toBe(1000);
      expect(invoice.status).toBe('validee'); // Unpaid

      const sit = service.getPatientFinancialSituation(patient.id);
      expect(sit.totalInvoiceRemaining).toBe(1000);
      expect(sit.netBalance).toBe(1000);
    });

    it('17: Une nouvelle consultation n\'inclut que les NOUVEAUX actes non encore facturés', () => {
      // 1. Consultation 1 - Détartrage 500 DH
      const c1 = service.addConsultation({
        id: 'CNS-ISO-1',
        consultationNumber: 'CNS-I1',
        patientId: patient.id,
        patientName: `${patient.firstName} ${patient.lastName}`,
        date: '2026-08-01',
        practitionerName: 'Dr. Idrissi',
        chiefComplaint: 'Soin 1',
        acts: [{ id: 'a1', actCode: 'ACT-102', actName: 'Détartrage', category: 'Prévention', price: 500, status: 'non_facture' }]
      });

      // Facturer C1
      service.createInvoice({
        patientId: patient.id,
        patientName: `${patient.firstName} ${patient.lastName}`,
        date: '2026-08-01',
        items: [{ actCode: 'ACT-102', description: 'Détartrage', quantity: 1, unitPrice: 500, totalPrice: 500 }],
        subtotal: 500,
        discountAmount: 0,
        taxAmount: 0,
        total: 500,
        createdBy: 'Dr. Idrissi'
      }, undefined, [{ consultationId: c1.id, actCode: 'ACT-102' }]);

      // 2. Consultation 2 - Extraction 300 DH
      service.addConsultation({
        id: 'CNS-ISO-2',
        consultationNumber: 'CNS-I2',
        patientId: patient.id,
        patientName: `${patient.firstName} ${patient.lastName}`,
        date: '2026-08-26',
        practitionerName: 'Dr. Idrissi',
        chiefComplaint: 'Soin 2',
        acts: [{ id: 'a2', actCode: 'ACT-301', actName: 'Extraction', category: 'Chirurgie', price: 300, status: 'non_facture' }]
      });

      // 3. VERIFICATION: Actes non facturés pour le patient ne contiennent QUE Extraction (300 DH)
      const sit = service.getPatientFinancialSituation(patient.id);
      const unbilledActs = sit.allActs.filter(a => a.billingStatus === 'non_facture');

      expect(unbilledActs.length).toBe(1);
      expect(unbilledActs[0].actCode).toBe('ACT-301');
      expect(unbilledActs[0].price).toBe(300);
    });
  });
});
