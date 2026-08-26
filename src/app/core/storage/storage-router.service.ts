import { Injectable, inject } from '@angular/core';
import { ICrudRepository } from './storage.types';
import { DatabaseConfigService } from '../services/database-config.service';
import { FirebaseService } from '../services/firebase.service';
import { SqliteStorageAdapter } from './drivers/sqlite-storage.adapter';
import { SqlServerStorageAdapter } from './drivers/sqlserver-storage.adapter';
import { FirebaseStorageAdapter } from './drivers/firebase-storage.adapter';

@Injectable({
  providedIn: 'root'
})
export class StorageRouterService {
  private configService = inject(DatabaseConfigService);
  private firebaseService = inject(FirebaseService);

  /**
   * Retourne dynamiquement le bon adaptateur de stockage (Firebase, SQLite ou SQL Server)
   * selon le moteur configuré pour le cabinet actif.
   */
  getRepository<T extends { id: string }>(baseCollectionName: string): ICrudRepository<T> {
    const activeCabinet = this.configService.activeDatabaseConfig();
    const engine = activeCabinet.dbEngine || 'cloud_firestore';

    if (engine === 'sqlite') {
      const dbName = activeCabinet.dbName || 'roadental_sqlite.db';
      const partitionedName = `${activeCabinet.collectionPrefix}${baseCollectionName}`;
      return new SqliteStorageAdapter<T>(dbName, partitionedName);
    }

    if (engine === 'sqlserver') {
      const serverInstance = activeCabinet.dbHost || 'sqlserver.roadental.ma';
      const tableName = `${activeCabinet.collectionPrefix}${baseCollectionName}`;
      return new SqlServerStorageAdapter<T>(serverInstance, tableName);
    }

    // Par défaut : Cloud Firestore avec partitionnement de collection
    const partitionedCollection = this.configService.resolveCollectionName(activeCabinet.cabinetId, baseCollectionName);
    return new FirebaseStorageAdapter<T>(this.firebaseService, partitionedCollection);
  }
}
