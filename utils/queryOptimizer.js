const mongoose = require('mongoose');

class QueryOptimizer {
  async getQueryStats() {
    try {
      const db = mongoose.connection.db;
      const collections = await db.listCollections().toArray();
      const stats = [];

      for (const collection of collections) {
        const collStats = await db.collection(collection.name).stats();
        stats.push({
          name: collection.name,
          documentCount: collStats.count || 0,
          dataSize: collStats.size || 0,
          indexCount: collStats.nindexes || 0,
          indexSize: collStats.totalIndexSize || 0
        });
      }

      return stats;
    } catch (error) {
      return [];
    }
  }

  async getSlowQueries(threshold = 100) {
    try {
      const db = mongoose.connection.db;
      const slowQueries = [];

      // Check if MongoDB's slow query log is available
      const profileInfo = await db.command({ profile: 0 });
      
      return slowQueries;
    } catch (error) {
      return [];
    }
  }

  async analyzeIndexes(collectionName) {
    try {
      const db = mongoose.connection.db;
      const indexes = await db.collection(collectionName).indexes();
      const stats = await db.collection(collectionName).stats();

      return {
        indexes: indexes.map(idx => ({
          name: idx.name,
          keys: idx.key,
          unique: idx.unique || false
        })),
        totalIndexSize: stats.totalIndexSize || 0
      };
    } catch (error) {
      return { indexes: [], totalIndexSize: 0 };
    }
  }

  async createIndex(collectionName, indexSpec, options = {}) {
    try {
      const db = mongoose.connection.db;
      await db.collection(collectionName).createIndex(indexSpec, options);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async dropIndex(collectionName, indexName) {
    try {
      const db = mongoose.connection.db;
      await db.collection(collectionName).dropIndex(indexName);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
}

module.exports = new QueryOptimizer();
