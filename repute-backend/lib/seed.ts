import { getDb, withWriteLock, generateId } from './db';
import { hashSync } from 'bcryptjs';

const DEMO_INSTITUTIONS = [
  { type: 'bank', name: 'National Bank of India', email: 'bank@repute.demo', password: 'demo1234' },
  { type: 'nbfc', name: 'QuickFin NBFC', email: 'nbfc@repute.demo', password: 'demo1234' },
  { type: 'landlord', name: 'Metro Properties', email: 'landlord@repute.demo', password: 'demo1234' },
  { type: 'insurer', name: 'SafeGuard Insurance', email: 'insurer@repute.demo', password: 'demo1234' },
] as const;

export async function seedInstitutions(): Promise<void> {
  await withWriteLock(async () => {
    const db = await getDb();

    for (const inst of DEMO_INSTITUTIONS) {
      const existing = db.exec(`SELECT id FROM institutions WHERE email = '${inst.email}'`);
      if (existing.length > 0 && existing[0].values.length > 0) {
        console.log(`  ✓ Institution "${inst.name}" already exists, skipping.`);
        continue;
      }

      const id = generateId();
      const passwordHash = hashSync(inst.password, 10);
      db.run(
        `INSERT INTO institutions (id, type, name, email, password_hash) VALUES (?, ?, ?, ?, ?)`,
        [id, inst.type, inst.name, inst.email, passwordHash]
      );
      console.log(`  + Seeded institution: ${inst.name} (${inst.email})`);
    }
  });

  console.log('✓ Institution seeding complete.');
}
