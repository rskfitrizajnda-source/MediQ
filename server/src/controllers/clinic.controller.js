const prisma = require('../lib/prisma');
const { getDayRange } = require('../lib/prisma');

async function getPolyclinics(req, res, next) {
  try {
    const polyclinics = await prisma.polyclinic.findMany({
      include: {
        doctors: {
          where: { isActive: true },
          include: { user: { select: { name: true, email: true } } },
        },
      },
      orderBy: { code: 'asc' },
    });
    res.json({ success: true, data: polyclinics });
  } catch (error) {
    next(error);
  }
}

async function getAdminOverview(req, res, next) {
  try {
    const todayRange = getDayRange();
    const [polyclinics, todayQueues] = await Promise.all([
      prisma.polyclinic.findMany({ orderBy: { code: 'asc' } }),
      prisma.queue.findMany({
        where: { queueDate: todayRange, status: { not: 'CANCELLED' } },
        select: { polyclinicId: true, status: true },
      }),
    ]);

    const countBy = (statuses) => todayQueues.filter((q) => statuses.includes(q.status)).length;

    const polyclinicStats = polyclinics.map((p) => {
      const list = todayQueues.filter((q) => q.polyclinicId === p.id);
      return {
        id: p.id,
        name: p.name,
        code: p.code,
        color: p.color,
        total: list.length,
        waiting: list.filter((q) => ['CHECKED_IN', 'PENDING'].includes(q.status)).length,
        inProgress: list.filter((q) => ['CALLING', 'IN_CONSULTATION'].includes(q.status)).length,
        completed: list.filter((q) => q.status === 'COMPLETED').length,
      };
    });

    res.json({
      success: true,
      stats: {
        totalPatientsToday: todayQueues.length,
        checkedInCount: countBy(['CHECKED_IN']),
        inProgressCount: countBy(['CALLING', 'IN_CONSULTATION']),
        completedCount: countBy(['COMPLETED']),
        pendingCount: countBy(['PENDING']),
      },
      polyclinicStats,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { getPolyclinics, getAdminOverview };
