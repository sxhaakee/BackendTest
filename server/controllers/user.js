import User from '../models/user.js'
import Lead from '../models/lead.js'
import { createError } from '../utils/error.js'
import bcrypt from 'bcryptjs'
import { clientSchema, employeeSchema } from '../utils/validation.js'


export const getUsers = async (req, res, next) => {
    try {

        const users = await User.find()
        res.status(200).json({ result: users, message: 'users fetched seccessfully', success: true })

    } catch (err) {
        next(createError(500, err.message))

    }
}

export const getUser = async (req, res) => {
    try {
        const user = await User.findById(req.params.id).select('-password')
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' })
        }

        res.status(200).json({ success: true, data: user })

    } catch (err) {
        res.status(500).json({ success: false, message: err.message })
    }
}

export const filterUser = async (req, res, next) => {
    const { startingDate, endingDate, ...filters } = req.query;
    try {
        let query = await User.find(filters)

        // Check if startingDate is provided and valid
        if (startingDate && isValidDate(startingDate)) {
            const startDate = new Date(startingDate);
            startDate.setHours(0, 0, 0, 0);

            // Add createdAt filtering for startingDate
            query = query.where('createdAt').gte(startDate);
        }

        // Check if endingDate is provided and valid
        if (endingDate && isValidDate(endingDate)) {
            const endDate = new Date(endingDate);
            endDate.setHours(23, 59, 59, 999);

            // Add createdAt filtering for endingDate
            if (query.model.modelName === 'User') { // Check if the query has not been executed yet
                query = query.where('createdAt').lte(endDate);
            }
        }
        if (query.length > 0) {
            query = await query.populate('userId').exec();
        }
        res.status(200).json({ result: query });

    } catch (error) {
        next(createError(500, error.message));
    }
};


export const getClients = async (req, res, next) => {
    try {

        const findedClients = await User.find({ role: 'client' })
        res.status(200).json({ result: findedClients, message: 'clients fetched seccessfully', success: true })

    } catch (err) {
        next(createError(500, err.message))

    }
}

export const getEmployeeClients = async (req, res, next) => {
    try {
        let allClients = await User.find({ role: 'client' })
        const employeeLeads = await Lead.find({ allocatedTo: { $in: req.user?._id }, isArchived: false })

        // Filter clients based on the condition
        allClients = allClients.filter((client) => {
            return employeeLeads.findIndex(lead => lead.clientPhone.toString() === client.phone.toString()) !== -1
        });

        res.status(200).json({ result: allClients, message: 'clients fetched successfully', success: true });
    } catch (err) {
        next(createError(500, err.message));
    }
};

export const getEmployees = async (req, res, next) => {
    try {

        const findedEmployees = await User.find({ role: 'employee' })
        res.status(200).json({ result: findedEmployees, message: 'employees fetched seccessfully', success: true })

    } catch (err) {
        next(createError(500, err.message))
    }
}

export const createClient = async (req, res) => {
    try {
        const { error, value } = clientSchema.validate(req.body)
        if (error) {
            return res.status(400).json({ success: false, errors: error.details[0].message })
        }

        const existingUser = await User.findOne({ email: value.email })
        if (existingUser) {
            return res.status(409).json({ success: false, message: 'Client with this email already exists' })
        }

        const newClient = await User.create({ ...value, role: 'client' })
        res.status(201).json({ success: true, data: newClient })

    } catch (err) {
        res.status(500).json({ success: false, message: err.message })
    }
}
export const createEmployee = async (req, res) => {
    try {
        const { error, value } = employeeSchema.validate(req.body)
        if (error) {
            return res.status(400).json({ success: false, errors: error.details[0].message })
        }

        const existingUser = await User.findOne({ email: value.email })
        if (existingUser) {
            return res.status(409).json({ success: false, message: 'Employee already exists' })
        }

        const newEmployee = await User.create({ ...value, userType: 'employee' })
        res.status(201).json({ success: true, data: newEmployee })

    } catch (err) {
        res.status(500).json({ success: false, message: err.message })
    }
}

export const updateUser = async (req, res) => {
    try {
        const { id } = req.params
        let updateData = { ...req.body }

        // Strip out protected fields
        delete updateData.role
        delete updateData.password
        delete updateData.userType
        delete updateData.__v

        // Validate that at least one valid field is provided
        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({ success: false, message: 'No valid fields provided for update' })
        }

        // Validate email format if being updated
        if (updateData.email) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
            if (!emailRegex.test(updateData.email)) {
                return res.status(400).json({ success: false, message: 'Invalid email format' })
            }
        }

        // Validate phone format if being updated
        if (updateData.phone) {
            const phoneRegex = /^\d{10,}$/
            if (!phoneRegex.test(String(updateData.phone))) {
                return res.status(400).json({ success: false, message: 'Phone must contain only digits and be at least 10 characters' })
            }
        }

        const updatedUser = await User.findByIdAndUpdate(id, updateData, { new: true, runValidators: true }).select('-password')
        if (!updatedUser) {
            return res.status(404).json({ success: false, message: 'User not found' })
        }

        res.status(200).json({ success: true, data: updatedUser })

    } catch (err) {
        res.status(500).json({ success: false, message: err.message })
    }
}

export const updateRole = async (req, res, next) => {
    try {

        const { userId } = req.params
        const { role } = req.body

        const findedUser = await User.findById(userId)
        if (!findedUser) return next(createError(401, 'User not exist'))

        const updatedUser = await User.findByIdAndUpdate(userId, { role }, { new: true })
        res.status(200).json({ reuslt: updatedUser, message: 'Role updated successfully', success: true })

    } catch (err) {
        next(createError(500, err.message))
    }
}

export const deleteUser = async (req, res, next) => {
    try {
        const { userId } = req.params
        const findedUser = await User.findById(userId)
        if (!findedUser) return next(createError(400, 'User not exist'))

        const deletedUser = await User.findByIdAndDelete(userId)
        res.status(200).json({ result: deletedUser, message: 'User deleted successfully', success: true })

    } catch (err) {
        next(createError(500, err.message))
    }
}

export const deleteWholeCollection = async (req, res, next) => {
    try {

        const result = await User.deleteMany()
        res.status(200).json({ result, message: 'User collection deleted successfully', success: true })

    } catch (err) {
        next(createError(500, err.message))
    }
}
