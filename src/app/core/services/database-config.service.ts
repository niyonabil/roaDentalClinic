import { Injectable, signal, computed } from '@angular/core';
import { CabinetDatabaseConfig, DatabaseInstanceResolution } from '../models/dental.types';
import firebaseConfig from '../../../../firebase-applet-config.json';

const DEFAULT_FIREBASE_PROJECT_ID = firebaseConfig.projectId || 'reflecting-pattern-d79b0';
const DEFAULT_FIREBASE_DB_ID = firebaseConfig.firestoreDatabaseId || 'ai-studio-roadentalv2-aa9503fd-99d5-43a5-aedf-1776942704ac';

/**
 * Registre initial des configurations multi-tenant de base de données par cabinet
 */
const INITIAL_CABINET_DB_CONFIGS: Record<string, CabinetDatabaseConfig> = {
  'tenant-casablanca-01': {
    cabinetId: 'tenant-casablanca-01',
    cabinetName: 'ROA Dental Clinic - Cabinet Zerktouni',
    tenantCode: 'CAB-CASABLANCA-01',
    firestoreProjectId: DEFAULT_FIREBASE_PROJECT_ID,
    firestoreDatabaseId: DEFAULT_FIREBASE_DB_ID,
    collectionPrefix: 'cab_casablanca_01_',
    region: 'europe-west2',
    dbEngine: 'cloud_firestore',
    dbHost: 'firestore.googleapis.com',
    dbPort: 443,
    dbName: 'roadental_db_casablanca_prod',
    dbUser: 'saas_service_account_casablanca',
    apiKey: firebaseConfig.apiKey,
    sslEnabled: true,
    isolationLevel: 'hybrid',
    maxStorageMb: 50000,
    status: 'active',
    lastHealthCheck: new Date().toISOString()
  },
  'tenant-rabat-02': {
    cabinetId: 'tenant-rabat-02',
    cabinetName: 'ROA Dental - Cabinet Agdal Rabat',
    tenantCode: 'CAB-RABAT-02',
    firestoreProjectId: DEFAULT_FIREBASE_PROJECT_ID,
    firestoreDatabaseId: DEFAULT_FIREBASE_DB_ID,
    collectionPrefix: 'cab_rabat_02_',
    region: 'europe-west2',
    dbEngine: 'cloud_firestore',
    dbHost: 'firestore.googleapis.com',
    dbPort: 443,
    dbName: 'roadental_db_rabat_prod',
    dbUser: 'saas_service_account_rabat',
    apiKey: firebaseConfig.apiKey,
    sslEnabled: true,
    isolationLevel: 'collection_partition',
    maxStorageMb: 25000,
    status: 'active',
    lastHealthCheck: new Date().toISOString()
  },
  'tenant-marrakech-03': {
    cabinetId: 'tenant-marrakech-03',
    cabinetName: 'ROA Dental - Centre Guéliz Marrakech',
    tenantCode: 'CAB-MARRAKECH-03',
    firestoreProjectId: DEFAULT_FIREBASE_PROJECT_ID,
    firestoreDatabaseId: DEFAULT_FIREBASE_DB_ID,
    collectionPrefix: 'cab_marrakech_03_',
    region: 'europe-west2',
    dbEngine: 'cloud_firestore',
    dbHost: 'firestore.googleapis.com',
    dbPort: 443,
    dbName: 'roadental_marrakech_db',
    dbUser: 'saas_service_account_marrakech',
    apiKey: firebaseConfig.apiKey,
    sslEnabled: true,
    isolationLevel: 'collection_partition',
    maxStorageMb: 25000,
    status: 'active',
    lastHealthCheck: new Date().toISOString()
  },
  'tenant-tanger-04': {
    cabinetId: 'tenant-tanger-04',
    cabinetName: 'ROA Dental - Clinique Malabata Tanger',
    tenantCode: 'CAB-TANGER-04',
    firestoreProjectId: DEFAULT_FIREBASE_PROJECT_ID,
    firestoreDatabaseId: DEFAULT_FIREBASE_DB_ID,
    collectionPrefix: 'cab_tanger_04_',
    region: 'europe-west2',
    dbEngine: 'cloud_firestore',
    dbHost: 'firestore.googleapis.com',
    dbPort: 443,
    dbName: 'roadental_tanger_db',
    dbUser: 'saas_service_account_tanger',
    apiKey: firebaseConfig.apiKey,
    sslEnabled: true,
    isolationLevel: 'collection_partition',
    maxStorageMb: 25000,
    status: 'active',
    lastHealthCheck: new Date().toISOString()
  },
  'tenant-fes-05': {
    cabinetId: 'tenant-fes-05',
    cabinetName: 'ROA Dental - Centre Dentaire Fès Atlas',
    tenantCode: 'CAB-FES-05',
    firestoreProjectId: DEFAULT_FIREBASE_PROJECT_ID,
    firestoreDatabaseId: DEFAULT_FIREBASE_DB_ID,
    collectionPrefix: 'cab_fes_05_',
    region: 'local-embedded',
    dbEngine: 'sqlite',
    dbHost: 'localhost:sqlite3',
    dbPort: 0,
    dbName: 'roadental_fes_atlas.sqlite3',
    dbUser: 'sqlite_local_dba',
    sslEnabled: true,
    isolationLevel: 'database_instance',
    maxStorageMb: 15000,
    status: 'active',
    lastHealthCheck: new Date().toISOString()
  },
  'tenant-agadir-06': {
    cabinetId: 'tenant-agadir-06',
    cabinetName: 'ROA Dental - Clinique Baie Agadir',
    tenantCode: 'CAB-AGADIR-06',
    firestoreProjectId: DEFAULT_FIREBASE_PROJECT_ID,
    firestoreDatabaseId: DEFAULT_FIREBASE_DB_ID,
    collectionPrefix: 'cab_agadir_06_',
    region: 'azure-north-europe',
    dbEngine: 'sqlserver',
    dbHost: 'sqlserver.roadental.ma',
    dbPort: 1433,
    dbName: 'Roadental_Agadir_ProdDB',
    dbUser: 'saas_sql_agadir',
    sslEnabled: true,
    isolationLevel: 'database_instance',
    maxStorageMb: 75000,
    status: 'active',
    lastHealthCheck: new Date().toISOString()
  }
};

