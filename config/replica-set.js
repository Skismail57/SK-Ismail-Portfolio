// MongoDB Replica Set Configuration
// This file contains configuration for setting up a replica set for production

const replicaSetConfig = {
  enabled: false, // Set to true when using a real replica set
  name: 'portfolioReplicaSet',
  members: [
    {
      host: 'localhost',
      port: 27017,
      priority: 1
    }
    // Add additional members for production:
    // { host: 'secondary1', port: 27017, priority: 0.5 },
    // { host: 'secondary2', port: 27017, priority: 0.5 }
  ],
  settings: {
    heartbeatIntervalMillis: 2000,
    electionTimeoutMillis: 10000,
    catchUpTimeoutMillis: 60000,
    getLastErrorModes: {
      w: 'majority',
      j: true
    }
  }
};

// Initialize replica set (call this only once on first setup)
async function initializeReplicaSet() {
  if (!replicaSetConfig.enabled) {
    console.log('Replica set not enabled, skipping initialization');
    return;
  }

  try {
    const { MongoClient } = require('mongodb');
    const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/portfolio';
    const client = new MongoClient(uri);

    await client.connect();
    const admin = client.db('admin');

    // Initialize replica set
    const config = {
      _id: replicaSetConfig.name,
      members: replicaSetConfig.members.map(m => ({
        _id: 0,
        host: `${m.host}:${m.port}`,
        priority: m.priority
      }))
    };

    try {
      await admin.command({ replSetInitiate: config });
      console.log('✅ Replica set initialized successfully');
    } catch (error) {
      if (error.message.includes('already initialized')) {
        console.log('Replica set already initialized');
      } else {
        throw error;
      }
    }

    await client.close();
  } catch (error) {
    console.error('Failed to initialize replica set:', error.message);
  }
}

module.exports = {
  replicaSetConfig,
  initializeReplicaSet
};
