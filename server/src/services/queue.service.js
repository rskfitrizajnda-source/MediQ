const prisma = require('../lib/prisma');
const { getDayRange, QUEUE_INCLUDE } = require('../lib/prisma');
const etaService = require('./eta.service');

class QueueService {
  generateBookingCode() {
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `MED-${dateStr}-${rand}`;
  }

  async upsertPatient({ nik, name, phone, email, address, gender, birthDate }) {
    const existing = await prisma.patient.findUnique({ where: { nik } });
    if (!existing) {
      return prisma.patient.create({
        data: {
          nik,
          name,
          phone,
          email: email || null,
          address: address || null,
          gender: gender || 'L',
          birthDate: birthDate ? new Date(birthDate) : null,
        },
      });
    }

    return prisma.patient.update({
      where: { id: existing.id },
      data: {
        name,
        phone,
        email: email || existing.email,
        address: address || existing.address,
      },
    });
  }

  /** Pendaftaran antrean terpadu untuk booking online dan walk-in resepsionis. */
  async createQueueEntry(payload, isWalkIn = false) {
    const targetDate = isWalkIn ? new Date() : new Date(payload.queueDate);
    targetDate.setHours(0, 0, 0, 0);
    const dayRange = getDayRange(targetDate);

    const doctor = await prisma.doctor.findUnique({
      where: { id: payload.doctorId },
      include: { polyclinic: true, user: { select: { name: true } } },
    });

    if (!doctor || (!isWalkIn && !doctor.isActive)) {
      throw new Error('Dokter yang dipilih tidak aktif atau tidak ditemukan.');
    }

    if (!isWalkIn) {
      const bookedCount = await prisma.queue.count({
        where: { doctorId: doctor.id, queueDate: dayRange, status: { not: 'CANCELLED' } },
      });
      if (bookedCount >= doctor.quotaPerDay) {
        throw new Error(`Kuota dokter ${doctor.user?.name || ''} penuh (Maks: ${doctor.quotaPerDay}).`);
      }
    }

    const patient = await this.upsertPatient(payload);

    if (!isWalkIn) {
      const existing = await prisma.queue.findFirst({
        where: {
          patientId: patient.id,
          polyclinicId: payload.polyclinicId,
          queueDate: dayRange,
          status: { notIn: ['COMPLETED', 'CANCELLED'] },
        },
      });
      if (existing) {
        throw new Error(`Pasien sudah memiliki tiket aktif (${existing.ticketNumber}) di poliklinik ini.`);
      }
    }

    const count = await prisma.queue.count({
      where: { polyclinicId: payload.polyclinicId, queueDate: dayRange },
    });
    const sequenceNumber = count + 1;
    const ticketNumber = `${doctor.polyclinic.code || 'A'}-${String(sequenceNumber).padStart(3, '0')}`;

    const created = await prisma.queue.create({
      data: {
        ticketNumber,
        bookingCode: this.generateBookingCode(),
        sequenceNumber,
        queueDate: targetDate,
        status: isWalkIn ? 'CHECKED_IN' : 'PENDING',
        checkInTime: isWalkIn ? new Date() : null,
        complaint: payload.complaint || (isWalkIn ? 'Walk-in Konsultasi' : 'Pemeriksaan umum'),
        patientId: patient.id,
        doctorId: doctor.id,
        polyclinicId: payload.polyclinicId,
      },
    });

    const eta = await etaService.calculateQueueEta(created.id);
    const queue = await prisma.queue.update({
      where: { id: created.id },
      data: { estimatedTime: eta.estimatedTime },
      include: QUEUE_INCLUDE,
    });

    return { queue, eta };
  }

