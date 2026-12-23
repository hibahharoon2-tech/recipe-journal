const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.com$/i;
const STRONG_PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

document.addEventListener('DOMContentLoaded', () => {
  setupPasswordToggles();

  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  const errorBox = document.getElementById('form-error');

  function showError(message) {
    errorBox.textContent = message;
    errorBox.classList.remove('hidden');
  }

  function clearError() {
    errorBox.textContent = '';
    errorBox.classList.add('hidden');
  }

  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearError();

      const email = loginForm.email.value.trim();
      const password = loginForm.password.value;

      if (!EMAIL_REGEX.test(email)) {
        return showError('Please enter a valid email address containing @ and ending with .com.');
      }
      if (!password) {
        return showError('Please enter your password.');
      }

      try {
        await apiRequest('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        window.location.href = '/dashboard.html';
      } catch (err) {
        showError(err.message);
      }
    });
  }

  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearError();

      const name = registerForm.name.value.trim();
      const email = registerForm.email.value.trim();
      const password = registerForm.password.value;

      if (name.length < 2) {
        return showError('Please enter your name (at least 2 characters).');
      }
      if (!EMAIL_REGEX.test(email)) {
        return showError('Please enter a valid email address containing @ and ending with .com.');
      }
      if (!STRONG_PASSWORD_REGEX.test(password)) {
        return showError(
          'Password must be at least 8 characters and include uppercase, lowercase, a number, and a symbol.'
        );
      }

      try {
        await apiRequest('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ name, email, password }),
        });
        window.location.href = '/dashboard.html';
      } catch (err) {
        showError(err.message);
      }
    });
  }
});