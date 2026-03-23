const bcrypt = require('bcryptjs');
const { pg } = require('../config/database');

class User {
  constructor(userData) {
    this.id = userData.id;
    this.email = userData.email;
    this.password = userData.password;
    this.created_at = userData.created_at;
    this.updated_at = userData.updated_at;
  }

  // Find user by email
  static async findOne({ where }) {
    const { email } = where;
    const query = 'SELECT * FROM users WHERE email = $1 LIMIT 1';
    const result = await pg.query(query, [email]);
    
    if (result.rows.length > 0) {
      return new User(result.rows[0]);
    }
    return null;
  }

  // Save new user
  async save() {
    // Hash password before saving
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    
    const query = `
      INSERT INTO users (email, password) 
      VALUES ($1, $2) 
      RETURNING id, email, created_at, updated_at
    `;
    
    const result = await pg.query(query, [this.email, this.password]);
    
    if (result.rows.length > 0) {
      this.id = result.rows[0].id;
      this.created_at = result.rows[0].created_at;
      this.updated_at = result.rows[0].updated_at;
    }
    
    return this;
  }

  // Update user
  async update() {
    // Only update password if it has changed
    const query = `
      UPDATE users
      SET password = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
      RETURNING id, email, created_at, updated_at
    `;
    
    const result = await pg.query(query, [this.password, this.id]);
    
    if (result.rows.length > 0) {
      this.updated_at = result.rows[0].updated_at;
    }
    
    return this;
  }

  // Compare password for login
  async comparePassword(candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
  }
}

module.exports = User;
