const Exam = require('../../model/examBuilder/examBuilderModel'); 
const Candidate = require('../../model/candidate/candidateModel'); 

// Helper to normalize exam statuses
const normalizeExamStatus = (raw) => {
  if (!raw) return null;
  const s = String(raw).trim().toLowerCase();

  if (['draft', 'pending', 'queued', 'scheduled'].includes(s)) return 'pending';
  if (['in-progress', 'in progress', 'ongoing', 'running'].includes(s)) return 'in-progress';
  if (['completed', 'done', 'finished'].includes(s)) return 'completed';

  return s; // unknown → stays raw
};

// ------------------ Total Exams ------------------
exports.getTotalExams = async (req, res) => {
  try {
    const agg = await Exam.aggregate([
      { $group: { _id: { $ifNull: ["$status", "undefined"] }, count: { $sum: 1 } } },
      { $project: { _id: 0, status: '$_id', count: 1 } }
    ]);

    const statusCounts = { pending: 0, 'in-progress': 0, completed: 0, others: {} };
    let totalExams = 0;

    for (const row of agg) {
      totalExams += (row.count || 0);
      const normalized = normalizeExamStatus(row.status);
      if (normalized === 'pending') statusCounts.pending += row.count;
      else if (normalized === 'in-progress') statusCounts['in-progress'] += row.count;
      else if (normalized === 'completed') statusCounts.completed += row.count;
      else statusCounts.others[row.status ?? 'undefined'] = row.count;
    }

    return res.status(200).json({
      status: true,
      totalExams,
      breakdown: statusCounts
    });
  } catch (err) {
    console.error('getTotalExams error:', err);
    return res.status(500).json({ status: false, message: 'Server error', error: err.message });
  }
};

// ------------------ Active Candidates ------------------
exports.getActiveCandidates = async (req, res) => {
  try {
    const activeCandidates = await Candidate.countDocuments({ status: 'active' });
    return res.status(200).json({ status: true, activeCandidates });
  } catch (err) {
    console.error('getActiveCandidates error:', err);
    return res.status(500).json({ status: false, message: 'Server error', error: err.message });
  }
};

// ------------------ Total Candidates with status breakdown ------------------
const normalizeCandidateStatus = (raw) => {
  if (!raw) return null;
  const s = String(raw).trim().toLowerCase();

  if (['pending', 'applied', 'new'].includes(s)) return 'pending';
  if (['active', 'enrolled', 'registered'].includes(s)) return 'active';
  if (['completed', 'finished', 'done', 'passed'].includes(s)) return 'completed';

  return s; // unknown → stays raw
};

exports.getTotalCandidates = async (req, res) => {
  try {
    const agg = await Candidate.aggregate([
      { $group: { _id: { $ifNull: ["$status", "undefined"] }, count: { $sum: 1 } } },
      { $project: { _id: 0, status: '$_id', count: 1 } }
    ]);

    const statusCounts = { pending: 0, active: 0, completed: 0, others: {} };
    let totalCandidates = 0;

    for (const row of agg) {
      totalCandidates += (row.count || 0);
      const normalized = normalizeCandidateStatus(row.status);
      if (normalized === 'pending') statusCounts.pending += row.count;
      else if (normalized === 'active') statusCounts.active += row.count;
      else if (normalized === 'completed') statusCounts.completed += row.count;
      else statusCounts.others[row.status ?? 'undefined'] = row.count;
    }

    return res.status(200).json({
      status: true,
      totalCandidates,
      breakdown: statusCounts
    });
  } catch (err) {
    console.error('getTotalCandidates error:', err);
    return res.status(500).json({ status: false, message: 'Server error', error: err.message });
  }
};
