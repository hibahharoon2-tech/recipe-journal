const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1495521821757-a1efb6729352?w=800';

document.addEventListener('DOMContentLoaded', async () => {
  const errorBox = document.getElementById('recipe-error');
  const article = document.getElementById('recipe-detail');

  // Protect page
  try {
    await apiRequest('/api/auth/me');
  } catch {
    window.location.href = '/login.html';
    return;
  }

  const params = new URLSearchParams(window.location.search);
  const recipeId = params.get('id');

  function showError(msg) {
    errorBox.textContent = msg;
    errorBox.classList.remove('hidden');
  }

  if (!recipeId) {
    return showError('No recipe ID provided.');
  }

  try {
    const { recipe } = await apiRequest(`/api/recipes/${recipeId}`);

    document.title = `${recipe.title} — Recipe Journal`;

    const img = document.getElementById('recipe-image');
    img.src = recipe.image_url || FALLBACK_IMAGE;
    img.alt = recipe.title;
    img.onerror = () => {
      img.src = FALLBACK_IMAGE;
    };

    document.getElementById('recipe-category').textContent = recipe.category;
    const diffBadge = document.getElementById('recipe-difficulty');
    diffBadge.textContent = recipe.difficulty;
    diffBadge.classList.add(`badge-${recipe.difficulty.toLowerCase()}`);

    document.getElementById('recipe-title').textContent = recipe.title;
    document.getElementById('recipe-description').textContent =
      recipe.description || '';

    const prep = Number(recipe.prep_time) || 0;
    const cook = Number(recipe.cook_time) || 0;
    document.getElementById('recipe-prep').textContent = `${prep} min`;
    document.getElementById('recipe-cook').textContent = `${cook} min`;
    document.getElementById('recipe-total').textContent = `${prep + cook} min`;

    // Ingredients list
    const ingList = document.getElementById('recipe-ingredients');
    ingList.innerHTML = '';
    if (recipe.ingredients && recipe.ingredients.length) {
      recipe.ingredients.forEach((ing) => {
        const li = document.createElement('li');
        const nameSpan = document.createElement('span');
        nameSpan.textContent = ing.name;
        const qtySpan = document.createElement('strong');
        qtySpan.textContent = ing.quantity || '';
        li.append(nameSpan, qtySpan);
        ingList.appendChild(li);
      });
    } else {
      const li = document.createElement('li');
      li.className = 'muted';
      li.textContent = 'No ingredients listed.';
      ingList.appendChild(li);
    }

    // Numbered instruction steps (split on newline)
    const stepsList = document.getElementById('recipe-instructions');
    stepsList.innerHTML = '';
    recipe.instructions
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .forEach((step) => {
        const li = document.createElement('li');
        li.textContent = step;
        stepsList.appendChild(li);
      });

    // Optional journal notes
    if (recipe.journal_notes && recipe.journal_notes.trim()) {
      document.getElementById('recipe-notes').textContent = recipe.journal_notes;
      document.getElementById('notes-section').classList.remove('hidden');
    }

    // Favorite toggle button
    const favBtn = document.getElementById('favorite-btn');
    let isFav = recipe.is_favorite;

    function updateFavBtn() {
      favBtn.innerHTML = isFav ? '&#9829; Favorited' : '&#9825; Favorite';
    }
    updateFavBtn();

    favBtn.addEventListener('click', async () => {
      try {
        const data = await apiRequest(`/api/recipes/${recipe.id}/favorite`, {
          method: 'POST',
        });
        isFav = data.is_favorite;
        updateFavBtn();
      } catch (err) {
        showError(err.message);
      }
    });

    // Edit link
    document.getElementById('edit-link').href = `/recipe-form.html?id=${recipe.id}`;

    // Delete button with confirmation
    document.getElementById('delete-btn').addEventListener('click', async () => {
      const confirmed = window.confirm(
        `Are you sure you want to delete "${recipe.title}"? This cannot be undone.`
      );
      if (!confirmed) return;

      try {
        await apiRequest(`/api/recipes/${recipe.id}`, { method: 'DELETE' });
        window.location.href = '/dashboard.html';
      } catch (err) {
        showError(err.message);
      }
    });

    article.classList.remove('hidden');
  } catch (err) {
    showError(err.message);
  }
});