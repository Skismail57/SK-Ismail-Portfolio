// Initial migration - Set up database structure
module.exports = {
  id: '001-initial-setup',
  description: 'Initial database setup with default admin user',
  
  async up() {
    console.log('Running initial migration...');
    
    // Create default admin user if it doesn't exist
    const User = require('../models/User');
    const adminExists = await User.findOne({ username: 'admin' });
    
    if (!adminExists) {
      await User.create({
        username: 'admin',
        email: 'admin@portfolio.com',
        phone: '1234567890',
        password: 'Admin@123',
        role: 'admin'
      });
      console.log('✅ Default admin user created');
    }
  },
  
  async down() {
    console.log('Rolling back initial migration...');
    
    // Remove default admin user
    const User = require('../models/User');
    await User.deleteOne({ username: 'admin' });
    console.log('✅ Default admin user removed');
  }
};
