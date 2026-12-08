const prisma = require('../lib/prisma');
const { getDayRange, QUEUE_INCLUDE } = require('../lib/prisma');
const queueService = require('../services/queue.service');
const etaService = require('../services/eta.service');
const { emitQueueCalled, emitQueueUpdate } = require('../sockets/queue.socket');

async function getTodayQueues(req, res, next) {
  try {
    const { polyclinicId, doctorId, status, search } = req.query;
    const where = { queueDate: getDayRange() };

    if (polyclinicId) where.polyclinicId = polyclinicId;
    if (doctorId) where.doctorId = doctorId;
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { ticketNumber: { contains: search, mode: 'insensitive' } },
        { bookingCode: { contains: search, mode: 'insensitive' } },
        { patient: { name: { contains: search, mode: 'insensitive' } } },
        { patient: { nik: { contains: search } } },
      ];
    }

    const queues = await prisma.queue.findMany({
      where,
      include: QUEUE_INCLUDE,
      orderBy: { sequenceNumber: 'asc' },
    });

    res.json({ success: true, count: queues.length, data: queues });
  } catch (error) {
    next(error);
  }
}

async function checkIn(req, res, next) {
  try {
    const { bookingCode } = req.body;
    if (!bookingCode) {
      return res.status(400).json({ success: false, message: 'Kode booking harus disediakan.' });
    }

    const result = await queueService.checkInByBookingCode(bookingCode.trim());
    emitQueueUpdate(result.queue, 'CHECK_IN');
    res.json({
      success: true,
      alreadyCheckedIn: result.alreadyCheckedIn,
      message: result.message,
      data: result.queue,
    });
  } catch (error) {
    next(error);
  }
}

async function handleCall(req, res, next, isRecall = false) {
  try {
    const queue = await queueService.callPatient(req.params.queueId);
    emitQueueCalled(queue);
    emitQueueUpdate(queue, isRecall ? 'RECALL' : 'CALL');
    res.json({
      success: true,
      message: isRecall
        ? `Panggilan ulang untuk nomor ${queue.ticketNumber} berhasil disiarkan.`
        : `Pasien ${queue.patient.name} (${queue.ticketNumber}) berhasil dipanggil.`,
      data: queue,
    });
  } catch (error) {
    next(error);
  }
}

async function start(req, res, next) {
  try {
    const queue = await queueService.updateQueueStatus(req.params.queueId, {
      status: 'IN_CONSULTATION',
      startTime: new Date(),
    });
    emitQueueUpdate(queue, 'START_CONSULTATION');
    res.json({ success: true, message: `Pemeriksaan untuk ${queue.patient.name} dimulai.`, data: queue });
  } catch (error) {
    next(error);
  }
}

async function finish(req, res, next) {
  try {
    const { diagnosisNotes } = req.body;
    const queue = await queueService.updateQueueStatus(req.params.queueId, {
      status: 'COMPLETED',
      endTime: new Date(),
      ...(diagnosisNotes ? { diagnosisNotes } : {}),
    });
    emitQueueUpdate(queue, 'FINISH_CONSULTATION');
    res.json({ success: true, message: `Pemeriksaan selesai untuk ${queue.patient.name}.`, data: queue });
  } catch (error) {
    next(error);
  }
}

async function skip(req, res, next) {
  try {
    const queue = await queueService.updateQueueStatus(req.params.queueId, {
      status: 'SKIPPED',
      endTime: new Date(),
    });
    emitQueueUpdate(queue, 'SKIP');
    res.json({ success: true, message: `Antrean ${queue.ticketNumber} telah dilewati.`, data: queue });
  } catch (error) {
    next(error);
  }
}

async function walkInRegister(req, res, next) {
  try {
    const { nik, name, phone, email, address, gender, doctorId, polyclinicId, complaint } = req.body;
    if (!nik || !name || !phone || !doctorId || !polyclinicId) {
      return res.status(400).json({
        success: false,
        message: 'NIK, Nama, Nomor Telepon, Dokter, dan Poliklinik wajib diisi.',
      });
    }

    const result = await queueService.createQueueEntry(
      { nik: nik.trim(), name: name.trim(), phone: phone.trim(), email, address, gender, doctorId, polyclinicId, complaint },
      true
    );

    emitQueueUpdate(result.queue, 'NEW_WALK_IN');
    res.status(201).json({
      success: true,
      message: `Pendaftaran walk-in berhasil. Nomor tiket: ${result.queue.ticketNumber}`,
      data: result.queue,
      eta: result.eta,
    });
  } catch (error) {
    next(error);
  }
}

async function getTvDisplayData(req, res, next) {
  try {
    const data = await queueService.getLiveTvDisplayData();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

async function trackQueue(req, res, next) {
  try {
    const code = (req.params.code || '').toUpperCase().trim();
    if (!code) {
      return res.status(400).json({ success: false, message: 'Kode tiket atau kode booking harus diisi.' });
    }

    const queue = await prisma.queue.findFirst({
      where: { OR: [{ bookingCode: code }, { ticketNumber: code }] },
      include: QUEUE_INCLUDE,
    });
    if (!queue) {
      return res.status(404).json({ success: false, message: `Antrean dengan kode "${code}" tidak ditemukan.` });
    }

    const eta = await etaService.calculateQueueEta(queue.id);
    res.json({ success: true, data: { ...queue, eta } });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getTodayQueues,
  checkIn,
  call: (req, res, next) => handleCall(req, res, next, false),
  recall: (req, res, next) => handleCall(req, res, next, true),
  start,
  finish,
  skip,
  walkInRegister,
  getTvDisplayData,
  trackQueue,
};
