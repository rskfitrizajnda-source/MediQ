const { PrismaClient } = require('@prisma/client');

const prisma = global.prisma || new PrismaClient({
  log: process.env.NODE_ENV === 'production' ? ['error'] : ['error', 'warn'],
});

if (process.env.NODE_ENV !== 'production') {
  global.prisma = prisma;
}

/** Mengembalikan rentang awal dan akhir hari untuk query tanggal Prisma. */
function getDayRange(date = new Date()) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { gte: start, lt: end };
}

/** Relasi standar yang selalu disertakan pada response antrean. */
const QUEUE_INCLUDE = {
  patient: true,
  doctor: {
    include: {
      user: { select: { name: true, email: true } },
      polyclinic: true,
    },
  },
  polyclinic: true,
};

module.exports = prisma;
module.exports.getDayRange = getDayRange;
module.exports.QUEUE_INCLUDE = QUEUE_INCLUDE;
