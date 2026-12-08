const express = require('express');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const authController = require('../controllers/auth.controller');
const queueController = require('../controllers/queue.controller');
const patientController = require('../controllers/patient.controller');
const doctorController = require('../controllers/doctor.controller');
const clinicController = require('../controllers/clinic.controller');
const aiController = require('../controllers/ai.controller');

const router = express.Router();

// Auth (Email/Password + Google OAuth via Supabase Auth)
router.post('/auth/login', authController.login);
router.post('/auth/google', authController.googleLogin);
router.get('/auth/me', authenticate, authController.me);

// Machine Learning + AI Triage API (1 endpoint untuk Pasien & Dokter)
router.post('/ai/triage', aiController.triage);

// Clinic
router.get('/clinic/polyclinics', clinicController.getPolyclinics);
router.get('/clinic/overview', authenticate, authorize('ADMIN', 'RECEPTIONIST'), clinicController.getAdminOverview);

// Patient
router.post('/patients/book', patientController.bookQueue);
router.get('/patients/ticket/:bookingCode', patientController.getTicketByBookingCode);
router.get('/patients/history/:nik', patientController.getPatientHistory);
router.get('/patients/search', authenticate, patientController.searchPatients);
router.get('/patients/details/:id', authenticate, patientController.getPatientHistoryById);

// Doctor
router.get('/doctors/queues', authenticate, authorize('DOCTOR', 'ADMIN'), doctorController.getDoctorQueues);
router.get('/doctors/schedule', authenticate, authorize('DOCTOR', 'ADMIN'), doctorController.getDoctorSchedule);
router.put('/doctors/schedule', authenticate, authorize('DOCTOR', 'ADMIN'), doctorController.updateDoctorSchedule);

// Queue
router.get('/queues/display', queueController.getTvDisplayData);
router.get('/queues/track/:code', queueController.trackQueue);
router.get('/queues', authenticate, queueController.getTodayQueues);
router.post('/queues/check-in', authenticate, queueController.checkIn);
router.post('/queues/walk-in', authenticate, queueController.walkInRegister);
router.post('/queues/:queueId/call', authenticate, authorize('DOCTOR', 'ADMIN'), queueController.call);
router.post('/queues/:queueId/recall', authenticate, authorize('DOCTOR', 'ADMIN'), queueController.recall);
router.post('/queues/:queueId/start', authenticate, authorize('DOCTOR', 'ADMIN'), queueController.start);
router.post('/queues/:queueId/finish', authenticate, authorize('DOCTOR', 'ADMIN'), queueController.finish);
router.post('/queues/:queueId/skip', authenticate, authorize('DOCTOR', 'ADMIN'), queueController.skip);

module.exports = router;
