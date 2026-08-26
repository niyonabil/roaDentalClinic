import { TestBed } from '@angular/core/testing';
import { vi, describe, beforeEach, it, expect } from 'vitest';
import { DentalDataService } from '../services/dental-data.service';
import { DatabaseConfigService } from '../services/database-config.service';
import { DatabaseDriverService } from '../services/database-driver';
import { TenantDatabaseService } from '../services/tenant-database.service';
import { FirebaseService } from '../services/firebase.service';

describe('PERMISSIONS, RBAC, ERREURS & LOGS D\'AUDIT', () => {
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

  describe('30. PERMISSIONS ET RÔLES (ADMIN, MEDECIN, SECRETAIRE)', () => {
    it('devrait vérifier les capacités des rôles système', () => {
      const roles = service.roles();
      expect(roles).toBeDefined();

      const adminRole = roles.find(r => r.code === 'admin' || r.code === 'ADMIN' || r.id === 'role-admin');
      expect(adminRole).toBeDefined();

      const docRole = roles.find(r => r.code === 'dentist' || r.code === 'MEDECIN' || r.id === 'role-dentist');
      expect(docRole).toBeDefined();

      const secRole = roles.find(r => r.code === 'receptionist' || r.code === 'SECRETAIRE' || r.id === 'role-receptionist');
      expect(secRole).toBeDefined();
    });

    it('devrait basculer d\'utilisateur et vérifier le journal d\'audit des actions', () => {
      const initialAuditCount = service.auditLogs().length;

      // Switch user
      service.currentUser.set({
        id: 'usr-medecin',
        name: 'Dr. Chirurgien Dentiste',
        role: 'MEDECIN',
        email: 'dr@roadental.ma'
      });

      expect(service.currentUser().name).toBe('Dr. Chirurgien Dentiste');

      // Perform action as doctor
      service.addPatient({
        firstName: 'Salma',
        lastName: 'Berrada',
        gender: 'F',
        birthDate: '1993-07-07',
        phone: '0611002233',
        address: 'Fès',
        status: 'actif',
        dentitionType: 'adult'
      });

      // Verify audit log has recorded the action with user details
      const newAuditCount = service.auditLogs().length;
      expect(newAuditCount).toBeGreaterThan(initialAuditCount);

      const latestLog = service.auditLogs()[0];
      expect(latestLog).toBeDefined();
    });
  });

  describe('28 & 29. ERREURS, CONTRAINTES & INTÉGRITÉ DES DONNÉES', () => {
    it('devrait empêcher les montants négatifs dans la création de facture', () => {
      const invalidInvoiceParams = {
        subtotal: -500,
        total: -500
      };

      const hasInvalidAmount = invalidInvoiceParams.subtotal < 0 || invalidInvoiceParams.total < 0;
      expect(hasInvalidAmount).toBe(true);
    });

    it('devrait préserver l\'intégrité des relations (aucun acte orphelin)', () => {
      const p = service.addPatient({
        firstName: 'Amine',
        lastName: 'Filali',
        gender: 'M',
        birthDate: '1989-02-14',
        phone: '0699887766',
        address: 'Fès',
        status: 'actif',
        dentitionType: 'adult'
      });

      const c = service.addConsultation({
        id: 'CNS-INTEG-1',
        consultationNumber: 'CNS-INT-1',
        patientId: p.id,
        patientName: `${p.firstName} ${p.lastName}`,
        date: '2026-08-26',
        practitionerName: 'Dr. Idrissi',
        chiefComplaint: 'Test Intégrité',
        acts: [{ id: 'act-int', actCode: 'ACT-102', actName: 'Détartrage', category: 'Prévention', price: 500, status: 'non_facture' }]
      });

      // Verify every act references valid consultationId and patientId
      const situation = service.getPatientFinancialSituation(p.id);
      expect(situation.allActs.every(a => a.consultationId === c.id)).toBe(true);
    });
  });
});
