import { createClient, type Client } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from './schema';

const globalForDb = globalThis as unknown as {
  libsqlClient?: Client;
};

function getLibsqlClient(): Client {
  if (!globalForDb.libsqlClient) {
    const url = process.env.DATABASE_URL || 'file:./local.db';
    const authToken = process.env.DATABASE_AUTH_TOKEN || undefined;
    globalForDb.libsqlClient = createClient({
      url,
      authToken: authToken && authToken.length > 0 ? authToken : undefined,
    });
  }
  return globalForDb.libsqlClient;
}

export const client = getLibsqlClient();
export const db = drizzle(client, { schema });
export * from './schema';
