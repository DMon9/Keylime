const axios = require("axios");

exports.handler = async (event) => {
  try {
    const { amount, cardNumber, expMonth, expYear, cvv } = JSON.parse(event.body || "{}");
    if (!amount || !cardNumber || !expMonth || !expYear || !cvv) {
      return { statusCode: 400, body: JSON.stringify({ success:false, error:"Missing fields" }) };
    }

    // --- HARD-CODED 10% FEE ---
    const feePercent = 10;
    const fee = (Number(amount) * feePercent) / 100;
    const totalAmount = Number(amount) + fee;

    const API_LOGIN_ID = process.env.PAYKINGS_API_LOGIN_ID;
    const TRANSACTION_KEY = process.env.PAYKINGS_TRANSACTION_KEY;
    const ENDPOINT = (process.env.PAYKINGS_MODE === "sandbox")
      ? "https://apitest.authorize.net/xml/v1/request.api"
      : "https://api2.authorize.net/xml/v1/request.api";

    const payload = {
      createTransactionRequest: {
        merchantAuthentication: {
          name: API_LOGIN_ID,
          transactionKey: TRANSACTION_KEY,
        },
        transactionRequest: {
          transactionType: "authCaptureTransaction",
          amount: totalAmount.toFixed(2),
          payment: {
            creditCard: {
              cardNumber,
              expirationDate: `${expYear}-${expMonth}`,
              cardCode: cvv,
            },
          },
        },
      },
    };

    const { data } = await axios.post(ENDPOINT, payload, {
      headers: { "Content-Type": "application/json" },
      timeout: 15000,
    });

    // Normalize success
    const approved = data?.transactionResponse?.responseCode === "1" ||
                     data?.messages?.resultCode === "Ok";

    return {
      statusCode: 200,
      body: JSON.stringify({
        success: approved,
        feePercent,
        fee: fee.toFixed(2),
        totalAmount: totalAmount.toFixed(2),
        response: data,
      }),
    };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ success:false, error: err.message }) };
  }
};