const prisma = require('../lib/prisma');
const { getDayRange } = require('../lib/prisma');

/** Corpus pelatihan triase klinik Bahasa Indonesia untuk Multinomial Naive Bayes. */
const TRAINING_CORPUS = {
  A: [
    'demam tinggi menggigil batuk pilek flu bersin sakit tenggorokan radang',
    'pusing sakit kepala migrain vertigo lemas meriang masuk angin',
    'luka ringan lecet memar kontrol jahitan cek tensi tekanan darah checkup rutin',
    'mual muntah diare sakit perut maag kembung asam lambung tifus',
    'alergi gatal ruam kulit mata merah iritasi telinga berdenging',
  ],
  B: [
    'sakit gigi berlubang geraham ngilu cenat cenut nyeri mengunyah',
    'gusi bengkak berdarah sariawan bau mulut karang gigi scaling plak',
    'cabut gigi tambal gigi gigi bungsu miring bengkak pipi rahang nyeri',
    'karies gigi sensitif ngilu dingin panas abses gigi',
  ],
  C: [
    'anak balita bayi demam rewel batuk pilek anak susah makan',
    'imunisasi vaksin anak tumbuh kembang berat badan kurang tinggi badan',
    'diare anak muntah anak ruam popok campak cacar anak kejang demam',
    'bayi kuning batuk berdahak anak sesak napas anak menangis terus',
  ],
  D: [
    'diabetes gula darah tinggi kencing manis kesemutan luka tidak sembuh',
    'hipertensi darah tinggi jantung berdebar nyeri dada sesak napas asma',
    'kolesterol asam urat nyeri sendi rematik ginjal liver hepatitis',
    'nyeri ulu hati kronis lambung gerd berat badan turun drastis tiroid',
  ],
};

const EMERGENCY_KEYWORDS = [
  'sesak napas', 'nyeri dada', 'pingsan', 'tidak sadarkan diri',
  'kejang', 'pendarahan hebat', 'muntah darah', 'stroke', 'lumpuh',
];

const MODERATE_KEYWORDS = [
  'demam tinggi', 'bengkak', 'muntah terus', 'diare', 'infeksi', 'berdarah', 'nyeri hebat',
];

const POLY_LABELS = {
  A: 'Poli Umum',
  B: 'Poli Gigi & Mulut',
  C: 'Poli Anak & Tumbuh Kembang',
  D: 'Poli Penyakit Dalam',
};

function tokenize(text) {
  return (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);
}

/** In-memory Multinomial Naive Bayes Classifier dengan Laplace Smoothing. */
function buildNaiveBayesModel() {
  const vocab = new Set();
  const classTokenCounts = {};
  const classTotals = {};

  for (const [code, docs] of Object.entries(TRAINING_CORPUS)) {
    classTokenCounts[code] = {};
    classTotals[code] = 0;
    for (const doc of docs) {
      for (const token of tokenize(doc)) {
        vocab.add(token);
        classTokenCounts[code][token] = (classTokenCounts[code][token] || 0) + 1;
        classTotals[code] += 1;
      }
    }
  }

  return { vocab, classTokenCounts, classTotals, vocabSize: vocab.size };
}

const ML_MODEL = buildNaiveBayesModel();