const STORAGE_KEY = 'roadental_database_configs_registry_v1';
const ACTIVE_CABINET_ID_KEY = 'roadental_active_cabinet_id_v1';

@Injectable({
  providedIn: 'root'
})
export class DatabaseConfigService {
  private readonly _configs = signal<Record<string, CabinetDatabaseConfig>>(this.loadPersistedConfigs());
  readonly configs = this._configs.asReadonly();

  private readonly _activeCabinetId = signal<string>(this.loadPersistedActiveCabinetId());
  readonly activeCabinetId = this._activeCabinetId.asReadonly();

  /**
   * Résolution dynamique et réactive de l'instance Firestore active
   */
  readonly activeResolution = computed<DatabaseInstanceResolution>(() => {
    return this.resolveDatabaseResolution(this._activeCabinetId());
  });

  /**
   * Configuration complète de la base de données pour le cabinet actuellement sélectionné
   */
  readonly activeDatabaseConfig = computed<CabinetDatabaseConfig>(() => {
    return this.resolveDatabaseConfig(this._activeCabinetId());
  });

  /**
   * Liste complète de tous les cabinets configurés
   */
  readonly allCabinetConfigs = computed<CabinetDatabaseConfig[]>(() => {
    return Object.values(this._configs());
  });

  constructor() {
    // Vérification initiale et persistance si vide
    if (Object.keys(this._configs()).length === 0) {
      this._configs.set(INITIAL_CABINET_DB_CONFIGS);
      this.persistConfigs();
    }
  }

