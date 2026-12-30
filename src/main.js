const modal = document.getElementById('flowerStage');
const dialog = modal.querySelector('.flower-dialog');
const openButton = document.getElementById('openLetter');
const closeButton = document.getElementById('closeFlower');
const restartButton = document.getElementById('restartRose');
const musicButton = document.getElementById('musicToggle');
const caption = document.getElementById('roseCaption');
const loading = document.getElementById('roseLoading');
const canvas = document.getElementById('roseCanvas');
const ambientAudio = document.getElementById('ambientAudio');

let experience = null;
let hasOpened = false;
let experiencePromise = null;
ambientAudio.volume = 0.28;

function revealCaption() {
  caption.classList.add('is-visible');
  loading.classList.add('hidden');
}

async function ensureExperience() {
  if (experience) return experience;
  if (!experiencePromise) {
    experiencePromise = (async () => {
      await document.fonts.ready;
      const module = await import('./rose.js');
      experience = new module.RoseExperience(canvas, revealCaption);
      loading.classList.add('hidden');
      return experience;
    })().catch((error) => {
      experiencePromise = null;
      throw error;
    });
  }
  return experiencePromise;
}

async function openGift() {
  modal.classList.add('show');
  modal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('modal-open');
  caption.classList.remove('is-visible');
  loading.classList.remove('hidden');
  if (!hasOpened) {
    openButton.innerHTML = 'أعيدي مشاهدة هديتكِ <span aria-hidden="true">♡</span>';
    hasOpened = true;
  }
  requestAnimationFrame(() => closeButton.focus());
  try {
    const rose = await ensureExperience();
    rose.start();
  } catch (error) {
    loading.textContent = 'المتصفح ما قدر يشغّل المشهد ثلاثي الأبعاد.';
    console.error('Rose scene could not start:', error);
  }
}

function closeGift() {
  modal.classList.remove('show');
  modal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('modal-open');
  experience?.pause();
  ambientAudio.pause();
  musicButton.setAttribute('aria-pressed', 'false');
  musicButton.innerHTML = 'تشغيل الموسيقى <span aria-hidden="true">♫</span>';
  openButton.focus();
}

openButton.addEventListener('click', openGift);
closeButton.addEventListener('click', closeGift);
restartButton.addEventListener('click', async () => {
  caption.classList.remove('is-visible');
  loading.classList.remove('hidden');
  try {
    const rose = await ensureExperience();
    rose.start();
  } catch (error) {
    console.error('Rose scene could not restart:', error);
  }
});

musicButton.addEventListener('click', async () => {
  if (ambientAudio.paused) {
    try {
      await ambientAudio.play();
      musicButton.setAttribute('aria-pressed', 'true');
      musicButton.innerHTML = 'إيقاف الموسيقى <span aria-hidden="true">♫</span>';
    } catch (error) {
      musicButton.setAttribute('aria-pressed', 'false');
      musicButton.innerHTML = 'تعذّر تشغيل الموسيقى <span aria-hidden="true">♫</span>';
      console.error('Ambient audio could not play:', error);
    }
  } else {
    ambientAudio.pause();
    musicButton.setAttribute('aria-pressed', 'false');
    musicButton.innerHTML = 'تشغيل الموسيقى <span aria-hidden="true">♫</span>';
  }
});

modal.addEventListener('click', (event) => {
  if (event.target === modal) closeGift();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && modal.classList.contains('show')) closeGift();
  if (event.key === 'Tab' && modal.classList.contains('show')) {
    const focusable = [...dialog.querySelectorAll('button:not([disabled])')];
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
});
