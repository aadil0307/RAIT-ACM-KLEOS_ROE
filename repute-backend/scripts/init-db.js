const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const DB_PATH = path.join(__dirname, '..', 'repute.db');
const SCHEMA_PATH = path.join(__dirname, '..', 'lib', 'schema.sql');

const DEMO_INSTITUTIONS = [
  { type: 'bank', name: 'National Bank of India', email: 'bank@repute.demo', password: 'demo1234' },
  { type: 'nbfc', name: 'QuickFin NBFC', email: 'nbfc@repute.demo', password: 'demo1234' },
  { type: 'landlord', name: 'Metro Properties', email: 'landlord@repute.demo', password: 'demo1234' },
  { type: 'insurer', name: 'SafeGuard Insurance', email: 'insurer@repute.demo', password: 'demo1234' },
];

async function initDb() {
  console.log('Initializing SQLite database using sql.js...');
  const SQL = await initSqlJs();
  let db;

  if (fs.existsSync(DB_PATH)) {
    console.log('Database already exists, loading...');
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
  } else {
    console.log('Creating new database...');
    db = new SQL.Database();
  }

  // Load and run schema
  if (fs.existsSync(SCHEMA_PATH)) {
    console.log('Applying schema.sql...');
    const schema = fs.readFileSync(SCHEMA_PATH, 'utf-8');
    db.run(schema);
  } else {
    console.error('schema.sql not found!');
    process.exit(1);
  }

  // Seed institutions
  console.log('Seeding demo institutions...');
  for (const inst of DEMO_INSTITUTIONS) {
    const existing = db.exec(`SELECT id FROM institutions WHERE email = '${inst.email}'`);
    if (existing.length > 0 && existing[0].values.length > 0) {
      console.log(`  ✓ Institution "${inst.name}" already exists, skipping.`);
      continue;
    }

    const id = Math.random().toString(36).substring(2, 15);
    const passwordHash = bcrypt.hashSync(inst.password, 10);
    db.run(
      `INSERT INTO institutions (id, type, name, email, password_hash) VALUES (?, ?, ?, ?, ?)`,
      [id, inst.type, inst.name, inst.email, passwordHash]
    );
    console.log(`  + Seeded: ${inst.name} (${inst.email})`);
  }

  // Save database file
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
  
  console.log('✓ Database initialization and seeding complete.');
}

initDb().catch(err => {
  console.error('Initialization failed:', err);
  process.exit(1);
});