  private loadPersistedConfigs(): Record<string, CabinetDatabaseConfig> {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const item = localStorage.getItem(STORAGE_KEY);
        if (item) {
          const parsed = JSON.parse(item);
          if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
            return parsed;
          }
        }
      }
    } catch {
      // Ignorer l'erreur et charger la config par défaut
    }
    return INITIAL_CABINET_DB_CONFIGS;
  }

  private loadPersistedActiveCabinetId(): string {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const active = localStorage.getItem(ACTIVE_CABINET_ID_KEY);
        if (active) return active;
      }
    } catch {
      // Fallback
    }
    return 'tenant-casablanca-01';
  }

  private persistConfigs() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this._configs()));
      }
    } catch {
      // Ignore
    }
  }

  private persistActiveCabinetId(cabinetId: string) {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem(ACTIVE_CABINET_ID_KEY, cabinetId);
      }
    } catch {
      // Ignore
    }
  }

  /**
   * Définit le cabinet actif pour l'application et met à jour le routage de données
   */
  setActiveCabinetId(cabinetId: string): DatabaseInstanceResolution {
    this._activeCabinetId.set(cabinetId);
    this.persistActiveCabinetId(cabinetId);
    return this.resolveDatabaseResolution(cabinetId);
  }

  /**
   * Résout dynamiquement l'ID de base de données Firestore à partir du cabinetId authentifié
   */
  resolveDatabaseId(cabinetId: string): string {
    const config = this._configs()[cabinetId];
    if (config?.firestoreDatabaseId) {
      return config.firestoreDatabaseId;
    }
    return DEFAULT_FIREBASE_DB_ID;
  }

  /**
   * Résout l'objet complet de configuration de base de données pour un cabinetId
   */
  resolveDatabaseConfig(cabinetId: string): CabinetDatabaseConfig {
    const found = this._configs()[cabinetId];
    if (found) {
      return found;
    }

    // Fallback synthétique robuste si un nouveau cabinetId non répertorié est fourni
    return {
      cabinetId,
      cabinetName: `Cabinet ${cabinetId}`,
      tenantCode: `CAB-${cabinetId.toUpperCase()}`,
      firestoreProjectId: DEFAULT_FIREBASE_PROJECT_ID,
      firestoreDatabaseId: DEFAULT_FIREBASE_DB_ID,
      collectionPrefix: `cab_${cabinetId.replace(/[^a-zA-Z0-9]/g, '_')}_`,
      dbEngine: 'cloud_firestore',
      sslEnabled: true,
      isolationLevel: 'collection_partition',
      maxStorageMb: 25000,
      status: 'active',
      lastHealthCheck: new Date().toISOString()
    };
  }

  /**
   * Résout la cible d'instance et de partitionnement de base de données pour un cabinet
   */
  resolveDatabaseResolution(cabinetId: string): DatabaseInstanceResolution {
    const config = this._configs()[cabinetId];
    const isExplicit = !!config;

    return {
      cabinetId,
      firestoreProjectId: config?.firestoreProjectId || DEFAULT_FIREBASE_PROJECT_ID,
      firestoreDatabaseId: config?.firestoreDatabaseId || DEFAULT_FIREBASE_DB_ID,
      collectionPrefix: config?.collectionPrefix || `cab_${cabinetId.replace(/[^a-zA-Z0-9]/g, '_')}_`,
      isIsolated: true,
      resolutionSource: isExplicit ? 'config_registry' : 'fallback_system',
      resolvedAt: new Date().toISOString()
    };
  }

  /**
   * Résout le nom complet d'une collection Firestore partitionnée pour le cabinet donné
   */
  resolveCollectionName(cabinetId: string, baseCollection: string): string {
    const resolution = this.resolveDatabaseResolution(cabinetId);
    return `${resolution.collectionPrefix}${baseCollection}`;
  }

  /**
   * Enregistre ou met à jour la configuration d'un cabinet
   */
  registerCabinetConfig(config: CabinetDatabaseConfig): void {
    this._configs.update(prev => ({
      ...prev,
      [config.cabinetId]: {
        ...config,
        lastHealthCheck: new Date().toISOString()
      }
    }));
    this.persistConfigs();
  }

  /**
   * Met à jour partiellement la configuration de base de données d'un cabinet
   */
  updateCabinetConfig(cabinetId: string, updates: Partial<CabinetDatabaseConfig>): boolean {
    let updated = false;
    this._configs.update(prev => {
      if (prev[cabinetId]) {
        updated = true;
        return {
          ...prev,
          [cabinetId]: {
            ...prev[cabinetId],
            ...updates,
            lastHealthCheck: new Date().toISOString()
          }
        };
      }
      return prev;
    });

    if (updated) {
      this.persistConfigs();
    }
    return updated;
  }

  /**
   * Supprime un cabinet du registre
   */
  removeCabinetConfig(cabinetId: string): boolean {
    let removed = false;
    this._configs.update(prev => {
      if (prev[cabinetId]) {
        removed = true;
        const copy = { ...prev };
        delete copy[cabinetId];
        return copy;
      }
      return prev;
    });

    if (removed) {
      this.persistConfigs();
      if (this._activeCabinetId() === cabinetId) {
        const remaining = Object.keys(this._configs());
        if (remaining.length > 0) {
          this.setActiveCabinetId(remaining[0]);
        }
      }
    }
    return removed;
  }

  /**
   * Vérifie si un cabinet est enregistré
   */
  isCabinetConfigured(cabinetId: string): boolean {
    return !!this._configs()[cabinetId];
  }
}