function classifySymptomsML(complaint, age) {
  const normalized = (complaint || '').toLowerCase();
  const tokens = tokenize(normalized);
  const scores = {};

  for (const code of Object.keys(TRAINING_CORPUS)) {
    let logProb = Math.log(1 / Object.keys(TRAINING_CORPUS).length);
    for (const token of tokens) {
      const count = ML_MODEL.classTokenCounts[code][token] || 0;
      logProb += Math.log((count + 1) / (ML_MODEL.classTotals[code] + ML_MODEL.vocabSize));
    }
    // Prior ringan jika usia pasien anak (< 14 tahun)
    if (code === 'C' && age && Number(age) > 0 && Number(age) <= 13) {
      logProb += 1.4;
    }
    scores[code] = logProb;
  }

  // Softmax probabilities
  const maxLog = Math.max(...Object.values(scores));
  const expScores = Object.fromEntries(
    Object.entries(scores).map(([code, val]) => [code, Math.exp(val - maxLog)])
  );
  const sumExp = Object.values(expScores).reduce((a, b) => a + b, 0);

  let bestCode = 'A';
  let bestProb = 0;
  for (const [code, val] of Object.entries(expScores)) {
    const prob = val / sumExp;
    if (prob > bestProb) {
      bestProb = prob;
      bestCode = code;
    }
  }

  const matchedKeywords = [...new Set(tokens.filter((t) => ML_MODEL.classTokenCounts[bestCode][t]))];

  let urgency = 'NORMAL';
  if (EMERGENCY_KEYWORDS.some((kw) => normalized.includes(kw))) urgency = 'DARURAT';
  else if (MODERATE_KEYWORDS.some((kw) => normalized.includes(kw))) urgency = 'SEDANG';

  const baseDuration = { A: 10, B: 20, C: 15, D: 18 }[bestCode] || 12;
  const predictedDurationMinutes = baseDuration + (urgency === 'DARURAT' ? 8 : urgency === 'SEDANG' ? 3 : 0);

  return {
    model: 'Multinomial-NaiveBayes-TF-v1',
    predictedPolyclinicCode: bestCode,
    predictedPolyclinicName: POLY_LABELS[bestCode],
    confidence: Math.round(bestProb * 100),
    urgency,
    predictedDurationMinutes,
    matchedKeywords: matchedKeywords.slice(0, 6),
  };
}

function buildFallbackAiInsight({ mode, complaint, ml, patientName }) {
  const isEmergency = ml.urgency === 'DARURAT';
  const polyName = ml.recommendedPolyclinicName || ml.predictedPolyclinicName;

  if (mode === 'doctor') {
    return {
      provider: 'mediq-ml-engine',
      aiEnhanced: false,
      summary: `Triase ML untuk ${patientName || 'pasien'} menunjukkan kategori ${polyName} (keyakinan ${ml.confidence}%, urgensi ${ml.urgency}). Keluhan utama: "${complaint}".`,
      recommendations: [
        'Verifikasi tanda vital (suhu, tekanan darah, nadi, saturasi SpO2).',
        `Fokus pemeriksaan pada area terkait ${polyName.toLowerCase()}.`,
        isEmergency ? 'Prioritaskan stabilisasi awal atau rujuk IGD bila kondisi memburuk.' : 'Evaluasi riwayat alergi dan pengobatan sebelumnya.',
      ],
      doctorQuestions: [
        'Sudah berapa hari keluhan dirasakan dan apakah memberat di waktu tertentu?',
        'Apakah sudah mengonsumsi obat pereda gejala sebelum datang ke klinik?',
        'Apakah memiliki riwayat alergi obat atau penyakit penyerta (hipertensi/diabetes)?',
      ],
      redFlags: isEmergency
        ? ['Gejala mengarah ke kondisi DARURAT — lakukan pemeriksaan segera!']
        : ['Waspadai bila keluhan disertai demam >39°C, sesak napas, atau nyeri dada.'],
      suggestedNote: `Keluhan: ${complaint}. Triase: ${polyName} (${ml.urgency}). Anjuran evaluasi tanda vital & terapi simtomatik sesuai pemeriksaan fisik.`,
    };
  }

  return {
    provider: 'mediq-ml-engine',
    aiEnhanced: false,
    summary: isEmergency
      ? `Perhatian: Keluhan Anda mengandung indikasi urgensi tinggi (${ml.urgency}). Segera beri tahu petugas resepsionis atau langsung menuju IGD terdekat.`
      : `Berdasarkan analisis gejala, keluhan Anda paling sesuai ditangani di ${polyName} (tingkat kecocokan ${ml.confidence}%).`,
    recommendations: [
      `Pilih ${polyName} saat melakukan booking antrean.`,
      'Siapkan KTP/NIK dan daftar obat yang sedang dikonsumsi.',
      'Datang 10–15 menit lebih awal untuk scan QR check-in di resepsionis.',
    ],
    redFlags: isEmergency
      ? ['Segera menuju unit gawat darurat / hubungi petugas klinik saat tiba.']
      : ['Segera periksa lebih cepat jika muncul sesak napas, pingsan, atau demam sangat tinggi.'],
    doctorQuestions: [],
    suggestedNote: '',
  };
}

