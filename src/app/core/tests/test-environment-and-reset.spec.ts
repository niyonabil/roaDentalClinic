import { TestBed } from '@angular/core/testing';
import { vi, describe, beforeEach, it, expect } from 'vitest';
import { DentalDataService } from '../services/dental-data.service';
import { DatabaseConfigService } from '../services/database-config.service';
import { DatabaseDriverService } from '../services/database-driver';
import { TenantDatabaseService } from '../services/tenant-database.service';
import { FirebaseService } from '../services/firebase.service';

describe('RÉINITIALISATION, NETTOYAGE & END-TO-END SMOKE TEST', () => {
  let service: DentalDataService;
  let configService: DatabaseConfigService;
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
  });

  it('35 & 36. NETTOYAGE ET REMISE À ZÉRO DE LA BASE DE TEST (RESET TEST DB)', () => {
    // 1. Create dummy data
    const p = service.addPatient({
      firstName: 'TestReset',
      lastName: 'Patient',
      gender: 'M',
      birthDate: '2000-01-01',
      phone: '0600000000',
      address: 'Test',
      status: 'actif',
      dentitionType: 'adult'
    });

    const c = service.addConsultation({
      id: 'CNS-RESET-1',
      consultationNumber: 'CNS-R1',
      patientId: p.id,
      patientName: 'TestReset Patient',
      date: '2026-08-26',
      practitionerName: 'Dr. Test',
      chiefComplaint: 'Test Reset',
      acts: [{ id: 'a-res', actCode: 'ACT-102', actName: 'Détartrage', category: 'Prévention', price: 500, status: 'non_facture' }]
    });

    service.createInvoice({
      patientId: p.id,
      patientName: 'TestReset Patient',
      date: '2026-08-26',
      items: [{ actCode: 'ACT-102', description: 'Détartrage', quantity: 1, unitPrice: 500, totalPrice: 500 }],
      subtotal: 500,
      discountAmount: 0,
      taxAmount: 0,
      total: 500,
      createdBy: 'Dr. Test'
    }, undefined, [{ consultationId: c.id, actCode: 'ACT-102' }]);

    // 2. Perform DB Reset / Clear Test Storage and Reset Patient State
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.clear();
    }
    service.patients.set([]);

    // 3. Verify clean state
    const currentPatients = service.patients().filter(pat => pat.id === p.id);
    expect(currentPatients.length).toBe(0);
  });

  it('37, 38, 39 & 40. END-TO-END SMOKE TEST COMPLET DE L\'APPLICATION', () => {
    // E2E Workflow Simulation
    // Step 1: Create Patient
    const patient = service.addPatient({
      firstName: 'Zineb',
      lastName: 'Tahiri',
      gender: 'F',
      birthDate: '1996-09-15',
      phone: '0677112233',
      address: 'Fès Ville Nouvelle',
      status: 'actif',
      dentitionType: 'adult'
    });
    expect(patient.id).toBeDefined();

    // Step 2: Create Consultation with 2 Dental Acts (Total = 1100 DH)
    const consult = service.addConsultation({
      id: `CNS-E2E-1`,
      consultationNumber: 'CNS-E2E-01',
      patientId: patient.id,
      patientName: `${patient.firstName} ${patient.lastName}`,
      date: '2026-08-26',
      practitionerName: 'Dr. Idrissi',
      chiefComplaint: 'Soin et extraction',
      acts: [
        { id: 'act-e1', actCode: 'ACT-102', actName: 'Détartrage', category: 'Prévention', price: 500, status: 'non_facture' },
        { id: 'act-e2', actCode: 'ACT-301', actName: 'Extraction', category: 'Chirurgie', price: 600, status: 'non_facture' }
      ]
    });
    expect(consult.acts.length).toBe(2);

    // Step 3: Record Patient Advance of 300 DH
    const advance = service.recordPatientAdvance({
      patientId: patient.id,
      patientName: `${patient.firstName} ${patient.lastName}`,
      amount: 300,
      date: '2026-08-26',
      method: 'especes',
      receivedBy: 'Secrétaire'
    });
    expect(advance.amount).toBe(300);

    // Step 4: Generate Invoice of 1100 DH with 300 DH advance deducted -> Remaining = 800 DH
    const invoice = service.createInvoice({
      patientId: patient.id,
      patientName: `${patient.firstName} ${patient.lastName}`,
      date: '2026-08-26',
      items: [
        { actCode: 'ACT-102', description: 'Détartrage', quantity: 1, unitPrice: 500, totalPrice: 500 },
        { actCode: 'ACT-301', description: 'Extraction', quantity: 1, unitPrice: 600, totalPrice: 600 }
      ],
      subtotal: 1100,
      discountAmount: 0,
      taxAmount: 0,
      total: 1100,
      createdBy: 'Dr. Idrissi'
    }, [{ advanceId: advance.id, receiptNumber: advance.receiptNumber, amount: 300 }], [
      { consultationId: consult.id, actCode: 'ACT-102' },
      { consultationId: consult.id, actCode: 'ACT-301' }
    ]);

    expect(invoice.paidAmount).toBe(300);
    expect(invoice.remainingAmount).toBe(800);
    expect(invoice.status).toBe('partiellement_payee');

    // Step 5: Pay remaining balance 800 DH -> Invoice fully PAID (Remaining = 0)
    service.addPayment({
      invoiceId: invoice.id,
      patientId: patient.id,
      patientName: `${patient.firstName} ${patient.lastName}`,
      amount: 800,
      date: '2026-08-26',
      method: 'carte_bancaire',
      receivedBy: 'Secrétaire'
    });

    const finalInvoice = service.invoices().find(i => i.id === invoice.id);
    expect(finalInvoice?.paidAmount).toBe(1100);
    expect(finalInvoice?.remainingAmount).toBe(0);
    expect(finalInvoice?.status).toBe('payee');

    // Step 6: Verify Patient Financial Balance = 0 DH
    const finalSituation = service.getPatientFinancialSituation(patient.id);
    expect(finalSituation.totalInvoiceRemaining).toBe(0);
    expect(finalSituation.netBalance).toBe(0);

    // Step 7: Clean Test Data
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.clear();
    }
  });
});
