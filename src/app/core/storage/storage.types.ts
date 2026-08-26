export type StorageEngineType = 'cloud_firestore' | 'sqlite' | 'sqlserver' | 'mysql' | 'postgresql';

export interface StorageDriverConfig {
  engine: StorageEngineType;
  host?: string;
  port?: number;
  databaseName: string;
  username?: string;
  ssl: boolean;
  connectionString?: string;
}

export interface QueryOptions {
  limit?: number;
  orderBy?: string;
  direction?: 'asc' | 'desc';
  filters?: { field: string; operator: '==' | '!=' | '>' | '<' | 'contains'; value: unknown }[];
}

export interface ICrudRepository<T> {
  findAll(options?: QueryOptions): Promise<T[]>;
  findById(id: string): Promise<T | null>;
  create(entity: T): Promise<T>;
  update(id: string, updates: Partial<T>): Promise<T>;
  delete(id: string): Promise<boolean>;
  query(options: QueryOptions): Promise<T[]>;
}