  async checkInByBookingCode(bookingCode) {
    const queue = await prisma.queue.findUnique({
      where: { bookingCode },
      include: QUEUE_INCLUDE,
    });
    if (!queue) throw new Error(`Kode booking "${bookingCode}" tidak ditemukan.`);

    if (queue.status !== 'PENDING') {
      return {
        alreadyCheckedIn: true,
        message: `Tiket ${queue.ticketNumber} sudah berstatus ${queue.status}.`,
        queue,
      };
    }

    const updated = await prisma.queue.update({
      where: { id: queue.id },
      data: { status: 'CHECKED_IN', checkInTime: new Date() },
      include: QUEUE_INCLUDE,
    });

    await etaService.updateDoctorQueuesEta(queue.doctorId);

    return {
      alreadyCheckedIn: false,
      message: `Check-in berhasil untuk ${queue.patient.name} (${queue.ticketNumber}).`,
      queue: updated,
    };
  }

  async callPatient(queueId) {
    const queue = await prisma.queue.findUnique({ where: { id: queueId } });
    if (!queue) throw new Error('Data antrean tidak ditemukan.');

    return prisma.queue.update({
      where: { id: queueId },
      data: {
        status: 'CALLING',
        callCount: { increment: 1 },
        calledTime: new Date(),
      },
      include: QUEUE_INCLUDE,
    });
  }

  async updateQueueStatus(queueId, data, refreshEta = true) {
    const queue = await prisma.queue.findUnique({ where: { id: queueId } });
    if (!queue) throw new Error('Data antrean tidak ditemukan.');

    const updated = await prisma.queue.update({
      where: { id: queueId },
      data,
      include: QUEUE_INCLUDE,
    });

    if (refreshEta) {
      await etaService.updateDoctorQueuesEta(queue.doctorId);
    }

    return updated;
  }

  /** Data papan antrean seluruh poliklinik untuk Smart TV Display (2 query paralel). */
  async getLiveTvDisplayData() {
    const todayRange = getDayRange();
    const [polyclinics, todayQueues, settings] = await Promise.all([
      prisma.polyclinic.findMany({ orderBy: { code: 'asc' } }),
      prisma.queue.findMany({
        where: { queueDate: todayRange, status: { not: 'CANCELLED' } },
        include: {
          patient: { select: { name: true } },
          doctor: { include: { user: { select: { name: true } } } },
        },
        orderBy: { sequenceNumber: 'asc' },
      }),
      prisma.clinicSetting.findFirst(),
    ]);

    const displayData = polyclinics.map((poly) => {
      const polyQueues = todayQueues.filter((q) => q.polyclinicId === poly.id);
      const activeQueue = polyQueues
        .filter((q) => ['CALLING', 'IN_CONSULTATION'].includes(q.status))
        .sort((a, b) => new Date(b.calledTime || 0) - new Date(a.calledTime || 0))[0];
      const nextQueue = polyQueues.find((q) => q.status === 'CHECKED_IN');

      return {
        polyclinic: {
          id: poly.id,
          name: poly.name,
          code: poly.code,
          color: poly.color,
          description: poly.description,
        },
        currentCalling: activeQueue
          ? {
              ticketNumber: activeQueue.ticketNumber,
              patientName: activeQueue.patient.name,
              doctorName: activeQueue.doctor?.user?.name || 'Dokter Jaga',
              roomNumber: activeQueue.doctor?.roomNumber || 'Ruang Periksa',
              status: activeQueue.status,
              callCount: activeQueue.callCount,
              calledTime: activeQueue.calledTime,
            }
          : null,
        nextTicket: nextQueue ? nextQueue.ticketNumber : '-',
        totalToday: polyQueues.length,
        completedToday: polyQueues.filter((q) => q.status === 'COMPLETED').length,
        waitingCount: polyQueues.filter((q) => ['CHECKED_IN', 'PENDING'].includes(q.status)).length,
      };
    });

    return {
      polyclinics: displayData,
      settings: settings || {
        clinicName: 'Klinik Pratama MediQ',
        runningText: 'Selamat datang di Klinik Pratama MediQ. Antrean berjalan real-time.',
      },
      updatedAt: new Date(),
    };
  }
}

module.exports = new QueueService();
