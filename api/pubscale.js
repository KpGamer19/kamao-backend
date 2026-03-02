const admin = require('firebase-admin');

// 1. Connect to Firebase securely
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      // Fixes formatting issues with the private key
      privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
    })
  });
}

const db = admin.firestore();

// 2. The function that catches PubScale's signal
module.exports = async (req, res) => {
  // PubScale will send these in the URL
  const uid = req.query.uid || req.query.user_id;
  const reward = req.query.reward;

  if (!uid || !reward) {
    return res.status(400).send("Error: Missing User ID or Reward Amount");
  }

  try {
    const rewardAmount = parseInt(reward, 10);
    const userRef = db.collection('users').doc(uid);

    // 3. Add the coins to the user's current balance safely
    await userRef.update({
      coins: admin.firestore.FieldValue.increment(rewardAmount)
    });

    // 4. Tell PubScale "Success" so they don't try again
    return res.status(200).send("OK");
  } catch (error) {
    console.error("Database Error:", error);
    return res.status(500).send("Internal Server Error");
  }
};
