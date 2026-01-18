const mongoose = require('mongoose');
const Credit = require('../../model/credit/credit'); // Adjust path
const DAY_MS = 24 * 60 * 60 * 1000;

const getCreditData = async ({ creditType, fetchAll = false, session = null } = {}) => {
  try {
    let query = { isDeleted: false };

    if (!fetchAll && creditType) {
      query.creditType = creditType;
    }
    const creditDocs = await Credit.find(query).session(session);
    // Apply decay for volume credits
    const now = new Date();
    for (const creditDoc of creditDocs) {
      if (creditDoc.creditType === 'volume') {
        if (now > creditDoc.expiryDate) {
          creditDoc.credits = 0;
        } else {
          const daysPassed = Math.floor((now - creditDoc.lastDecayDate) / DAY_MS);
          if (daysPassed > 0) {
            const decay = creditDoc.dailyDecay * daysPassed;
            creditDoc.credits = Math.max(0, creditDoc.credits - decay);
            creditDoc.lastDecayDate = new Date(creditDoc.lastDecayDate.getTime() + daysPassed * DAY_MS);
            await creditDoc.save({ session });
          }
        }
      }
    }

    // Format credit data
    const creditStatus = creditDocs.map(doc => ({
      creditType: doc.creditType,
      balance: doc.credits,
      initialCredits: doc.initialCredits,
      bonusPercentage: doc.bonusPercentage,
      inrValue: doc.inrValue,
      examAssignCount: doc.examAssignCount,
      creditId: doc._id,
      ...(doc.creditType === 'volume' && {
        startDate: doc.startDate,
        expiryDate: doc.expiryDate,
        dailyDecay: doc.dailyDecay
      })
    }));

    return fetchAll ? creditStatus : creditStatus[0] || null;
  } catch (err) {
    throw new Error(`Failed to fetch credit data: ${err.message}`);
  }
};

module.exports = { getCreditData };