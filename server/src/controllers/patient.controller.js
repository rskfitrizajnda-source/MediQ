const prisma = require('../lib/prisma');
const { QUEUE_INCLUDE } = require('../lib/prisma');
const queueService = require('../services/queue.service');
const etaService = require('../services/eta.service');
const { emitQueueUpdate } = require('../sockets/queue.socket');

async function bookQueue(req, res, next) {
  try {
    const { nik, name, phone, email, address, gender, birthDate, doctorId, polyclinicId, queueDate, complaint } = req.body;

    if (!nik || !name || !phone || !doctorId || !polyclinicId || !queueDate) {
      return res.status(400).json({
        success: false,
        message: 'NIK, Nama, Nomor HP, Dokter, Poliklinik, dan Tanggal Kunjungan wajib diisi.',
      });
    }
    if (nik.trim().length < 16) {
      return res.status(400).json({ success: false, message: 'Format NIK harus 16 digit.' });
    }

    const result = await queueService.createQueueEntry({
      nik: nik.trim(),
      name: name.trim(),
      phone: phone.trim(),
      email: email?.trim() || null,
      address: address?.trim() || null,
      gender,
      birthDate,
      doctorId,
      polyclinicId,
      queueDate,
      complaint,
    });

    emitQueueUpdate(result.queue, 'NEW_BOOKING');
    res.status(201).json({
      success: true,
      message: 'Booking berhasil! Simpan e-tiket QR Code Anda untuk check-in di klinik.',
      data: result.queue,
      eta: result.eta,
    });
  } catch (error) {
    next(error);
  }
}

async function getTicketByBookingCode(req, res, next) {
  try {
    const queue = await prisma.queue.findUnique({
      where: { bookingCode: req.params.bookingCode.trim() },
      include: QUEUE_INCLUDE,
    });
    if (!queue) {
      return res.status(404).json({ success: false, message: 'Tiket antrean tidak ditemukan.' });
    }

    const eta = await etaService.calculateQueueEta(queue.id);
    res.json({ success: true, data: { ...queue, eta } });
  } catch (error) {
    next(error);
  }
}

async function findPatientHistory(where, notFoundMessage) {
  const patient = await prisma.patient.findUnique({
    where,
    include: {
      queues: {
        include: {
          doctor: { include: { user: { select: { name: true } } } },
          polyclinic: true,
        },
        orderBy: [{ queueDate: 'desc' }, { createdAt: 'desc' }],
        take: 50,
      },
    },
  });
  if (!patient) {
    const err = new Error(notFoundMessage);
    err.statusCode = 404;
    throw err;
  }
  return patient;
}

async function getPatientHistory(req, res, next) {
  try {
    const nik = req.params.nik.trim();
    const patient = await findPatientHistory({ nik }, `Data pasien dengan NIK ${nik} belum terdaftar.`);
    res.json({ success: true, data: patient });
  } catch (error) {
    next(error);
  }
}

async function getPatientHistoryById(req, res, next) {
  try {
    const patient = await findPatientHistory({ id: req.params.id }, 'Pasien tidak ditemukan.');
    res.json({ success: true, data: patient });
  } catch (error) {
    next(error);
  }
}

async function searchPatients(req, res, next) {
  try {
    const query = (req.query.q || '').trim();
    if (query.length < 2) {
      return res.status(400).json({ success: false, message: 'Kata kunci pencarian minimal 2 karakter.' });
    }

    const patients = await prisma.patient.findMany({
      where: {
        OR: [
          { nik: { contains: query } },
          { name: { contains: query, mode: 'insensitive' } },
          { phone: { contains: query } },
        ],
      },
      include: { _count: { select: { queues: true } } },
      take: 20,
      orderBy: { name: 'asc' },
    });

    res.json({ success: true, data: patients });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  bookQueue,
  getTicketByBookingCode,
  getPatientHistory,
  getPatientHistoryById,
  searchPatients,
};
