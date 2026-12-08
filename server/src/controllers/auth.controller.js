const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const prisma = require('../lib/prisma');

const JWT_SECRET = process.env.JWT_SECRET || 'mediq_super_secret_jwt_key_2026_clinic_secure';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

function issueAuthResponse(res, user, message = 'Login berhasil.') {
  const token = jwt.sign({ id: user.id, role: user.role, email: user.email }, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  });
  const { password: _, ...userData } = user;
  return res.json({ success: true, message, token, user: userData });
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email dan kata sandi wajib diisi.' });
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      include: { doctor: { include: { polyclinic: true } } },
    });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ success: false, message: 'Email atau kata sandi tidak sesuai.' });
    }

    return issueAuthResponse(res, user);
  } catch (error) {
    next(error);
  }
}

/** Verifikasi token Supabase Auth (Google OAuth) lalu terbitkan sesi JWT MediQ. */
async function googleLogin(req, res, next) {
  try {
    const { accessToken } = req.body;
    if (!accessToken) {
      return res.status(400).json({ success: false, message: 'Token Google/Supabase tidak disediakan.' });
    }

    const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim().replace(/\/$/, '');
    const supabaseKey = (
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.SUPABASE_ANON_KEY ||
      process.env.VITE_SUPABASE_ANON_KEY ||
      ''
    ).trim();

    if (!supabaseUrl || !supabaseKey) {
      return res.status(503).json({
        success: false,
        message: 'Supabase Auth belum dikonfigurasi di server (isi SUPABASE_URL dan SUPABASE_ANON_KEY).',
      });
    }

    const verifyRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        apikey: supabaseKey,
      },
    });

    if (!verifyRes.ok) {
      return res.status(401).json({ success: false, message: 'Sesi Google Login tidak valid atau sudah kedaluwarsa.' });
    }

    const supaUser = await verifyRes.json();
    const email = supaUser.email?.toLowerCase().trim();
    if (!email) {
      return res.status(400).json({ success: false, message: 'Akun Google tidak memiliki alamat email terverifikasi.' });
    }

    const displayName =
      supaUser.user_metadata?.full_name ||
      supaUser.user_metadata?.name ||
      email.split('@')[0];

    let user = await prisma.user.findUnique({
      where: { email },
      include: { doctor: { include: { polyclinic: true } } },
    });

    if (!user) {
      const randomPassword = await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 10);
      user = await prisma.user.create({
        data: {
          name: displayName,
          email,
          password: randomPassword,
          role: 'PATIENT',
        },
        include: { doctor: { include: { polyclinic: true } } },
      });
    }

    return issueAuthResponse(res, user, 'Login dengan Google berhasil.');
  } catch (error) {
    next(error);
  }
}

function me(req, res) {
  const { password, ...userData } = req.user;
  res.json({ success: true, user: userData });
}

module.exports = { login, googleLogin, me };
