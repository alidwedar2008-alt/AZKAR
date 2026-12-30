const modal = document.getElementById('flowerStage');
const dialog = modal.querySelector('.flower-dialog');
const openButton = document.getElementById('openLetter');
const closeButton = document.getElementById('closeFlower');
const restartButton = document.getElementById('restartRose');
const canvas = document.getElementById('roseCanvas');

let experience = null;
let experiencePromise = null;

async function ensureExperience() {
  if (experience) return experience;
  if (!experiencePromise) {
    experiencePromise = import('./rose.js')
      .then(({ RoseExperience }) => {
        experience = new RoseExperience(canvas);
        return experience;
      })
      .catch((error) => {
        experiencePromise = null;
        throw error;
      });
  }
  return experiencePromise;
}

async function playScene() {
  try {
    await new Promise((resolve) => requestAnimationFrame(resolve));
    const rose = await ensureExperience();
    rose.resize();
    rose.start();
  } catch (error) {
    console.error('Rose scene could not start:', error);
  }
}

async function openGift() {
  modal.classList.add('show');
  modal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('modal-open');
  requestAnimationFrame(() => closeButton.focus());
  await playScene();
}

function closeGift() {
  modal.classList.remove('show');
  modal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('modal-open');
  experience?.pause();
  openButton.focus();
}

openButton.addEventListener('click', openGift);
closeButton.addEventListener('click', closeGift);
restartButton.addEventListener('click', playScene);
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
