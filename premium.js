const info = document.getElementById('essai-info');
if (getTrialStart()) {
  info.textContent = `Il te reste ${joursRestantsEssai()} jours d'essai`;
} else {
  info.textContent = "Tu n'as pas encore activé ton essai";
}

document.getElementById('essaiBtn').addEventListener('click', () => {
  startTrial();
  alert("Essai activé ! 7 jours, tous les styles gratuits 👑");
  window.location.href = 'index.html';
});

// Bouton démo pour tester
document.getElementById('payerBtn').addEventListener('click', () => {
  localStorage.setItem('easydm_premium', 'oui');
  alert("Félicitations ! Tu es Premium (mode démo) 🎉");
  window.location.href = 'index.html';
});