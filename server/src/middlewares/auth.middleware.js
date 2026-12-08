const jwt = require('jsonwebtoken');
const prisma = require('../lib/prisma');

const JWT_SECRET = process.env.JWT_SECRET || 'mediq_super_secret_jwt_key_2026_clinic_secure';

async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Token otentikasi tidak disediakan.' });
    }

    const decoded = jwt.verify(authHeader.split(' ')[1], JWT_SECRET);
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      include: { doctor: { include: { polyclinic: true } } },
    });

    if (!user) {
      return res.status(401).json({ success: false, message: 'Pengguna tidak ditemukan.' });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Token tidak valid atau kedaluwarsa.' });
  }
}

function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Tidak terotentikasi.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Peran '${req.user.role}' tidak memiliki izin untuk tindakan ini.`,
      });
    }
    next();
  };
}

module.exports = { authenticate, authorize };
