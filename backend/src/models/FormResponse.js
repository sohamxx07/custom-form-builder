const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const FormResponse = sequelize.define(
  'FormResponse',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    formId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'forms',
        key: 'id',
      },
    },
    answers: {
      type: DataTypes.JSON,
      allowNull: false,
      get() {
        const rawValue = this.getDataValue('answers');
        if (!rawValue) return {};
        if (typeof rawValue === 'object') return rawValue;
        try {
          return JSON.parse(rawValue);
        } catch (e) {
          return rawValue;
        }
      },
    },
  },
  {
    tableName: 'form_responses',
    timestamps: true,
    hooks: {
      beforeValidate: (response) => {
        if (response.answers === undefined || response.answers === null) {
          response.answers = {};
        }
      },
    },
  }
);

FormResponse.associate = (models) => {
  FormResponse.belongsTo(models.Form, { foreignKey: 'formId', as: 'form' });
};

module.exports = FormResponse;
