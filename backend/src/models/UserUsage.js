const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const UserUsage = sequelize.define(
  'UserUsage',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true,
      references: {
        model: 'users',
        key: 'id',
      },
    },
    lifetimeFormsCreated: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      comment: 'Permanent cumulative counter of forms created; never decrements upon deletion',
    },
    activeFormsCount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      comment: 'Count of currently existing non-deleted forms for user',
    },
    lastFormCreatedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      defaultValue: null,
    },
  },
  {
    tableName: 'user_usages',
    timestamps: true,
  }
);

UserUsage.associate = (models) => {
  UserUsage.belongsTo(models.User, { foreignKey: 'userId', as: 'user' });
};

module.exports = UserUsage;
