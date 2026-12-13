// Ce fichier doit être chargé dans LES 2 pages : index.html ET premium.html

function getTrialStart() {
  return localStorage.getItem('easydm_trial_start');
}

function startTrial() {
  if (!getTrialStart()) {
    localStorage.setItem('easydm_trial_start', Date.now());
  }
}

function joursRestantsEssai() {
  const start = getTrialStart();
  if (!start) return 7;
  const passe = Math.floor((Date.now() - start) / (1000 * 60 * 60 * 24));
  return Math.max(0, 7 - passe);
}

function isPremium() {
  // Premium = a payé OU encore en essai
  if (localStorage.getItem('easydm_premium') === 'oui') return true;
  return joursRestantsEssai() > 0 && getTrialStart() !== null;
}

function isEssaiFini() {
  return getTrialStart() !== null && joursRestantsEssai() <= 0 && localStorage.getItem('easydm_premium') !== 'oui';
}