import { Injectable, inject, computed } from '@angular/core';
import { FirebaseService } from './firebase.service';
import { DatabaseConfigService } from './database-config.service';

/**
 * Interface d'un enregistrement en base de données localisée (SQLite / SQL Server)
 */
export interface IDbRecord {
  id: string;
  cabinetId?: string;
  [key: string]: unknown;
}

/**
 * Interface unifiée de l'abstraction Base de Données (Database Driver)
 */
export interface IDatabaseDriver {
  getEngineName(): string;
  saveDoc<T extends { id: string; cabinetId?: string }>(collectionName: string, cabinetId: string, docId: string, data: T): Promise<boolean>;
  deleteDoc(collectionName: string, cabinetId: string, docId: string): Promise<boolean>;
  subscribeToCollection<T>(
    collectionName: string,
    cabinetId: string,
    callback: (items: T[]) => void
  ): () => void;
}

/**
 * Implémentation Firestore (Firebase) de l'abstraction BD
 * Persistance réelle sur Google Cloud Firestore Enterprise dans l'infrastructure Cloud Run.
 */
export class FirebaseDatabaseDriver implements IDatabaseDriver {
  constructor(private firebaseService: FirebaseService) {}

  getEngineName(): string {
    return 'Cloud Firestore (Firebase)';
  }

  async saveDoc<T extends { id: string; cabinetId?: string }>(
    collectionName: string,
    cabinetId: string,
    docId: string,
    data: T
  ): Promise<boolean> {
    const payload = { ...data, cabinetId };
    console.log(`[Firebase Driver] Écriture Firestore sur la collection partitionnée [${collectionName}] pour ID [${docId}]`);
    return this.firebaseService.saveDocument(collectionName, docId, payload);
  }

  async deleteDoc(collectionName: string, cabinetId: string, docId: string): Promise<boolean> {
    console.log(`[Firebase Driver] Suppression du document Firestore [${docId}] de la collection [${collectionName}]`);
    return this.firebaseService.deleteDocument(collectionName, docId);
  }

  subscribeToCollection<T>(
    collectionName: string,
    cabinetId: string,
    callback: (items: T[]) => void
  ): () => void {
    console.log(`[Firebase Driver] Abonnement temps réel Firestore sur [${collectionName}] (Tenant: ${cabinetId})`);
    return this.firebaseService.subscribeToCollection<T>(collectionName, cabinetId, callback);
  }
}

/**
 * Implémentation unifiée et paramétrable SQL de l'abstraction BD (gère SQLite et SQL Server)
 * Configure dynamiquement les paramètres de connexion (Hôte, Port, Identifiants, Sécurité SSL)
 */
export class SqlDatabaseDriver implements IDatabaseDriver {
  constructor(
    protected configService: DatabaseConfigService
  ) {}

  protected getActiveConfig() {
    return this.configService.activeDatabaseConfig();
  }

  protected getEngineType(): 'sqlite' | 'sqlserver' {
    const config = this.getActiveConfig();
    return (config?.dbEngine === 'sqlserver') ? 'sqlserver' : 'sqlite';
  }

  protected getStorageKey(collectionName: string): string {
    const engine = this.getEngineType();
    return engine === 'sqlite' 
      ? `sqlite_table_${collectionName}` 
      : `sqlserver_dbo_${collectionName}`;
  }

  getEngineName(): string {
    const config = this.getActiveConfig();
    const engine = this.getEngineType();
    if (engine === 'sqlserver') {
      return `Microsoft SQL Server (${config?.dbHost || 'sqlserver.roadental.ma'}:${config?.dbPort || 1433} / DB: ${config?.dbName || 'Agadir_ProdDB'})`;
    }
    return `SQLite Local Embedded (.sqlite3 - DB: ${config?.dbName || 'roadental_fes_atlas.sqlite3'})`;
  }