async function callExternalAiApi({ mode, complaint, ml, patientName }) {
  const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
  const openaiKey = (process.env.OPENAI_API_KEY || '').trim();
  if (!geminiKey && !openaiKey) return null;

  const prompt = [
    'Anda adalah asisten triase klinis Klinik MediQ. Jawab HANYA dalam JSON valid tanpa markdown.',
    `Mode: ${mode === 'doctor' ? 'DOKTER (ringkasan klinis profesional)' : 'PASIEN (bahasa ramah dan mudah dipahami)'}.`,
    `Pasien: ${patientName || 'Pasien'}. Keluhan: "${complaint}".`,
    `Prediksi ML: Poli="${ml.recommendedPolyclinicName || ml.predictedPolyclinicName}", Confidence=${ml.confidence}%, Urgensi=${ml.urgency}, EstimasiDurasi=${ml.predictedDurationMinutes} menit.`,
    'Format JSON wajib: {"summary":"string","recommendations":["string"],"redFlags":["string"],"doctorQuestions":["string"],"suggestedNote":"string"}',
  ].join('\n');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    let rawText = '';
    let provider = '';

    if (geminiKey) {
      provider = 'gemini-2.5-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.3 },
        }),
      });
      if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
      const json = await res.json();
      rawText = json.candidates?.[0]?.content?.parts?.[0]?.text || '';
    } else {
      const model = process.env.AI_MODEL || 'gpt-4o-mini';
      const apiUrl = process.env.AI_API_URL || 'https://api.openai.com/v1/chat/completions';
      provider = model;
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openaiKey}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          temperature: 0.3,
          response_format: { type: 'json_object' },
          messages: [{ role: 'user', content: prompt }],
        }),
      });
      if (!res.ok) throw new Error(`OpenAI HTTP ${res.status}`);
      const json = await res.json();
      rawText = json.choices?.[0]?.message?.content || '';
    }

    const parsed = JSON.parse(rawText.replace(/```json|```/g, '').trim());
    return {
      provider,
      aiEnhanced: true,
      summary: parsed.summary || '',
      recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
      redFlags: Array.isArray(parsed.redFlags) ? parsed.redFlags : [],
      doctorQuestions: Array.isArray(parsed.doctorQuestions) ? parsed.doctorQuestions : [],
      suggestedNote: parsed.suggestedNote || '',
    };
  } catch (err) {
    console.warn('[AI Triage] Fallback ke ML engine:', err.message);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function analyzeTriage({ complaint, age, mode = 'patient', patientName }) {
  const ml = classifySymptomsML(complaint, age);

  // Cocokkan hasil klasifikasi ML dengan data poliklinik, dokter aktif, dan antrean riil hari ini
  try {
    const [polyclinics, waitingQueues] = await Promise.all([
      prisma.polyclinic.findMany({
        include: {
          doctors: {
            where: { isActive: true },
            include: { user: { select: { name: true } } },
          },
        },
      }),
      prisma.queue.findMany({
        where: {
          queueDate: getDayRange(),
          status: { in: ['PENDING', 'CHECKED_IN', 'CALLING', 'IN_CONSULTATION'] },
        },
        select: { polyclinicId: true, doctorId: true },
      }),
    ]);

    const matchedPoly =
      polyclinics.find((p) => p.code === ml.predictedPolyclinicCode) || polyclinics[0];

    if (matchedPoly) {
      ml.recommendedPolyclinicId = matchedPoly.id;
      ml.recommendedPolyclinicName = matchedPoly.name;

      // Pilih dokter aktif dengan antrean paling sedikit
      const doctors = matchedPoly.doctors || [];
      if (doctors.length > 0) {
        const bestDoc = [...doctors].sort((a, b) => {
          const countA = waitingQueues.filter((q) => q.doctorId === a.id).length;
          const countB = waitingQueues.filter((q) => q.doctorId === b.id).length;
          return countA - countB;
        })[0];
        ml.recommendedDoctorId = bestDoc.id;
        ml.recommendedDoctorName = bestDoc.user?.name || 'Dokter Jaga';
      }

      const polyWaiting = waitingQueues.filter((q) => q.polyclinicId === matchedPoly.id).length;
      ml.currentWaitingCount = polyWaiting;
      ml.estimatedWaitMinutes = Math.max(polyWaiting * ml.predictedDurationMinutes, 5);
    }
  } catch (err) {
    console.warn('[AI Triage] Database context skipped:', err.message);
  }

  const externalAi = await callExternalAiApi({ mode, complaint, ml, patientName });
  const ai = externalAi || buildFallbackAiInsight({ mode, complaint, ml, patientName });

  return { ml, ai };
}

module.exports = { analyzeTriage };
