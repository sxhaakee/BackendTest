import Joi from 'joi';

export const clientSchema = Joi.object({
  name: Joi.string().min(3).max(50).required(),
  email: Joi.string().email().required(),
  phone: Joi.string().pattern(/^\d+$/).min(10).required(),
  address: Joi.string().allow('').optional(),
  company: Joi.string().allow('').optional()
});

export const employeeSchema = Joi.object({
  name: Joi.string().required(),
  email: Joi.string().email().required(),
  role: Joi.string().valid('admin', 'agent', 'manager').required(),
  department: Joi.string().required(),
  joiningDate: Joi.date().iso().optional()
});
