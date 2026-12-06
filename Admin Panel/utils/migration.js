const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

class MigrationManager {
  constructor() {
    this.migrationsDir = path.join(__dirname, '../migrations');
    this.ensureMigrationsDir();
  }

  ensureMigrationsDir() {
    if (!fs.existsSync(this.migrationsDir)) {
      fs.mkdirSync(this.migrationsDir, { recursive: true });
    }
  }

  async createMigration(name, description) {
    const timestamp = Date.now();
    const migrationId = `${timestamp}-${name}`;
    const migrationPath = path.join(this.migrationsDir, `${migrationId}.js`);

    const migrationTemplate = `// Migration: ${description}
// Created: ${new Date().toISOString()}

module.exports = {
  id: '${migrationId}',
  description: '${description}',
  
  async up() {
    // Write your migration logic here
    console.log('Running migration: ${description}');
  },
  
  async down() {
    // Write your rollback logic here
    console.log('Rolling back migration: ${description}');
  }
};
`;

    fs.writeFileSync(migrationPath, migrationTemplate);
    return migrationId;
  }

  async getMigrationStatus() {
    const Migration = mongoose.model('Migration', new mongoose.Schema({
      id: { type: String, unique: true },
      description: String,
      appliedAt: { type: Date, default: Date.now }
    }));

    const appliedMigrations = await Migration.find({}).sort({ appliedAt: 1 });
    const allMigrationFiles = fs.readdirSync(this.migrationsDir)
      .filter(file => file.endsWith('.js'))
      .sort();

    return {
      applied: appliedMigrations.map(m => m.id),
      pending: allMigrationFiles.filter(file => {
        const migrationId = file.replace('.js', '');
        return !appliedMigrations.some(m => m.id === migrationId);
      })
    };
  }

  async migrate() {
    const Migration = mongoose.model('Migration', new mongoose.Schema({
      id: { type: String, unique: true },
      description: String,
      appliedAt: { type: Date, default: Date.now }
    }));

    const status = await this.getMigrationStatus();
    const results = [];

    for (const pendingFile of status.pending) {
      const migrationPath = path.join(this.migrationsDir, pendingFile);
      const migration = require(migrationPath);

      try {
        await migration.up();
        await Migration.create({
          id: migration.id,
          description: migration.description
        });
        results.push({ success: true, migration: migration.id });
      } catch (error) {
        results.push({ success: false, migration: migration.id, error: error.message });
      }
    }

    return results;
  }

  async rollback() {
    const Migration = mongoose.model('Migration', new mongoose.Schema({
      id: { type: String, unique: true },
      description: String,
      appliedAt: { type: Date, default: Date.now }
    }));

    const status = await this.getMigrationStatus();
    const results = [];

    for (const appliedId of status.applied.reverse()) {
      const migrationPath = path.join(this.migrationsDir, `${appliedId}.js`);
      
      if (!fs.existsSync(migrationPath)) {
        continue;
      }

      const migration = require(migrationPath);

      try {
        await migration.down();
        await Migration.deleteOne({ id: migration.id });
        results.push({ success: true, migration: migration.id });
      } catch (error) {
        results.push({ success: false, migration: migration.id, error: error.message });
      }
    }

    return results;
  }
}

module.exports = new MigrationManager();
