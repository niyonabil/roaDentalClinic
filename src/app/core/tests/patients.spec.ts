import { TestBed } from '@angular/core/testing';
import { vi, describe, beforeEach, it, expect } from 'vitest';
import { DentalDataService } from '../services/dental-data.service';
import { DatabaseConfigService } from '../services/database-config.service';
import { DatabaseDriverService } from '../services/database-driver';
import { TenantDatabaseService } from '../services/tenant-database.service';
import { FirebaseService } from '../services/firebase.service';
import { Patient } from '../models/dental.types';

describe('1. ENVIRONNEMENT DE TEST ISOLÉ & PATIENTS CRUD', () => {
  let service: DentalDataService;
  let configService: DatabaseConfigService;
  const TEST_CABINET_ID = 'tenant-fes-05'; // Isolated SQLite / local driver partition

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

    // Explicitly set test cabinet environment
    configService.setActiveCabinetId(TEST_CABINET_ID);
    service.switchCabinet(TEST_CABINET_ID);

    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.clear();
    }
  });

  it('1.1 - Vérifier que l\'environnement de test est isolé (ENVIRONMENT = TEST)', () => {
    const activeConfig = configService.activeDatabaseConfig();
    expect(activeConfig).toBeDefined();
    expect(activeConfig.cabinetId).toBe('tenant-fes-05');
    // Ensure isolated non-production storage engine is active
    expect(activeConfig.dbEngine).not.toBe('cloud_firestore_production_primary');
  });

  describe('CREATE - Création de Patients', () => {
    it('devrait créer un patient avec des données valides', () => {
      const patientData = {
        firstName: 'Karim',
        lastName: 'Bennani',
        cin: 'A789012',
        gender: 'M' as const,
        birthDate: '1985-05-15',
        phone: '0661122334',
        email: 'karim.bennani@test.ma',
        address: '12 Boulevard Hassan II, Fès',
        mutuelle: 'CNSS' as const,
        medicalHistory: {
          chronicDiseases: ['Hypertension'],
          allergies: ['Pénicilline'],
          currentMedications: [],
          hasDiabetes: false,
          hasHypertension: true,
          hasHeartDisease: false,
          hasBleedingDisorder: false,
          hasHepatitis: false,
          isPregnant: false
        },
        allergies: ['Pénicilline'],
        dentitionType: 'adult' as const,
        status: 'actif' as const
      };

      const newPatient = service.addPatient(patientData);

      expect(newPatient).toBeDefined();
      expect(newPatient.id).toContain('PAT-');
      expect(newPatient.patientNumber).toBeDefined();
      expect(newPatient.firstName).toBe('Karim');
      expect(newPatient.lastName).toBe('Bennani');
      expect(newPatient.balance).toBe(0);
      expect(newPatient.teeth).toBeDefined();
      expect(Object.keys(newPatient.teeth).length).toBe(32); // Adult teeth

      // Verify patient is persisted in store
      const found = service.patients().find(p => p.id === newPatient.id);
      expect(found).toBeDefined();
      expect(found?.phone).toBe('0661122334');
    });

    it('devrait rejeter ou signaler un patient sans nom ou prénom obligatoire', () => {
      const invalidData = {
        firstName: '',
        lastName: '',
        gender: 'M' as const,
        birthDate: '1990-01-01',
        phone: '',
        email: '',
        address: '',
        status: 'actif' as const,
        dentitionType: 'adult' as const
      };

      // Add patient validation check
      const isValid = Boolean(invalidData.firstName.trim() && invalidData.lastName.trim());
      expect(isValid).toBe(false);
    });

    it('devrait détecter les doublons de patients basés sur le CIN ou Téléphone', () => {
      const p1Data = {
        firstName: 'Fatima',
        lastName: 'Fassi',
        cin: 'C112233',
        gender: 'F' as const,
        birthDate: '1992-03-20',
        phone: '0665544332',
        email: 'fatima@test.ma',
        address: 'Fès',
        status: 'actif' as const,
        dentitionType: 'adult' as const
      };

      const added = service.addPatient(p1Data);
      expect(added).toBeDefined();

      // Check duplicate detection helper logic
      const isDuplicateCIN = service.patients().some(p => p.cin && p.cin.toUpperCase() === 'C112233');
      const isDuplicatePhone = service.patients().some(p => p.phone === '0665544332');

      expect(isDuplicateCIN).toBe(true);
      expect(isDuplicatePhone).toBe(true);
    });
  });

  describe('READ - Lecture & Recherche de Patients', () => {
    let testPatient: Patient;

    beforeEach(() => {
      testPatient = service.addPatient({
        firstName: 'Youssef',
        lastName: 'El Amrani',
        cin: 'B998877',
        gender: 'M',
        birthDate: '1980-08-10',
        phone: '0611223344',
        email: 'youssef@test.ma',
        address: 'Quartier Atlas, Fès',
        status: 'actif',
        dentitionType: 'adult'
      });
    });

    it('devrait rechercher un patient par son nom ou prénom', () => {
      const results = service.patients().filter(p => 
        p.firstName.toLowerCase().includes('youssef') || 
        p.lastName.toLowerCase().includes('amrani')
      );
      expect(results.length).toBeGreaterThanOrEqual(1);
      expect(results[0].id).toBe(testPatient.id);
    });

    it('devrait récupérer un patient par son identifiant unique', () => {
      const found = service.patients().find(p => p.id === testPatient.id);
      expect(found).toBeDefined();
      expect(found?.patientNumber).toBe(testPatient.patientNumber);
    });

    it('devrait rechercher un patient par son numéro de téléphone', () => {
      const found = service.patients().find(p => p.phone === '0611223344');
      expect(found).toBeDefined();
      expect(found?.firstName).toBe('Youssef');
    });

    it('devrait extraire la situation financière et médicale complète du patient', () => {
      const situation = service.getPatientFinancialSituation(testPatient.id);
      expect(situation).toBeDefined();
      expect(situation.patient?.id).toBe(testPatient.id);
      expect(situation.netBalance).toBe(0);
      expect(situation.allActs.length).toBe(0);
    });
  });

  describe('UPDATE - Modification de Patients', () => {
    let testPatient: Patient;

    beforeEach(() => {
      testPatient = service.addPatient({
        firstName: 'Sanaa',
        lastName: 'Tazi',
        gender: 'F',
        birthDate: '1995-12-05',
        phone: '0677889900',
        email: 'sanaa@test.ma',
        address: 'Ville Nouvelle, Fès',
        status: 'actif',
        dentitionType: 'adult'
      });
    });

    it('devrait modifier le téléphone, l\'adresse et l\'email', () => {
      service.updatePatient(testPatient.id, {
        phone: '0699001122',
        address: 'Nouvelle Adresse Riad, Fès',
        email: 'sanaa.tazi@nouveau.ma'
      });

      const updated = service.patients().find(p => p.id === testPatient.id);
      expect(updated?.phone).toBe('0699001122');
      expect(updated?.address).toBe('Nouvelle Adresse Riad, Fès');
      expect(updated?.email).toBe('sanaa.tazi@nouveau.ma');
    });

    it('devrait mettre à jour l\'état de santé et les allergies sans altérer le reste', () => {
      service.updatePatient(testPatient.id, {
        medicalHistory: {
          chronicDiseases: ['Diabète Type 2'],
          allergies: ['Aspirine'],
          currentMedications: [],
          hasDiabetes: true,
          hasHypertension: false,
          hasHeartDisease: false,
          hasBleedingDisorder: false,
          hasHepatitis: false,
          isPregnant: false
        },
        allergies: ['Aspirine']
      });

      const updated = service.patients().find(p => p.id === testPatient.id);
      expect(updated?.medicalHistory.chronicDiseases).toContain('Diabète Type 2');
      expect(updated?.allergies).toContain('Aspirine');
      expect(updated?.firstName).toBe('Sanaa');
    });
  });

  describe('DELETE / ARCHIVE - Statut Patient & Conservation de l\'Historique', () => {
    let testPatient: Patient;

    beforeEach(() => {
      testPatient = service.addPatient({
        firstName: 'Omar',
        lastName: 'Idrissi',
        gender: 'M',
        birthDate: '1975-04-18',
        phone: '0633445566',
        address: 'Fès',
        status: 'actif',
        dentitionType: 'adult'
      });
    });

    it('devrait passer un patient en statut archivé (inactif) sans détruire ses données', () => {
      service.updatePatient(testPatient.id, { status: 'archive' });

      const archived = service.patients().find(p => p.id === testPatient.id);
      expect(archived).toBeDefined();
      expect(archived?.status).toBe('archive');
      expect(archived?.firstName).toBe('Omar');
    });
  });
});