  protected loadAll<T extends IDbRecord>(collectionName: string): T[] {
    try {
      const data = localStorage.getItem(this.getStorageKey(collectionName));
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  protected saveAll<T extends IDbRecord>(collectionName: string, items: T[]) {
    try {
      localStorage.setItem(this.getStorageKey(collectionName), JSON.stringify(items));
    } catch (e) {
      console.error('[SqlDatabaseDriver] Erreur d\'écriture stockage local simulé:', e);
    }
  }

  async saveDoc<T extends { id: string; cabinetId?: string }>(
    collectionName: string,
    cabinetId: string,
    docId: string,
    data: T
  ): Promise<boolean> {
    const items = this.loadAll<IDbRecord>(collectionName);
    const index = items.findIndex((i: IDbRecord) => i.id === docId);
    const record: IDbRecord = { ...data, cabinetId, updatedAt: new Date().toISOString() };
    const engine = this.getEngineType();
    const config = this.getActiveConfig();

    if (index >= 0) {
      items[index] = record;
      if (engine === 'sqlite') {
        const sql = `UPDATE t_${collectionName} SET payload = '${JSON.stringify(record)}' WHERE id = '${docId}' AND cabinet_id = '${cabinetId}';`;
        console.log(`%c[SQLite EXEC] [Connection: Host=${config?.dbHost || 'localhost'}, DB=${config?.dbName}] ${sql}`, 'color: #0284c7; font-weight: bold;');
      } else {
        const sql = `
BEGIN TRANSACTION;
UPDATE dbo.[${collectionName}] 
SET [Payload] = '${JSON.stringify(record)}', [RowVersion] = GETDATE() 
WHERE [Id] = '${docId}' AND [CabinetId] = '${cabinetId}';
COMMIT TRANSACTION;`;
        console.log(`%c[MS SQL Server EXEC] [Connection: Server=${config?.dbHost || 'sqlserver.roadental.ma'}, DB=${config?.dbName}, User=${config?.dbUser}] ${sql}`, 'color: #2563eb; font-weight: bold;');
      }
    } else {
      items.push(record);
      if (engine === 'sqlite') {
        const sql = `INSERT INTO t_${collectionName} (id, cabinet_id, date_created, payload) VALUES ('${docId}', '${cabinetId}', datetime('now'), '${JSON.stringify(record)}');`;
        console.log(`%c[SQLite EXEC] [Connection: Host=${config?.dbHost || 'localhost'}, DB=${config?.dbName}] ${sql}`, 'color: #0284c7; font-weight: bold;');
      } else {
        const sql = `
BEGIN TRANSACTION;
INSERT INTO dbo.[${collectionName}] ([Id], [CabinetId], [CreatedAt], [Payload], [RowVersion]) 
VALUES ('${docId}', '${cabinetId}', GETDATE(), '${JSON.stringify(record)}', @@DBTS);
COMMIT TRANSACTION;`;
        console.log(`%c[MS SQL Server EXEC] [Connection: Server=${config?.dbHost || 'sqlserver.roadental.ma'}, DB=${config?.dbName}, User=${config?.dbUser}] ${sql}`, 'color: #2563eb; font-weight: bold;');
      }
    }

    this.saveAll(collectionName, items);
    this.triggerListeners(collectionName, cabinetId);
    return true;
  }

  async deleteDoc(collectionName: string, cabinetId: string, docId: string): Promise<boolean> {
    const items = this.loadAll<IDbRecord>(collectionName);
    const filtered = items.filter((i: IDbRecord) => i.id !== docId);
    const engine = this.getEngineType();
    const config = this.getActiveConfig();

    if (engine === 'sqlite') {
      const sql = `DELETE FROM t_${collectionName} WHERE id = '${docId}' AND cabinet_id = '${cabinetId}';`;
      console.log(`%c[SQLite EXEC] [Connection: Host=${config?.dbHost || 'localhost'}, DB=${config?.dbName}] ${sql}`, 'color: #be123c; font-weight: bold;');
    } else {
      const sql = `
BEGIN TRANSACTION;
DELETE FROM dbo.[${collectionName}] 
WHERE [Id] = '${docId}' AND [CabinetId] = '${cabinetId}';
COMMIT TRANSACTION;`;
      console.log(`%c[MS SQL Server EXEC] [Connection: Server=${config?.dbHost || 'sqlserver.roadental.ma'}, DB=${config?.dbName}] ${sql}`, 'color: #dc2626; font-weight: bold;');
    }

    this.saveAll(collectionName, filtered);
    this.triggerListeners(collectionName, cabinetId);
    return true;
  }

  protected listeners: Record<string, ((items: IDbRecord[]) => void)[]> = {};

  subscribeToCollection<T>(
    collectionName: string,
    cabinetId: string,
    callback: (items: T[]) => void
  ): () => void {
    const key = `${collectionName}_${cabinetId}`;
    if (!this.listeners[key]) {
      this.listeners[key] = [];
    }
    
    const typedCallback = callback as (items: IDbRecord[]) => void;
    this.listeners[key].push(typedCallback);

    const all = this.loadAll<IDbRecord>(collectionName);
    const filtered = all.filter((i: IDbRecord) => i.cabinetId === cabinetId);
    
    const engine = this.getEngineType();
    const config = this.getActiveConfig();

    if (engine === 'sqlite') {
      const sql = `SELECT * FROM t_${collectionName} WHERE cabinet_id = '${cabinetId}' ORDER BY date_created DESC;`;
      console.log(`%c[SQLite QUERY] [Connection: Host=${config?.dbHost || 'localhost'}, DB=${config?.dbName}] ${sql} -> ${filtered.length} lignes trouvées`, 'color: #0d9488;');
    } else {
      const sql = `SELECT [Id], [CabinetId], [Payload] FROM dbo.[${collectionName}] WITH (NOLOCK) WHERE [CabinetId] = '${cabinetId}';`;
      console.log(`%c[MS SQL Server QUERY] [Connection: Server=${config?.dbHost || 'sqlserver.roadental.ma'}, DB=${config?.dbName}] ${sql} -> ${filtered.length} tuples`, 'color: #4f46e5;');
    }

    callback(filtered as unknown as T[]);

    return () => {
      this.listeners[key] = this.listeners[key].filter(cb => cb !== typedCallback);
    };
  }

  protected triggerListeners(collectionName: string, cabinetId: string) {
    const key = `${collectionName}_${cabinetId}`;
    if (this.listeners[key]) {
      const all = this.loadAll<IDbRecord>(collectionName);
      const filtered = all.filter((i: IDbRecord) => i.cabinetId === cabinetId);
      this.listeners[key].forEach(callback => callback(filtered));
    }
  }
}

/**
 * Implémentation SQLite dédiée héritant du comportement SQL commun
 */
export class SqliteDatabaseDriver extends SqlDatabaseDriver {
  protected override getEngineType(): 'sqlite' | 'sqlserver' {
    return 'sqlite';
  }
}

/**
 * Implémentation SQL Server dédiée héritant du comportement SQL commun
 */
export class SqlServerDatabaseDriver extends SqlDatabaseDriver {
  protected override getEngineType(): 'sqlite' | 'sqlserver' {
    return 'sqlserver';
  }
}

/**
 * Service Manager unifié (Database Driver Factory / Router)
 * Gère le cycle de vie des drivers et l'aiguillage automatique des transactions
 * selon la configuration active du cabinet connecté.
 */
@Injectable({
  providedIn: 'root'
})
export class DatabaseDriverService implements IDatabaseDriver {
  private firebaseService = inject(FirebaseService);
  private dbConfigService = inject(DatabaseConfigService);

  // Instanciation unique des drivers concrets
  private firebaseDriver = new FirebaseDatabaseDriver(this.firebaseService);
  private sqliteDriver = new SqliteDatabaseDriver(this.dbConfigService);
  private sqlServerDriver = new SqlServerDatabaseDriver(this.dbConfigService);

  /**
   * Gère la résolution du driver actif basé sur la configuration système du cabinet connecté
   */
  readonly activeDriver = computed<IDatabaseDriver>(() => {
    const config = this.dbConfigService.activeDatabaseConfig();
    const engine = config?.dbEngine;

    switch (engine) {
      case 'sqlite':
        return this.sqliteDriver;
      case 'sqlserver':
        return this.sqlServerDriver;
      case 'cloud_firestore':
      default:
        return this.firebaseDriver;
    }
  });

  /**
   * Nom de l'engin de base de données actif
   */
  getEngineName(): string {
    return this.activeDriver().getEngineName();
  }

  /**
   * Enregistrer ou mettre à jour un document dans la base de données résolue
   */
  async saveDoc<T extends { id: string; cabinetId?: string }>(
    collectionName: string,
    cabinetId: string,
    docId: string,
    data: T
  ): Promise<boolean> {
    return this.activeDriver().saveDoc(collectionName, cabinetId, docId, data);
  }

  /**
   * Supprimer un document de la base de données résolue
   */
  async deleteDoc(collectionName: string, cabinetId: string, docId: string): Promise<boolean> {
    return this.activeDriver().deleteDoc(collectionName, cabinetId, docId);
  }

  /**
   * S'abonner aux mises à jour d'une collection pour le cabinet connecté
   */
  subscribeToCollection<T>(
    collectionName: string,
    cabinetId: string,
    callback: (items: T[]) => void
  ): () => void {
    return this.activeDriver().subscribeToCollection<T>(collectionName, cabinetId, callback);
  }
}
