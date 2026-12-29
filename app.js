
const $ = (id) => document.getElementById(id);

const state = {
  recipient: "Crush",
  tones: [],
  imageBase64: null,
  mimeType: null
};

const toneButtons = [...document.querySelectorAll("#toneChips .chip")];
const recipientButtons = [...document.querySelectorAll("#recipientChips .chip")];

const PROFILE_KEY = "easydm_writing_profile";

// ------------------------------
// NOTIFICATIONS
// ------------------------------

function toast(message) {
  const el = $("toast");
  if (!el) return;

  el.textContent = message;
  el.classList.add("show");

  setTimeout(() => el.classList.remove("show"), 2600);
}

// ------------------------------
// PROFIL D'ÉCRITURE PERSONNEL
// ------------------------------

function loadProfile() {
  try {
    return localStorage.getItem(PROFILE_KEY) || "";
  } catch {
    return "";
  }
}

function saveProfile(value) {
  try {
    localStorage.setItem(PROFILE_KEY, value);
    return true;
  } catch {
    toast("Impossible d'enregistrer le profil sur cet appareil.");
    return false;
  }
}

function createProfilePanel() {
  if ($("writingProfilePanel")) return;

  const panel = document.createElement("section");
  panel.id = "writingProfilePanel";

  panel.style.cssText = `
    margin: 18px 0;
    padding: 16px;
    border: 1px solid rgba(140,140,140,.25);
    border-radius: 14px;
    background: rgba(128,128,128,.07);
  `;

  const title = document.createElement("h3");
  title.textContent = "✍️ Mon style d'écriture";

  const description = document.createElement("p");
  description.textContent =
    "Ajoute quelques exemples de tes messages habituels. EasyDM s'en servira pour adapter les propositions à ta manière de t'exprimer.";

  description.style.cssText = "font-size:13px;opacity:.8;";

  const textarea = document.createElement("textarea");
  textarea.id = "writingProfile";
  textarea.placeholder =
    "Exemples :\nWesh ça va ?\nAh ouais sérieux ? 😂\nOn se capte après...\n\nÉcris ici tes expressions habituelles.";
  textarea.value = loadProfile();
  textarea.rows = 5;

  textarea.style.cssText = `
    width:100%;
    box-sizing:border-box;
    padding:12px;
    border-radius:10px;
    border:1px solid rgba(128,128,128,.35);
    background:transparent;
    color:inherit;
    font:inherit;
    resize:vertical;
  `;

  const status = document.createElement("small");
  status.id = "profileStatus";
  status.textContent = "Profil enregistré sur cet appareil.";
  status.style.cssText = "display:block;margin-top:8px;opacity:.7;";

  textarea.addEventListener("input", () => {
    if (saveProfile(textarea.value)) {
      status.textContent = "✓ Profil enregistré automatiquement.";
    }
  });

  panel.append(title, description, textarea, status);

  const anchor = $("intention")?.parentElement || $("generateBtn")?.parentElement;

  if (anchor) {
    anchor.insertAdjacentElement("beforebegin", panel);
  } else {
    document.body.appendChild(panel);
  }
}

createProfilePanel();

// ------------------------------
// DESTINATAIRE
// ------------------------------

recipientButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    recipientButtons.forEach(b => {
      b.classList.toggle("selected", b === btn);
    });

    state.recipient = btn.dataset.value;
  });
});

// ------------------------------
// TONS
// ------------------------------

toneButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    const value = btn.dataset.value;

    if (state.tones.includes(value)) {
      state.tones = state.tones.filter(t => t !== value);
    } else if (state.tones.length < 3) {
      state.tones.push(value);
    } else {
      return toast("Tu peux choisir trois tons maximum.");
    }

    btn.classList.toggle("selected", state.tones.includes(value));

    $("toneHint").textContent =
      `${state.tones.length}/3 ton(s) sélectionné(s)`;
  });
});

// ------------------------------
// AJOUT D'IMAGE
// ------------------------------

$("imageInput").addEventListener("change", async e => {
  const file = e.target.files?.[0];

  if (!file) return;

  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    return toast("Format d'image non accepté.");
  }

  if (file.size > 5 * 1024 * 1024) {
    return toast("Image trop volumineuse (maximum 5 Mo).");
  }

  try {
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;

      reader.readAsDataURL(file);
    });

    const img = new Image();

    img.onload = () => {
      const scale = Math.min(
        1,
        1200 / Math.max(img.width, img.height)
      );

      const canvas = document.createElement("canvas");

      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);

      const context = canvas.getContext("2d");

      if (!context) {
        return toast("Impossible de traiter cette image.");
      }

      context.drawImage(
        img,
        0,
        0,
        canvas.width,
        canvas.height
      );

      const compressed = canvas.toDataURL("image/jpeg", 0.72);

      state.imageBase64 = compressed.split(",")[1];
      state.mimeType = "image/jpeg";

      $("previewImg").src = compressed;
      $("imageName").textContent = file.name;
      $("imagePreview").hidden = false;

      toast("Capture ajoutée.");
    };

    img.onerror = () => toast("Impossible de lire cette image.");

    img.src = dataUrl;

  } catch {
    toast("Erreur pendant la lecture de l'image.");
  }
});

// ------------------------------
// SUPPRIMER IMAGE
// ------------------------------

$("removeImage").addEventListener("click", () => {
  state.imageBase64 = null;
  state.mimeType = null;

  $("imageInput").value = "";
  $("imagePreview").hidden = true;
});

// ------------------------------
// AFFICHAGE DES RÉPONSES
// ------------------------------

