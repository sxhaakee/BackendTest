import express from 'express'
import { getUsers, getUser, getEmployeeClients,filterUser, createClient, createEmployee, updateRole, deleteUser, getClients, getEmployees, deleteWholeCollection, updateUser } from '../controllers/user.js'
import { verifyManager, verifyEmployee, verifyToken, verifySuperAdmin } from '../middleware/auth.js'
import verifyIsSameUser from '../middleware/verifyIsSameUser.js'
import { createError } from '../utils/error.js'

const router = express.Router()


// GET
router.get('/get/all', verifyToken, verifyManager, getUsers)
router.get('/get/single/:userId', verifyToken, getUser)
router.get('/get/clients', verifyToken, verifyEmployee, getClients)
router.get('/get/clients/employee', verifyToken, verifyEmployee, getEmployeeClients)
router.get('/get/employees', verifyToken, verifyEmployee, getEmployees)
router.get('/filter', verifyToken, verifyEmployee, filterUser)
router.get('/:id', verifyToken, verifyIsSameUser, getUser)

// POST 
router.post('/create/client', verifyToken, verifyEmployee, createClient)
router.post('/create/employee', verifyToken, verifyManager, createEmployee)
router.post('/client', verifyToken, createClient)
router.post('/employee', verifyToken, createEmployee)

// PUT
router.put('/update-role/:userId', verifyToken, verifyManager, updateRole)
router.put('/:id', verifyToken, verifyIsSameUser, updateUser)

// DELETE
router.delete('/delete/:userId', verifyToken, verifySuperAdmin, deleteUser)
router.delete('/delete-whole-collection', deleteWholeCollection)

export default router