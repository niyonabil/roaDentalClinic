import { ICrudRepository, QueryOptions } from '../storage.types';
import { FirebaseService } from '../../services/firebase.service';
import { getDocs, collection } from 'firebase/firestore';

export class FirebaseStorageAdapter<T extends { id: string }> implements ICrudRepository<T> {
  constructor(private firebaseService: FirebaseService, private collectionName: string) {}

  async findAll(options?: QueryOptions): Promise<T[]> {
    const db = this.firebaseService.getFirestoreDb();
    if (!db) return [];
    const resolvedCol = this.firebaseService.getResolvedCollectionName(this.collectionName);
    try {
      const snap = await getDocs(collection(db, resolvedCol));
      let items: T[] = [];
      snap.forEach(docSnap => {
        items.push(docSnap.data() as T);
      });
      if (options?.filters) {
        items = items.filter(item => {
          return options.filters!.every((f: { field: string; operator: string; value: unknown }) => {
            const val = (item as Record<string, unknown>)[f.field];
            if (f.operator === '==') return val === f.value;
            if (f.operator === '!=') return val !== f.value;
            if (f.operator === 'contains') return String(val).toLowerCase().includes(String(f.value).toLowerCase());
            return true;
          });
        });
      }
      if (options?.limit && options.limit > 0) {
        items = items.slice(0, options.limit);
      }
      return items;
    } catch {
      return [];
    }
  }

  async findById(id: string): Promise<T | null> {
    const all = await this.findAll();
    return all.find(item => item.id === id) || null;
  }

  async create(entity: T): Promise<T> {
    await this.firebaseService.saveDocument<T & object>(this.collectionName, entity.id, entity as T & object);
    return entity;
  }

  async update(id: string, updates: Partial<T>): Promise<T> {
    const existing = await this.findById(id);
    const merged = { ...(existing || {}), ...updates, id, updatedAt: new Date().toISOString() } as unknown as T;
    await this.firebaseService.saveDocument<T & object>(this.collectionName, id, merged as T & object);
    return merged;
  }

  async delete(id: string): Promise<boolean> {
    return await this.firebaseService.deleteDocument(this.collectionName, id);
  }

  async query(options: QueryOptions): Promise<T[]> {
    return this.findAll(options);
  }
}
