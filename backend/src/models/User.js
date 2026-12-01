const { DataTypes } = require('sequelize');
const bcrypt = require('bcryptjs');
const sequelize = require('../config/db');

const User = sequelize.define('User', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      notEmpty: { msg: 'Name is required' },
    },
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    validate: {
      isEmail: { msg: 'Please provide a valid email address' },
      notEmpty: { msg: 'Email is required' },
    },
  },
  password: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  googleId: {
    type: DataTypes.STRING,
    allowNull: true,
    unique: true,
  },
  authProvider: {
    type: DataTypes.STRING,
    defaultValue: 'local',
  },
  avatar: {
    type: DataTypes.STRING,
    allowNull: true,
  },
}, {
  tableName: 'users',
  timestamps: true,
  hooks: {
    beforeCreate: async (user) => {
      if (user.password && !user.password.startsWith('$google_oauth$')) {
        user.password = await bcrypt.hash(user.password, 10);
      }
    },
    beforeUpdate: async (user) => {
      if (user.password && user.changed('password') && !user.password.startsWith('$google_oauth$')) {
        user.password = await bcrypt.hash(user.password, 10);
      }
    },
  },
});

User.prototype.comparePassword = async function (candidatePassword) {
  if (!this.password || this.password.startsWith('$google_oauth$')) {
    return false;
  }
  return bcrypt.compare(candidatePassword, this.password);
};

User.associate = (models) => {
  User.hasMany(models.Form, { foreignKey: 'userId', as: 'forms' });
  User.hasOne(models.UserUsage, { foreignKey: 'userId', as: 'usage', onDelete: 'CASCADE' });
  User.hasMany(models.Subscription, { foreignKey: 'userId', as: 'subscriptions', onDelete: 'CASCADE' });
  User.hasMany(models.Payment, { foreignKey: 'userId', as: 'payments', onDelete: 'CASCADE' });
};

module.exports = User;