function renderReplies(replies) {
  const list = $("replyList");

  list.innerHTML = "";

  if (!Array.isArray(replies) || replies.length === 0) {
    list.textContent = "Aucune proposition reçue.";
    return;
  }

  replies.forEach((r, i) => {
    const card = document.createElement("article");
    card.className = "reply-card";

    const top = document.createElement("div");
    top.className = "reply-top";

    const title = document.createElement("h3");
    title.textContent = `${i + 1}. ${r.title || "Proposition"}`;

    const copy = document.createElement("button");
    copy.className = "copy-btn";
    copy.textContent = "Copier";

    const replyText = String(r.text || "");

    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(replyText);
        toast("Réponse copiée.");
      } catch {
        toast("Copie non disponible sur ce navigateur.");
      }
    });

    top.append(title, copy);

    const text = document.createElement("p");
    text.textContent = replyText;

    const explanation = document.createElement("div");
    explanation.className = "explanation";
    explanation.textContent =
      `Pourquoi cette réponse ? ${r.explanation || "Proposition adaptée au contexte."}`;

    card.append(top, text, explanation);
    list.append(card);
  });
}

// ------------------------------
// GÉNÉRATION DES RÉPONSES
// ------------------------------

$("generateBtn").addEventListener("click", async () => {
  const message = $("message").value.trim();

  if (!message && !state.imageBase64) {
    return toast("Ajoute un message ou une capture.");
  }

  if (state.tones.length < 1) {
    return toast("Choisis au moins un ton.");
  }

  const btn = $("generateBtn");

  btn.disabled = true;
  btn.setAttribute("aria-busy", "true");
  btn.textContent = "EasyDM prépare tes propositions…";

  $("results").hidden = true;

  // Exemples personnels enregistrés sur le téléphone.
  const profileText = loadProfile().trim();

  const styleExamples = profileText
    .split(/\n/)
    .map(line => line.trim())
    .filter(line => line.length > 0)
    .slice(0, 15);

  // Consignes transmises à Gemini.
  const styleProfile = profileText
    ? `Adapte les propositions à ces exemples de mon style d'écriture. 
Respecte mes expressions naturelles, mon niveau de langage, 
mes abréviations et ma manière d'utiliser les emojis. 
Ne copie pas systématiquement les exemples. 
Ne force pas le langage familier si le contexte ne le justifie pas.`
    : "Adapte naturellement le langage au message reçu et au contexte.";

  try {
    const response = await fetch("/api/reply", {
      method: "POST",

      headers: {
        "Content-Type": "application/json"
      },

      body: JSON.stringify({
        message,
        image: state.imageBase64,
        mimeType: state.mimeType,
        recipient: state.recipient,
        tones: state.tones,
        intention: $("intention").value.trim(),

        // Nouveaux paramètres pour l'adaptation personnelle.
        styleProfile,
        styleExamples
      })
    });

    let data;

    try {
      data = await response.json();
    } catch {
      throw new Error(
        "Le serveur n'a pas renvoyé de réponse JSON. Vérifie le déploiement Vercel."
      );
    }

    if (!response.ok) {
      throw new Error(
        data.error || `Erreur serveur (${response.status}).`
      );
    }

    $("analysis").textContent =
      data.analysis || "Analyse non disponible.";

    $("detectedText").hidden = !data.detectedText;

    $("detectedText").textContent = data.detectedText
      ? `Texte détecté dans la capture : ${data.detectedText}`
      : "";

    renderReplies(data.replies);

    $("results").hidden = false;

    $("results").scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

  } catch (err) {
    toast(err.message || "Impossible de contacter EasyDM.");
  } finally {
    btn.disabled = false;
    btn.removeAttribute("aria-busy");

    btn.innerHTML =
      "<span>✨</span> Générer 5 réponses <span>💯</span>";
  }
});

// ------------------------------
// TUTORIEL EASYDM
// ------------------------------

const steps = [
  [
    "✦",
    "Bienvenue sur EasyDM, Une plateforme Créer par TRAVIS 01_HCKER",
    "Ton assistant t'aide à comprendre un message et à préparer une réponse qui te ressemble."
  ],
  [
    "▧",
    "Ajoute un message",
    "Importe une capture d'écran ou colle le texte reçu. Vérifie toujours que tu as le droit de partager la conversation."
  ],
  [
    "◈",
    "Choisis ton contexte",
    "Sélectionne la personne à qui tu écris, puis un à trois tons pour guider les propositions."
  ],
  [
    "✎",
    "À toi de jouer !",
    "Entraîne-toi avec un exemple fictif avant de découvrir ton espace EasyDM."
  ]
];

let step = 0;

function showStep() {
  const s = steps[step];

  $("onboardIcon").textContent = s[0];
  $("onboardTitle").textContent = s[1];
  $("onboardText").textContent = s[2];

  $("onboardCount").textContent = `ÉTAPE ${step + 1}/4`;

  $("progressBar").style.width = `${(step + 1) * 25}%`;

  $("practice").hidden = step !== 3;

  $("onboardNext").textContent =
    step === 3 ? "Terminer" : "Continuer →";
}

function closeOnboarding() {
  localStorage.setItem("easydm_onboarding", "done");
  $("onboarding").hidden = true;
}

$("onboardNext").addEventListener("click", () => {
  if (step === 3) {
    if (!$("practiceAnswer").value.trim()) {
      $("practiceHint").textContent =
        "Écris une réponse d'essai pour terminer.";

      return;
    }

    closeOnboarding();
    return;
  }

  step++;
  showStep();
});

$("onboardSkip").addEventListener("click", closeOnboarding);

$("helpBtn").addEventListener("click", () => {
  step = 0;
  showStep();

  $("onboarding").hidden = false;
});

if (!localStorage.getItem("easydm_onboarding")) {
  showStep();
  $("onboarding").hidden = false;
}

// ------------------------------
// SERVICE WORKER
// ------------------------------

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js")
      .catch(() => {});
  });
}
