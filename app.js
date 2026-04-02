/* ==============================================
   Gursanjh's 1st Birthday RSVP — App Logic
   Backend proxied through deployment, data stored in cloud DB
   ============================================== */

const API = "__PORT_8000__".startsWith("__") ? "http://localhost:8000" : "__PORT_8000__";

// ---- Music ----
const musicBtn = document.getElementById('musicBtn');
const bgMusic = document.getElementById('bgMusic');
let musicPlaying = false;

musicBtn.addEventListener('click', () => {
  if (musicPlaying) {
    bgMusic.pause();
    musicBtn.classList.add('muted');
    musicPlaying = false;
  } else {
    bgMusic.volume = 0.3;
    bgMusic.play().then(() => {
      musicBtn.classList.remove('muted');
      musicPlaying = true;
    }).catch(() => {});
  }
});

// Auto-play attempt on first interaction
document.addEventListener('click', function autoPlay() {
  if (!musicPlaying) {
    bgMusic.volume = 0.3;
    bgMusic.play().then(() => {
      musicBtn.classList.remove('muted');
      musicPlaying = true;
    }).catch(() => {});
  }
  document.removeEventListener('click', autoPlay);
}, { once: true });

// Start muted
musicBtn.classList.add('muted');

// ---- Number inputs ----
document.querySelectorAll('.num-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const target = document.getElementById(btn.dataset.target);
    const current = parseInt(target.value) || 0;
    if (btn.classList.contains('plus')) {
      target.value = Math.min(current + 1, 10);
    } else {
      target.value = Math.max(current - 1, 0);
    }
  });
});

// ---- Radio cards ----
document.querySelectorAll('.radio-card').forEach(card => {
  card.addEventListener('click', () => {
    document.querySelectorAll('.radio-card').forEach(c => c.classList.remove('active'));
    card.classList.add('active');
  });
});

// ---- Confetti ----
const confettiCanvas = document.getElementById('confetti-canvas');
const confettiCtx = confettiCanvas.getContext('2d');
let confettiPieces = [];
let confettiAnimating = false;

function resizeConfetti() {
  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;
}
resizeConfetti();
window.addEventListener('resize', resizeConfetti);

const confettiColors = ['#6BB8D6', '#F4A261', '#E8A0BF', '#F9DC5C', '#B5E8C3', '#C4B1D4', '#F08080', '#F7C59F'];

function launchConfetti() {
  confettiPieces = [];
  for (let i = 0; i < 120; i++) {
    confettiPieces.push({
      x: Math.random() * confettiCanvas.width,
      y: -10 - Math.random() * 200,
      w: 6 + Math.random() * 6,
      h: 10 + Math.random() * 8,
      color: confettiColors[Math.floor(Math.random() * confettiColors.length)],
      vx: (Math.random() - 0.5) * 4,
      vy: 2 + Math.random() * 4,
      rotation: Math.random() * 360,
      rotSpeed: (Math.random() - 0.5) * 10,
      opacity: 1,
    });
  }
  if (!confettiAnimating) {
    confettiAnimating = true;
    animateConfetti();
  }
}

function animateConfetti() {
  confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  let alive = false;
  confettiPieces.forEach(p => {
    if (p.opacity <= 0) return;
    alive = true;
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.05;
    p.rotation += p.rotSpeed;
    if (p.y > confettiCanvas.height + 20) {
      p.opacity = 0;
      return;
    }
    confettiCtx.save();
    confettiCtx.translate(p.x, p.y);
    confettiCtx.rotate((p.rotation * Math.PI) / 180);
    confettiCtx.globalAlpha = p.opacity;
    confettiCtx.fillStyle = p.color;
    confettiCtx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    confettiCtx.restore();
  });
  if (alive) {
    requestAnimationFrame(animateConfetti);
  } else {
    confettiAnimating = false;
    confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  }
}

// ---- RSVP Form ----
const rsvpForm = document.getElementById('rsvpForm');
const successMsg = document.getElementById('successMessage');
const submitBtn = document.getElementById('submitBtn');

rsvpForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  submitBtn.disabled = true;
  submitBtn.innerHTML = '<span>Sending...</span>';

  const data = {
    guest_name: document.getElementById('guestName').value.trim(),
    num_adults: parseInt(document.getElementById('numAdults').value) || 1,
    num_kids: parseInt(document.getElementById('numKids').value) || 0,
    message: document.getElementById('message').value.trim(),
    attending: document.querySelector('input[name="attending"]:checked').value,
  };

  try {
    const res = await fetch(`${API}/api/rsvp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    if (res.ok) {
      rsvpForm.style.display = 'none';
      successMsg.classList.add('show');
      launchConfetti();
    } else {
      throw new Error('Failed');
    }
  } catch (err) {
    alert('Something went wrong. Please try again or call 204-590-5186 to RSVP.');
  }

  submitBtn.disabled = false;
  submitBtn.innerHTML = '<span>Send RSVP</span><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>';
});

// Another RSVP
document.getElementById('anotherRsvp').addEventListener('click', () => {
  rsvpForm.style.display = 'block';
  successMsg.classList.remove('show');
  rsvpForm.reset();
  document.querySelectorAll('.radio-card').forEach(c => c.classList.remove('active'));
  document.querySelector('.radio-card:first-child').classList.add('active');
});

// ---- Admin (only accessible via #admin in URL) ----
const adminSection = document.getElementById('admin-section');
const adminPanel = document.getElementById('adminPanel');
const adminLogin = document.getElementById('adminLogin');
const adminDashboard = document.getElementById('adminDashboard');
const adminPasswordInput = document.getElementById('adminPassword');
const adminLoginBtn = document.getElementById('adminLoginBtn');
const adminError = document.getElementById('adminError');
const refreshBtn = document.getElementById('refreshBtn');

let savedPassword = '';

// Show admin section only if URL has #admin
function checkAdminHash() {
  if (window.location.hash === '#admin') {
    adminSection.style.display = 'block';
    adminPanel.classList.add('show');
  } else {
    adminSection.style.display = 'none';
  }
}
checkAdminHash();
window.addEventListener('hashchange', checkAdminHash);

adminLoginBtn.addEventListener('click', () => loginAdmin());
adminPasswordInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') loginAdmin();
});

async function loginAdmin() {
  const pw = adminPasswordInput.value.trim();
  if (!pw) return;

  try {
    const res = await fetch(`${API}/api/rsvps?password=${encodeURIComponent(pw)}`);
    const data = await res.json();

    if (data.error) {
      adminError.textContent = 'Incorrect password. Please try again.';
      return;
    }

    savedPassword = pw;
    adminError.textContent = '';
    adminLogin.classList.add('hide');
    adminDashboard.classList.add('show');
    renderGuestList(data);
  } catch (err) {
    adminError.textContent = 'Connection error. Please try again.';
  }
}

function renderGuestList(data) {
  document.getElementById('statFamilies').textContent = data.total_responses || 0;
  document.getElementById('statAdults').textContent = data.total_adults || 0;
  document.getElementById('statKids').textContent = data.total_kids || 0;
  document.getElementById('statTotal').textContent = data.total_guests || 0;

  const tbody = document.getElementById('guestTableBody');
  const emptyState = document.getElementById('emptyState');

  if (!data.rsvps || data.rsvps.length === 0) {
    tbody.innerHTML = '';
    emptyState.classList.remove('hide');
    return;
  }

  emptyState.classList.add('hide');
  tbody.innerHTML = data.rsvps.map(r => `
    <tr>
      <td><strong>${escapeHtml(r.guest_name)}</strong></td>
      <td>${r.num_adults}</td>
      <td>${r.num_kids}</td>
      <td><span class="status-badge ${r.attending}">${r.attending === 'yes' ? 'Attending' : 'Declined'}</span></td>
      <td>${escapeHtml(r.message || '-')}</td>
      <td style="font-size:var(--text-xs);color:var(--color-text-muted)">${formatDate(r.created_at)}</td>
      <td><button class="delete-btn" onclick="deleteRsvp(${r.id})">Remove</button></td>
    </tr>
  `).join('');
}

async function deleteRsvp(id) {
  if (!confirm('Remove this RSVP?')) return;
  try {
    await fetch(`${API}/api/rsvp/${id}?password=${encodeURIComponent(savedPassword)}`, { method: 'DELETE' });
    refreshGuestList();
  } catch (err) {
    alert('Failed to delete.');
  }
}

async function refreshGuestList() {
  try {
    const res = await fetch(`${API}/api/rsvps?password=${encodeURIComponent(savedPassword)}`);
    const data = await res.json();
    renderGuestList(data);
  } catch (err) {
    alert('Failed to refresh.');
  }
}

refreshBtn.addEventListener('click', refreshGuestList);

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function formatDate(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

// ---- Scroll animation for sections ----
const observerOptions = { threshold: 0.1, rootMargin: '0px 0px -50px 0px' };
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.style.opacity = '1';
      entry.target.style.transform = 'translateY(0)';
    }
  });
}, observerOptions);

document.querySelectorAll('.rsvp-section').forEach(el => {
  el.style.opacity = '0';
  el.style.transform = 'translateY(30px)';
  el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
  observer.observe(el);
});
