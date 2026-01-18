const Credit = require('../../model/credit/credit'); // Adjust path
const DAY_MS = 24 * 60 * 60 * 1000;
const { getCreditData } = require('../../controller/credit/creditHelper'); // Adjust path


// Get balance for a specific creditType (query param or default 'credit')
// exports.getBalance = async (req, res) => {
//   try {
//     const creditType = req.query.creditType || 'credit';
//     let creditDoc = await Credit.findOne({ creditType, isDeleted: false });
//     if (!creditDoc) {
//       return res.status(400).json({ error: `No active credit account for type: ${creditType}` });
//     }

//     // Apply decay if volume (same as middleware)
//     if (creditType === 'volume') {
//       const now = new Date();
//       if (now > creditDoc.expiryDate) {
//         creditDoc.credits = 0;
//       } else {
//         const daysPassed = Math.floor((now - creditDoc.lastDecayDate) / DAY_MS);
//         if (daysPassed > 0) {
//           const decay = creditDoc.dailyDecay * daysPassed;
//           creditDoc.credits = Math.max(0, creditDoc.credits - decay);
//           creditDoc.lastDecayDate = new Date(creditDoc.lastDecayDate.getTime() + daysPassed * DAY_MS);
//         }
//       }
//       await creditDoc.save();
//     }

//     res.status(200).json({ 
//       creditType,
//       balance: creditDoc.credits,
//       initialCredits: creditDoc.initialCredits,
//       bonusPercentage: creditDoc.bonusPercentage,
//       examAssignCount: creditDoc.examAssignCount,
//       inrValue: creditDoc.inrValue,
//       ...(creditType === 'volume' && {
//         startDate: creditDoc.startDate,
//         expiryDate: creditDoc.expiryDate,
//         dailyDecay: creditDoc.dailyDecay
//       })
//     });
//   } catch (err) {
//     res.status(500).json({ error: err.message });
//   }
// };


exports.getBalance = async (req, res) => {
  try {
    const creditDatas = await Credit.findOne({ isDeleted: false });
    const creditData = await getCreditData({ creditType:creditDatas.creditType });
    if (!creditData) {
      return res.status(400).json({ error: `No active credit account for type: ${creditType}` });
    }
    res.status(200).json(creditData);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getBalancetoshowcase = async (req, res) => {
  try {

    const creditData = await Credit.find({});
    // console.log("creditData---------------", creditData);

    if (!creditData) {
      return res.status(400).json({ message: `No active credit account for type: ${creditType}` });
    }
    res.status(200).json({data:creditData});
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};



// Add credits for 'credit' or 'free' type (flexible amount, no decay/bonus)
exports.addCredits = async (req, res) => {
  try {
    const { amount, creditType = 'credit' } = req.body;
    if (!amount || amount <= 0) {
      return res.status(400).json({ error: 'Amount must be a positive number' });
    }
    if (creditType === 'volume') {
      return res.status(400).json({ error: 'Use buy-volume endpoint for volume type' });
    }

    const updated = await Credit.findOneAndUpdate(
      { creditType, isDeleted: false },
      { 
        $inc: { credits: amount, initialCredits: amount },
        $setOnInsert: { bonusPercentage: 0, dailyDecay: 0 }
      },
      { upsert: true, new: true }
    );
    res.status(200).json({ 
      creditType: updated.creditType,
      balance: updated.credits 
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Buy volume: Flexible base amount, apply 30% bonus to set effective credits, set up decay (assume 30-day period for simplicity)
exports.buyVolume = async (req, res) => {
  try {
    const { baseAmount } = req.body; // Base credits purchased (e.g., 400 for Rs 20000)
    if (!baseAmount || baseAmount <= 0) {
      return res.status(400).json({ error: 'Base amount must be a positive number' });
    }
    const creditType = 'volume';
    const bonusPercentage = 30;
    const effectiveCredits = baseAmount * (1 + bonusPercentage / 100);
    const now = new Date();
    const expiryDate = new Date(now.getTime() + 30 * DAY_MS); // 30-day period; adjust to end of calendar month if needed
    const totalDays = Math.floor((expiryDate - now) / DAY_MS);
    const dailyDecay = effectiveCredits / totalDays;

    const updated = await Credit.findOneAndUpdate(
      { creditType, isDeleted: false },
      { 
        credits: effectiveCredits,
        initialCredits: effectiveCredits,
        bonusPercentage,
        dailyDecay,
        startDate: now,
        expiryDate,
        lastDecayDate: now,
        examAssignCount: 0, // Reset count on new purchase
        $setOnInsert: { inrValue: 50 } // Reference
      },
      { upsert: true, new: true }
    );
    res.status(200).json({ 
      message: 'Volume purchased successfully',
      creditType: updated.creditType,
      balance: updated.credits,
      bonusPercentage,
      dailyDecay: updated.dailyDecay,
      expiryDate: updated.expiryDate
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};