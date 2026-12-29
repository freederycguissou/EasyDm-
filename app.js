
const $ = (id) => document.getElementById(id);

const state = {
  recipient: "Crush",
  tones: [],
  imageBase64: null,
  mimeType: null
};

const toneButtons = [...document.querySelectorAll("#toneChips .chip")];
const recipientButtons = [...document.querySelectorAll("#recipientChips .chip")];

// Notifications
function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2600);
}

// PROFIL PERSONNEL

function loadWritingProfile() {
  try {
    const profile = localStorage.getItem("easydm_style_profile") || "";
    const examples = JSON.parse(
      localStorage.getItem("easydm_style_examples") || "[]"
    );

    $("writingProfile").value = profile;
    $("writingExamples").value = Array.isArray(examples)
      ? examples.join("\n")
      : "";

    $("profileStatus").textContent = profile || examples.length
      ? "Ton profil est enregistré sur cet appareil."
      : "Ton profil n'est pas encore enregistré.";
  } catch {
    $("profileStatus").textContent =
      "Impossible de charger le profil enregistré.";
  }
}

function saveWritingProfile() {
  const profile = $("writingProfile").value.trim();

  const examples = $("writingExamples").value
    .split("\n")
    .map(example => example.trim())
    .filter(Boolean)
    .slice(0, 10)
    .map(example => example.slice(0, 500));

  try {
    localStorage.setItem("easydm_style_profile", profile);
    localStorage.setItem(
      "easydm_style_examples",
      JSON.stringify(examples)
    );

    $("profileStatus").textContent =
      "Profil enregistré avec succès sur cet appareil.";

    toast("Ton profil EasyDM est enregistré.");
  } catch {
    toast("Impossible d'enregistrer le profil.");
  }
}

function clearWritingProfile() {
  try {
    localStorage.removeItem("easydm_style_profile");
    localStorage.removeItem("easydm_style_examples");

    $("writingProfile").value = "";
    $("writingExamples").value = "";

    $("profileStatus").textContent =
      "Ton profil n'est pas encore enregistré.";

    toast("Profil effacé.");
  } catch {
    toast("Impossible d'effacer le profil.");
  }
}

$("saveProfileBtn").addEventListener("click", saveWritingProfile);
$("clearProfileBtn").addEventListener("click", clearWritingProfile);

loadWritingProfile();

// DESTINATAIRE

recipientButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    recipientButtons.forEach(b =>
      b.classList.toggle("selected", b === btn)
    );

    state.recipient = btn.dataset.value;
  });
});

// TONS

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

// IMPORTATION DE CAPTURE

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

      canvas.getContext("2d").drawImage(
        img, 0, 0, canvas.width, canvas.height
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

// RETIRER LA CAPTURE

$("removeImage").addEventListener("click", () => {
  state.imageBase64 = null;
  state.mimeType = null;
  $("imageInput").value = "";
  $("imagePreview").hidden = true;
});

// AFFICHAGE DES RÉPONSES

function renderReplies(replies) {
  $("replyList").innerHTML = "";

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

    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(r.text);
        toast("Réponse copiée.");
      } catch {
        toast("Copie non disponible sur ce navigateur.");
      }
    });

    top.append(title, copy);

    const text = document.createElement("p");
    text.textContent = r.text;

    const explanation = document.createElement("div");
    explanation.className = "explanation";
    explanation.textContent =
      `Pourquoi cette réponse ? ${r.explanation || "Pour correspondre au contexte."}`;

    card.append(top, text, explanation);
    $("replyList").append(card);
  });
}

// GÉNÉRATION DES 5 RÉPONSES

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

  try {
    const styleProfile =
      localStorage.getItem("easydm_style_profile") || "";

    let styleExamples = [];

    try {
      const savedExamples = JSON.parse(
        localStorage.getItem("easydm_style_examples") || "[]"
      );

      if (Array.isArray(savedExamples)) {
        styleExamples = savedExamples.slice(0, 10);
      }
    } catch {
      styleExamples = [];
    }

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
        styleProfile,
        styleExamples
      })
    });

    let data;

    try {
      data = await response.json();
    } catch {
      throw new Error(
        "Le serveur n'a pas renvoyé de réponse JSON. Vérifie Vercel."
      );
    }

    if (!response.ok) {
      throw new Error(data.error || `Erreur serveur (${response.status}).`);
    }

    if (!Array.isArray(data.replies) || data.replies.length === 0) {
      throw new Error("EasyDM n'a reçu aucune proposition.");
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
      "<span>✦</span> Générer 5 réponses <span>→</span>";
  }
});

// TUTORIEL

const steps = [
  [
    "✦",
    "Bienvenue sur EasyDM",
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

// SERVICE WORKER

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js")
      .catch(() => {});
  });
}
