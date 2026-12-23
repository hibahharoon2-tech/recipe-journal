const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1495521821757-a1efb6729352?w=800';

document.addEventListener('DOMContentLoaded', async () => {
  const welcomeText = document.getElementById('welcome-text');
  const logoutBtn = document.getElementById('logout-btn');
  const searchInput = document.getElementById('search-input');
  const categoryFilter = document.getElementById('category-filter');
  const sortSelect = document.getElementById('sort-select');
  const favoritesToggle = document.getElementById('favorites-toggle');
  const errorBox = document.getElementById('dashboard-error');
  const grid = document.getElementById('recipes-grid');
  const emptyState = document.getElementById('empty-state');

  const statTotal = document.getElementById('stat-total');
  const statFavorites = document.getElementById('stat-favorites');
  const statCategories = document.getElementById('stat-categories');

  // Protect the page: if not logged in, redirect straight to login.html
  try {
    const { user } = await apiRequest('/api/auth/me');
    welcomeText.textContent = `Welcome back, ${user.name}.`;
  } catch {
    window.location.href = '/login.html';
    return;
  }

  function showError(msg) {
    errorBox.textContent = msg;
    errorBox.classList.remove('hidden');
  }

  function clearError() {
    errorBox.textContent = '';
    errorBox.classList.add('hidden');
  }

  async function loadStats() {
    try {
      const stats = await apiRequest('/api/recipes/stats');
      statTotal.textContent = stats.totalRecipes;
      statFavorites.textContent = stats.totalFavorites;

      statCategories.innerHTML = '';
      if (!stats.byCategory.length) {
        const span = document.createElement('span');
        span.className = 'muted';
        span.textContent = 'No categories yet';
        statCategories.appendChild(span);
        return;
      }

      stats.byCategory.forEach((item) => {
        const pill = document.createElement('span');
        pill.className = 'pill';
        // Using textContent prevents XSS if user text ever contains HTML tags
        pill.textContent = `${item.category}: ${item.count}`;
        statCategories.appendChild(pill);
      });
    } catch (err) {
      showError(err.message);
    }
  }

  function renderRecipes(recipes) {
    grid.innerHTML = '';

    if (!recipes.length) {
      emptyState.classList.remove('hidden');
      return;
    }

    emptyState.classList.add('hidden');

    recipes.forEach((r) => {
      const card = document.createElement('article');
      card.className = 'recipe-card';

      // Media wrapper + favorite heart button
      const media = document.createElement('div');
      media.className = 'recipe-card-media';

      const img = document.createElement('img');
      img.src = r.image_url || FALLBACK_IMAGE;
      img.alt = r.title;
      img.onerror = () => {
        img.src = FALLBACK_IMAGE;
      };
      media.appendChild(img);

      const favBtn = document.createElement('button');
      favBtn.type = 'button';
      favBtn.className = `fav-btn ${r.is_favorite ? 'is-active' : ''}`;
      favBtn.setAttribute(
        'aria-label',
        r.is_favorite ? 'Remove from favorites' : 'Add to favorites'
      );
      favBtn.innerHTML = r.is_favorite ? '&#9829;' : '&#9825;';
      favBtn.addEventListener('click', async () => {
        try {
          const data = await apiRequest(`/api/recipes/${r.id}/favorite`, {
            method: 'POST',
          });
          r.is_favorite = data.is_favorite;
          favBtn.classList.toggle('is-active', data.is_favorite);
          favBtn.innerHTML = data.is_favorite ? '&#9829;' : '&#9825;';
          favBtn.setAttribute(
            'aria-label',
            data.is_favorite ? 'Remove from favorites' : 'Add to favorites'
          );
          await loadStats();
          if (favoritesToggle.checked && !data.is_favorite) {
            await loadRecipes();
          }
        } catch (err) {
          showError(err.message);
        }
      });
      media.appendChild(favBtn);

      // Card body
      const body = document.createElement('div');
      body.className = 'recipe-card-body';

      const badges = document.createElement('div');
      badges.className = 'meta-badges';

      const catBadge = document.createElement('span');
      catBadge.className = 'badge badge-category';
      catBadge.textContent = r.category;
      badges.appendChild(catBadge);

      const diffBadge = document.createElement('span');
      diffBadge.className = `badge badge-${r.difficulty.toLowerCase()}`;
      diffBadge.textContent = r.difficulty;
      badges.appendChild(diffBadge);

      const title = document.createElement('h2');
      title.className = 'recipe-card-title';
      const link = document.createElement('a');
      link.href = `/recipe.html?id=${r.id}`;
      link.textContent = r.title;
      title.appendChild(link);

      const footer = document.createElement('div');
      footer.className = 'recipe-card-footer';
      const totalMins = (Number(r.prep_time) || 0) + (Number(r.cook_time) || 0);
      const timeSpan = document.createElement('span');
      timeSpan.textContent = `${totalMins} min total`;

      const viewLink = document.createElement('a');
      viewLink.href = `/recipe.html?id=${r.id}`;
      viewLink.textContent = 'View →';

      footer.append(timeSpan, viewLink);
      body.append(badges, title, footer);
      card.append(media, body);
      grid.appendChild(card);
    });
  }

  async function loadRecipes() {
    clearError();
    const params = new URLSearchParams();
    if (searchInput.value.trim()) params.set('search', searchInput.value.trim());
    if (categoryFilter.value !== 'All') params.set('category', categoryFilter.value);
    if (sortSelect.value) params.set('sort', sortSelect.value);
    if (favoritesToggle.checked) params.set('favorites', 'true');

    try {
      const data = await apiRequest(`/api/recipes?${params.toString()}`);
      renderRecipes(data.recipes);
    } catch (err) {
      showError(err.message);
    }
  }

  // Logout
  logoutBtn.addEventListener('click', async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } finally {
      window.location.href = '/login.html';
    }
  });

  // Debounce search so we don't spam the API on every single keystroke
  let searchTimer;
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(loadRecipes, 250);
  });

  categoryFilter.addEventListener('change', loadRecipes);
  sortSelect.addEventListener('change', loadRecipes);
  favoritesToggle.addEventListener('change', loadRecipes);

  // Initial load
  await Promise.all([loadStats(), loadRecipes()]);
});