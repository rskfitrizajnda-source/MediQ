const prisma = require('../lib/prisma');
const { getDayRange } = require('../lib/prisma');

class EtaService {
  /** Hitung rata-rata durasi konsultasi aktual dokter hari ini (dalam menit). */
  async getDoctorAverageDuration(doctorId, fallbackMinutes = 12) {
    const todayRange = getDayRange();
    const completed = await prisma.queue.findMany({
      where: {
        doctorId,
        queueDate: todayRange,
        status: 'COMPLETED',
        startTime: { not: null },
        endTime: { not: null },
      },
      select: { startTime: true, endTime: true },
      take: 10,
      orderBy: { endTime: 'desc' },
    });

    if (completed.length === 0) return fallbackMinutes;

    const totalMinutes = completed.reduce((sum, q) => {
      const mins = Math.round((new Date(q.endTime) - new Date(q.startTime)) / 60000);
      return sum + Math.max(3, mins);
    }, 0);

    return Math.min(Math.max(Math.round(totalMinutes / completed.length), 5), 45);
  }

  /** Hitung Dynamic ETA untuk satu antrean. */
  async calculateQueueEta(queueId) {
    const target = await prisma.queue.findUnique({
      where: { id: queueId },
      include: { doctor: true },
    });
    if (!target) throw new Error('Data antrean tidak ditemukan');

    if (['IN_CONSULTATION', 'CALLING'].includes(target.status)) {
      return {
        estimatedMinutes: 0,
        estimatedTime: new Date(),
        patientsAhead: 0,
        currentServingTicket: target.ticketNumber,
      };
    }

    if (['COMPLETED', 'CANCELLED', 'SKIPPED'].includes(target.status)) {
      return {
        estimatedMinutes: 0,
        estimatedTime: target.endTime || new Date(),
        patientsAhead: 0,
        currentServingTicket: null,
      };
    }

    const dayRange = getDayRange(target.queueDate);
    const avgMinutes = await this.getDoctorAverageDuration(
      target.doctorId,
      target.doctor.avgConsultationMinutes || 12
    );

    const [activeServing, aheadQueues] = await Promise.all([
      prisma.queue.findMany({
        where: {
          doctorId: target.doctorId,
          queueDate: dayRange,
          status: { in: ['IN_CONSULTATION', 'CALLING'] },
        },
        orderBy: { calledTime: 'desc' },
      }),
      prisma.queue.findMany({
        where: {
          doctorId: target.doctorId,
          queueDate: dayRange,
          sequenceNumber: { lt: target.sequenceNumber },
          status: { in: ['CHECKED_IN', 'CALLING'] },
        },
        select: { id: true },
      }),
    ]);

    const currentInConsult = activeServing.find((q) => q.status === 'IN_CONSULTATION');
    const calling = activeServing.find((q) => q.status === 'CALLING');
    const currentServingTicket = currentInConsult?.ticketNumber || calling?.ticketNumber || null;

    let remainingMinutes = 0;
    if (currentInConsult?.startTime) {
      const elapsed = Math.floor((Date.now() - new Date(currentInConsult.startTime)) / 60000);
      remainingMinutes = elapsed < avgMinutes ? avgMinutes - elapsed : 2;
    }

    const totalEstimatedMinutes = remainingMinutes + aheadQueues.length * avgMinutes;

    return {
      estimatedMinutes: Math.max(totalEstimatedMinutes, 1),
      estimatedTime: new Date(Date.now() + totalEstimatedMinutes * 60000),
      patientsAhead: aheadQueues.length + (currentInConsult ? 1 : 0),
      currentServingTicket,
      avgConsultationDuration: avgMinutes,
    };
  }

  /** Perbarui estimasi waktu untuk semua antrean aktif milik dokter hari ini. */
  async updateDoctorQueuesEta(doctorId) {
    const activeQueues = await prisma.queue.findMany({
      where: {
        doctorId,
        queueDate: getDayRange(),
        status: { in: ['PENDING', 'CHECKED_IN'] },
      },
      select: { id: true },
      orderBy: { sequenceNumber: 'asc' },
    });

    for (const q of activeQueues) {
      const eta = await this.calculateQueueEta(q.id);
      await prisma.queue.update({
        where: { id: q.id },
        data: { estimatedTime: eta.estimatedTime },
      });
    }
  }
}

module.exports = new EtaService();
