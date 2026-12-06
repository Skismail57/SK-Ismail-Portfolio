const mongoose = require('mongoose');
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

class BackupManager {
  constructor() {
    this.backupDir = path.join(__dirname, '../backups');
    this.ensureBackupDir();
  }

  ensureBackupDir() {
    if (!fs.existsSync(this.backupDir)) {
      fs.mkdirSync(this.backupDir, { recursive: true });
    }
  }

  async createBackup() {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupPath = path.join(this.backupDir, `backup-${timestamp}.json`);
    
    try {
      const collections = await mongoose.connection.db.collections();
      const backupData = {};

      for (const collection of collections) {
        const docs = await collection.find({}).toArray();
        backupData[collection.collectionName] = docs;
      }

      fs.writeFileSync(backupPath, JSON.stringify(backupData, null, 2));
      
      return {
        success: true,
        path: backupPath,
        size: fs.statSync(backupPath).size,
        timestamp: new Date()
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  listBackups() {
    try {
      const files = fs.readdirSync(this.backupDir)
        .filter(file => file.startsWith('backup-') && file.endsWith('.json'))
        .map(file => {
          const filePath = path.join(this.backupDir, file);
          const stats = fs.statSync(filePath);
          return {
            name: file,
            path: filePath,
            size: stats.size,
            created: stats.birthtime
          };
        })
        .sort((a, b) => b.created - a.created);

      return files;
    } catch (error) {
      return [];
    }
  }

  async restoreBackup(backupName) {
    const backupPath = path.join(this.backupDir, backupName);
    
    if (!fs.existsSync(backupPath)) {
      return {
        success: false,
        error: 'Backup file not found'
      };
    }

    try {
      const backupData = JSON.parse(fs.readFileSync(backupPath, 'utf8'));
      
      for (const collectionName in backupData) {
        const collection = mongoose.connection.db.collection(collectionName);
        await collection.deleteMany({});
        if (backupData[collectionName].length > 0) {
          await collection.insertMany(backupData[collectionName]);
        }
      }

      return {
        success: true,
        message: 'Backup restored successfully'
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  deleteBackup(backupName) {
    const backupPath = path.join(this.backupDir, backupName);
    
    try {
      if (fs.existsSync(backupPath)) {
        fs.unlinkSync(backupPath);
        return { success: true };
      }
      return { success: false, error: 'Backup not found' };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
}

module.exports = new BackupManager();
