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
      intention = "",
      styleProfile = "",
      styleExamples = []
    } = req.body || {};

    if (
      typeof message !== "string" ||
      typeof intention !== "string" ||
      typeof styleProfile !== "string" ||
      typeof recipient !== "string"
    ) {
      return res.status(400).json({
        error: "Certains champs sont invalides."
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
      !Array.isArray(styleExamples) ||
      styleExamples.length > 10 ||
      styleExamples.some(
        example => typeof example !== "string" || example.length > 500
      )
    ) {
      return res.status(400).json({
        error: "Les exemples de style sont invalides."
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

    if (image && image.length > 3200000) {
      return res.status(413).json({
        error: "Image trop volumineuse."
      });
    }

    const profile = styleProfile.slice(0, 1500);
    const examples = styleExamples
      .map((example, index) => `Exemple ${index + 1}: ${example}`)
      .join("\n");

    const styleInstructions = {
      "Mystérieux": `
- Utilise la subtilité et une pointe de suspense.
- Évite de tout révéler immédiatement.
- Fais des phrases naturelles, intrigantes et élégantes.
- Utilise parfois 🌙, 👀 ou ✨.
`,
      "Aura_B": `
- Adopte une attitude confiante, charismatique et naturelle.
- Utilise une touche d'humour et de taquinerie légère.
- Évite de paraître arrogant ou prétentieux.
- Utilise parfois 😏, ✨ ou 🔥.
`,
      "Sombre": `
- Utilise un ton profond, calme et légèrement poétique.
- Privilégie les phrases courtes et marquantes.
- Évite les menaces, la froideur agressive et le pessimisme.
- Utilise parfois 🖤,🧠,😎, 🌑 ou 🥀.
`,
      "Court et direct": `
- Va directement au but.
- Utilise des mots simples et naturels.
- Évite les longues explications.
- Ajoute un emoji uniquement s'il est pertinent.
`
    };

    const selectedStyles = tones.map(tone => {
      return `${tone}:\n${styleInstructions[tone] || "Respecte ce ton de manière naturelle."}`;
    }).join("\n");

    const prompt = `
Tu es EasyDM, un assistant expert en communication naturelle.

OBJECTIF :
Créer cinq réponses qui ressemblent à des messages réellement écrits par l'utilisateur, et non à des textes standardisés d'intelligence artificielle.

1. ADAPTATION AUTOMATIQUE

Analyse le message et repère :
- Le vocabulaire utilisé.
- Les abréviations.
- Le niveau de familiarité.
- Les expressions locales et le jargon.
- Les mélanges de langues.
- La ponctuation.
- La longueur habituelle des phrases.
- Les emojis utilisés.

Ne transforme pas automatiquement le langage familier en français soutenu.
Ne corrige pas les expressions locales si elles sont compréhensibles.
Ne copie pas les fautes artificiellement.

2. PROFIL PERSONNEL

Description du style personnel :
${profile || "Aucun profil personnel fourni. Déduis le style à partir des messages disponibles."}

Exemples de messages personnels :
${examples || "Aucun exemple personnel fourni."}

Utilise ces exemples comme référence pour le vocabulaire, le rythme et la manière de s'exprimer.

Ne reproduis pas automatiquement les mêmes phrases.
Ne reprends pas les informations privées contenues dans les exemples.

3. DESTINATAIRE ET CONTEXTE

Destinataire : ${recipient.slice(0, 100)}
Intention : ${intention.slice(0, 500) || "Non précisée"}

Message reçu :
${message.slice(0, 5000) || "Lis le texte visible dans l'image."}

4. STYLES DEMANDÉS

${selectedStyles}

Si plusieurs styles sont sélectionnés, combine-les intelligemment.
Chaque proposition doit respecter les styles choisis.
Ne produis pas cinq réponses identiques avec seulement quelques mots changés.

5. EMOJIS

Utilise des emojis de manière naturelle.
Ils doivent correspondre au contexte et au style.
Varie leur utilisation.
Ne surcharge jamais les messages.
Certaines propositions peuvent ne contenir aucun emoji si cela paraît plus naturel.

6. QUALITÉ

Les cinq réponses doivent être :
- Naturelles et crédibles.
- Différentes les unes des autres.
- Adaptées au destinataire.
- Faciles à envoyer ou modifier.
- Respectueuses et sans manipulation émotionnelle.

N'invente pas les intentions de l'autre personne.
Si une image est fournie, lis uniquement le texte visible utile.
Si le texte est illisible, indique-le sans l'inventer.

Réponds uniquement avec un JSON valide :

{
  "analysis": "Analyse courte du contexte",
  "detectedText": "Texte détecté dans l'image",
  "replies": [
    {
      "title": "Nom de la proposition",
      "text": "Réponse à envoyer",
      "explanation": "Pourquoi cette réponse convient"
    }
  ]
}

Produis exactement cinq propositions.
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
              contents: [{
                role: "user",
                parts
              }],
              generationConfig: {
                responseMimeType: "application/json",
                maxOutputTokens: 2200
              }
            })
          }
        );

        payload = await upstream.json().catch(() => ({}));

        if (upstream.ok) break;

        const retryable = [429, 500, 502, 503, 504].includes(
          upstream.status
        );

        if (!retryable || attempt === 2) {
          return res.status(502).json({
            error: `Gemini (${upstream.status}) : ${
              payload?.error?.message || "Erreur inconnue."
            }`
          });
        }

      } catch (error) {
        if (attempt === 2) {
          return res.status(502).json({
            error: "Impossible de joindre EasyDM après trois tentatives."
          });
        }
      }

      await new Promise(resolve =>
        setTimeout(resolve, 1000 * (attempt + 1))
      );
    }

    if (!upstream || !upstream.ok) {
      return res.status(502).json({
        error: "EasyDM est temporairement indisponible."
      });
    }

    const raw = payload?.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("")
      .trim();

    if (!raw) {
      return res.status(502).json({
        error: "EasyDM n'a retourné aucun texte."
      });
    }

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
        error: "Format de réponse EasyDM invalide."
      });
    }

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
        error: "Les cinq réponses attendues sont absentes."
      });
    }

    return res.status(200).json(result);

  } catch (error) {
    return res.status(500).json({
      error: "Erreur serveur. Vérifie le déploiement."
    });
  }
}
