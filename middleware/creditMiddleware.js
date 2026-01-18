const Credit = require('../model/credit/credit'); // Adjust path

exports.fetchCredit = async (req, res, next) => {
  try {
    const creditType = req.body.creditType || 'credit';
    const creditDoc = await Credit.findOne({ creditType, isDeleted: false });
    if (!creditDoc) {
      return res.status(400).json({ error: `No active credit account found for type: ${creditType}` });
    }
    req.creditId = creditDoc._id;
    req.creditType = creditDoc.creditType;
    req.creditBalance = creditDoc.credits;
    // Determine cost per candidate based on type
    let costPerCandidate;
    if (creditType === 'free') {
      costPerCandidate = 0;
    } else if (creditType === 'volume') {
      costPerCandidate = 1; // Deduct 1 credit per candidate for volume (quota-based)
    } else {
      costPerCandidate = creditDoc.inrValue; // Deduct inrValue (default 50) credits per candidate for credit
    }
    req.costPerCandidate = costPerCandidate;
    next();
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch credits' });
  }
};