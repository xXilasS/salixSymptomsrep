const SOPTemplate = require('../models/SOPTemplate');

const getTemplates = (query = {}) => {
  return SOPTemplate.find(query).populate('createdBy', 'name email').populate('updatedBy', 'name email');
};

const getTemplateById = async (id) => {
  return await SOPTemplate.findById(id).populate('createdBy', 'name email').populate('updatedBy', 'name email');
};

const createTemplate = async (templateData) => {
  return await SOPTemplate.create(templateData);
};

const updateTemplate = async (id, templateData) => {
  return await SOPTemplate.findByIdAndUpdate(id, templateData, { new: true, runValidators: true });
};

const deleteTemplate = async (id) => {
  return await SOPTemplate.findByIdAndDelete(id);
};

module.exports = {
  getTemplates,
  getTemplateById,
  createTemplate,
  updateTemplate,
  deleteTemplate,
};
