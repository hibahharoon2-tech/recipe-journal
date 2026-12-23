// Small fetch wrapper used by all front-end pages.
// credentials: 'include' ensures the session cookie is sent with every request.
async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const err = new Error(data.error || 'Request failed.');
    err.status = response.status;
    throw err;
  }

  return data;
}

// Check login state and update the navbar on public pages
async function updateNavbar() {
  const navLinks = document.getElementById('nav-links');
  if (!navLinks) return;

  try {
    await apiRequest('/api/auth/me');
    navLinks.innerHTML = '';

    const dashLink = document.createElement('a');
    dashLink.href = '/dashboard.html';
    dashLink.className = 'btn btn-primary';
    dashLink.textContent = 'Go to Cookbook';
    navLinks.appendChild(dashLink);
  } catch {
    // Not logged in — leave default Login / Register buttons
  }
}

// Attach show/hide toggle behavior to any eye button inside .password-wrapper
function setupPasswordToggles() {
  document.querySelectorAll('.toggle-password').forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = btn.closest('.password-wrapper').querySelector('input');
      const isHidden = input.type === 'password';
      input.type = isHidden ? 'text' : 'password';
      btn.setAttribute('aria-pressed', String(isHidden));
      btn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
      btn.textContent = isHidden ? '🙈' : '👁';
    });
  });
}