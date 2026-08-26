import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { DatabaseConfigService } from './database-config.service';
import { DatabaseDriverService, SqlDatabaseDriver, FirebaseDatabaseDriver, IDbRecord } from './database-driver';
import { FirebaseService } from './firebase.service';

describe('Database Multi-Engine and Multi-Tenant Lifecycle', () => {
  let configService: DatabaseConfigService;
  let driverService: DatabaseDriverService;

  beforeEach(() => {
    const mockFirebase = {
      saveDocument: vi.fn().mockResolvedValue(true),
      deleteDocument: vi.fn().mockResolvedValue(true),
      subscribeToCollection: vi.fn()
    };

    TestBed.configureTestingModule({
      providers: [
        DatabaseConfigService,
        DatabaseDriverService,
        { provide: FirebaseService, useValue: mockFirebase }
      ]
    });

    configService = TestBed.inject(DatabaseConfigService);
    driverService = TestBed.inject(DatabaseDriverService);

    // Reset localstorage for clean test state
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.clear();
    }
  });

  it('should resolve the correct default active cabinet and database configuration', () => {
    const activeId = configService.activeCabinetId();
    expect(activeId).toBe('tenant-casablanca-01');

    const config = configService.activeDatabaseConfig();
    expect(config).toBeDefined();
    expect(config.cabinetId).toBe('tenant-casablanca-01');
    expect(config.dbEngine).toBe('cloud_firestore');
  });

  it('should switch active cabinet and adapt the active database engine dynamically', () => {
    // 1. Switched to Casablanca (Engine: Cloud Firestore)
    configService.setActiveCabinetId('tenant-casablanca-01');
    expect(configService.activeDatabaseConfig().dbEngine).toBe('cloud_firestore');
    expect(driverService.getEngineName()).toContain('Cloud Firestore');
    expect(driverService.activeDriver() instanceof FirebaseDatabaseDriver).toBe(true);

    // 2. Switched to Fes (Engine: SQLite)
    configService.setActiveCabinetId('tenant-fes-05');
    expect(configService.activeDatabaseConfig().dbEngine).toBe('sqlite');
    expect(driverService.getEngineName()).toContain('SQLite');
    expect(driverService.activeDriver() instanceof SqlDatabaseDriver).toBe(true);

    // 3. Switched to Agadir (Engine: SQL Server)
    configService.setActiveCabinetId('tenant-agadir-06');
    expect(configService.activeDatabaseConfig().dbEngine).toBe('sqlserver');
    expect(driverService.getEngineName()).toContain('Microsoft SQL Server');
    expect(driverService.activeDriver() instanceof SqlDatabaseDriver).toBe(true);
  });

  it('should isolate data writes based on active database engine and configuration', async () => {
    const testPatient = { id: 'p-test-999', firstName: 'Mohamed', lastName: 'Alaoui', patientNumber: 'P-999' };

    // Set to Fes (SQLite)
    configService.setActiveCabinetId('tenant-fes-05');
    
    // Save document to SQLite driver
    const saveResult = await driverService.saveDoc('patients', 'tenant-fes-05', testPatient.id, testPatient);
    expect(saveResult).toBe(true);

    // Subscribe to verify item was saved in Fes (SQLite)
    let loadedItems: IDbRecord[] = [];
    driverService.subscribeToCollection<IDbRecord>('patients', 'tenant-fes-05', (items) => {
      loadedItems = items;
    });

    expect(loadedItems.length).toBe(1);
    expect(loadedItems[0]['firstName']).toBe('Mohamed');
    expect(loadedItems[0].cabinetId).toBe('tenant-fes-05');

    // Switching to Casablanca (Firestore) should NOT return Fes data
    configService.setActiveCabinetId('tenant-casablanca-01');
    
    let casablancaItems: IDbRecord[] = [];
    driverService.subscribeToCollection<IDbRecord>('patients', 'tenant-casablanca-01', (items) => {
      casablancaItems = items;
    });

    expect(casablancaItems.length).toBe(0); // Isolated
  });
});

