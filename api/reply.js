export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({
      error: "Méthode non autorisée."
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";

  if (!apiKey) {
    return res.status(500).json({
      error: "La clé Gemini n'est pas configurée dans Vercel."
    });
  }

  try {
    const {
      message = "",
      image = null,
      mimeType = null,
      recipient = "Non précisé",
      tones = [],
      intention = ""
    } = req.body || {};

    if (
      typeof message !== "string" ||
      typeof intention !== "string" ||
      (recipient !== null && typeof recipient !== "string")
    ) {
      return res.status(400).json({
        error: "Les champs du message ou de l'intention sont invalides."
      });
    }

    if (!message.trim() && !image) {
      return res.status(400).json({
        error: "Ajoute un message ou une capture d'écran."
      });
    }

    if (
      !Array.isArray(tones) ||
      tones.length < 1 ||
      tones.length > 3 ||
      tones.some(t => typeof t !== "string" || t.length > 40)
    ) {
      return res.status(400).json({
        error: "Choisis entre 1 et 3 tons."
      });
    }

    if (
      image &&
      (
        typeof image !== "string" ||
        !/^image\/(png|jpeg|webp)$/.test(mimeType || "")
      )
    ) {
      return res.status(400).json({
        error: "Format d'image non pris en charge."
      });
    }

    if (image && image.length > 3_200_000) {
      return res.status(413).json({
        error: "Image trop volumineuse. Réduis sa taille puis réessaie."
      });
    }

    const prompt = `Tu es EasyDM, un assistant qui aide à rédiger des réponses respectueuses et authentiques.

Analyse le message fourni sans prétendre connaître avec certitude les pensées ou intentions de son auteur.

Destinataire : ${String(recipient).slice(0, 100)}.
Tons choisis : ${tones.join(", ")}.
Intention : ${intention.slice(0, 500) || "Non précisée"}.
Message saisi : ${message.slice(0, 5000) || "Lis le texte visible dans l'image."}

Si une image est fournie, lis uniquement le texte visible utile à la conversation. Si le texte est illisible, dis-le et ne l'invente pas.

Produis exactement cinq propositions distinctes, naturelles et faciles à modifier.
Évite les manipulations, la pression, les menaces, les insultes et les affirmations non fondées.

Réponds uniquement avec un JSON valide de cette forme :
{"analysis":"...","detectedText":"...","replies":[{"title":"...","text":"...","explanation":"..."}]}
`;

    const parts = [{ text: prompt }];

    if (image) {
      parts.push({
        inline_data: {
          mime_type: mimeType,
          data: image
        }
      });
    }

    let upstream;
    let payload = {};

    // Trois tentatives en cas de surcharge temporaire
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        upstream = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey
            },
            body: JSON.stringify({
              contents: [
                {
                  role: "user",
                  parts
                }
              ],
              generationConfig: {
                responseMimeType: "application/json",
                maxOutputTokens: 2200
              }
            })
          }
        );

        payload = await upstream.json().catch(() => ({}));

        if (upstream.ok) {
          break;
        }

        const retryable = [429, 500, 502, 503, 504].includes(
          upstream.status
        );

        if (!retryable || attempt === 2) {
          const details =
            payload?.error?.message ||
            "Erreur lors de l'appel à Gemini.";

          return res.status(502).json({
            error: `Gemini (${upstream.status}) : ${details}`
          });
        }

      } catch (error) {
        if (attempt === 2) {
          return res.status(502).json({
            error: "Impossible de joindre Gemini après trois tentatives."
          });
        }
      }

      await new Promise(resolve =>
        setTimeout(resolve, 1000 * (attempt + 1))
      );
    }

    if (!upstream || !upstream.ok) {
      return res.status(502).json({
        error: "Gemini reste temporairement indisponible."
      });
    }

    // Récupération de la réponse Gemini
    const raw = payload?.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("")
      .trim();

    if (!raw) {
      return res.status(502).json({
        error: "Gemini n'a retourné aucun texte. Réessaie."
      });
    }

    // Conversion du JSON reçu
    let result;

    try {
      result = JSON.parse(
        raw
          .replace(/^```(?:json)?\s*/i, "")
          .replace(/```\s*$/, "")
          .trim()
      );
    } catch {
      return res.status(502).json({
        error: "Gemini a renvoyé un format inattendu. Réessaie."
      });
    }

    // Vérification des cinq propositions
    if (
      !result ||
      typeof result.analysis !== "string" ||
      !Array.isArray(result.replies) ||
      result.replies.length !== 5 ||
      result.replies.some(
        reply =>
          !reply ||
          typeof reply.title !== "string" ||
          typeof reply.text !== "string" ||
          typeof reply.explanation !== "string"
      )
    ) {
      return res.status(502).json({
        error: "Gemini n'a pas fourni les cinq réponses attendues."
      });
    }

    return res.status(200).json(result);

  } catch (error) {
    return res.status(500).json({
      error: "Erreur serveur. Vérifie le déploiement puis réessaie."
    });
  }
}
