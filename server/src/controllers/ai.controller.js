const aiTriageService = require('../services/aiTriage.service');

async function triage(req, res, next) {
  try {
    const { complaint, age, mode, patientName } = req.body;
    if (!complaint || complaint.trim().length < 3) {
      return res.status(400).json({
        success: false,
        message: 'Masukkan minimal 3 karakter keluhan pasien untuk dianalisis.',
      });
    }

    const result = await aiTriageService.analyzeTriage({
      complaint: complaint.trim(),
      age,
      mode: mode === 'doctor' ? 'doctor' : 'patient',
      patientName,
    });

    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

module.exports = { triage };
