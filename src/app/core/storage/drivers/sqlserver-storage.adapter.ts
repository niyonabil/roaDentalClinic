import { ICrudRepository, QueryOptions } from '../storage.types';

export class SqlServerStorageAdapter<T extends { id: string }> implements ICrudRepository<T> {
  private storageKey: string;

  constructor(private serverInstance: string, private tableName: string) {
    this.storageKey = `roadental_sqlserver_${serverInstance}_${tableName}`;
  }

  private getData(): T[] {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const raw = localStorage.getItem(this.storageKey);
        if (raw) {
          return JSON.parse(raw);
        }
      }
    } catch (e) {
      console.error('[SQL Server Driver] TDS Read error:', e);
    }
    return [];
  }

  private saveData(data: T[]): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem(this.storageKey, JSON.stringify(data));
      }
    } catch (e) {
      console.error('[SQL Server Driver] TDS Write error:', e);
    }
  }

  async findAll(options?: QueryOptions): Promise<T[]> {
    let items = this.getData();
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
  }

  async findById(id: string): Promise<T | null> {
    const items = this.getData();
    return items.find(i => i.id === id) || null;
  }

  async create(entity: T): Promise<T> {
    const items = this.getData();
    const existingIdx = items.findIndex(i => i.id === entity.id);
    if (existingIdx >= 0) {
      items[existingIdx] = entity;
    } else {
      items.push(entity);
    }
    this.saveData(items);
    return entity;
  }

  async update(id: string, updates: Partial<T>): Promise<T> {
    const items = this.getData();
    const index = items.findIndex(i => i.id === id);
    if (index === -1) {
      throw new Error(`[SQL Server Driver] Record with PK ${id} not found in table ${this.tableName}`);
    }
    const updated = { ...items[index], ...updates, updatedAt: new Date().toISOString() } as unknown as T;
    items[index] = updated;
    this.saveData(items);
    return updated;
  }

  async delete(id: string): Promise<boolean> {
    const items = this.getData();
    const filtered = items.filter(i => i.id !== id);
    if (filtered.length === items.length) return false;
    this.saveData(filtered);
    return true;
  }

  async query(options: QueryOptions): Promise<T[]> {
    return this.findAll(options);
  }
}
