
module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Only POST requests are allowed."
    });
  }

  try {
    const apiKey = process.env.AI_GATEWAY_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "API key missing. Check Vercel Environment Variables."
      });
    }

    const { messages } = req.body || {};

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        error: "Please send a valid message."
      });
    }

    const response = await fetch(
      "https://ai-gateway.vercel.sh/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: messages.slice(-20)
        })
      }
    );

    const raw = await response.text();

    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      data = { message: raw.slice(0, 1000) };
    }

    if (!response.ok) {
      const detail =
        data.error?.message ||
        data.message ||
        data.error ||
        "Unknown AI Gateway error";

      return res.status(502).json({
        error: `AI Gateway error (${response.status}): ${String(detail).slice(0, 1000)}`
      });
    }

    const reply = data.choices?.[0]?.message?.content;

    if (!reply) {
      return res.status(502).json({
        error: "AI Gateway returned no reply."
      });
    }

    return res.status(200).json({
      reply
    });

  } catch (error) {
    console.error("JARVIS server error:", error.message);

    return res.status(500).json({
      error: "Server error: " + error.message
    });
  }
};

