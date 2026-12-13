
module.exports = async function handler(req, res) {

    // Vérifier la méthode HTTP
    if (req.method !== "POST") {
        return res.status(405).json({
            error: "Méthode non autorisée"
        });
    }

    // Récupérer la clé secrète
    const API_KEY = process.env.GEMINI_API_KEY;

    if (!API_KEY) {
        return res.status(500).json({
            error: "Clé GEMINI_API_KEY absente de Vercel."
        });
    }

    try {

        const {
            systemPrompt = "",
            userPrompt = "",
            image = null
        } = req.body || {};

        if (!userPrompt.trim()) {
            return res.status(400).json({
                error: "Le message est vide."
            });
        }

        // Préparer le contenu
        const parts = [
            {
                text: systemPrompt + "\n\n" + userPrompt
            }
        ];

        // Ajouter une image si nécessaire
        if (image) {

            const match = image.match(
                /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/
            );

            if (!match) {
                return res.status(400).json({
                    error: "Format d'image invalide."
                });
            }

            parts.push({
                inlineData: {
                    mimeType: match[1],
                    data: match[2]
                }
            });
        }

        // Appeler Gemini
        const response = await fetch(
            "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-goog-api-key": API_KEY
                },
                body: JSON.stringify({
                    contents: [
                        { role: "user", parts }
                    ]
                })
            }
        );

        const data = await response.json();

        // Afficher la véritable erreur Google
        if (!response.ok) {
            return res.status(response.status).json({
                error: data.error?.message ||
                    "Erreur inconnue de Gemini",
                status: response.status
            });
        }

        // Extraire le texte
        const candidate = data.candidates?.[0];

        const texte = candidate?.content?.parts
            ?.map(part => part.text || "")
            .join("\n")
            .trim();

        if (!texte) {
            return res.status(502).json({
                error: "Gemini n'a généré aucun texte.",
                reason: data.promptFeedback?.blockReason ||
                    candidate?.finishReason ||
                    "Réponse vide"
            });
        }

        // Extraire les réponses numérotées
        const reponses = texte
            .split(/\r?\n/)
            .map(l => l.trim())
            .filter(l => /^\*{0,2}\d+[.)]\*{0,2}\s*/.test(l))
            .map(l => l.replace(
                /^\*{0,2}\d+[.)]\*{0,2}\s*/,
                ""
            ).replace(/\*{2}$/,"").trim())
            .filter(Boolean);

        return res.status(200).json({
            reponses: reponses.length ? reponses : [texte]
        });

    } catch (error) {

        console.error("EASYDM GEMINI:", error);

        return res.status(500).json({
            error: error.message || "Erreur interne du serveur"
        });
    }
};
