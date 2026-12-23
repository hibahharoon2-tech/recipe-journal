document.addEventListener('DOMContentLoaded', async () => {
  const form = document.getElementById('recipe-form');
  const heading = document.getElementById('form-heading');
  const saveBtn = document.getElementById('save-btn');
  const errorBox = document.getElementById('form-error');
  const ingredientsList = document.getElementById('ingredients-list');
  const addIngredientBtn = document.getElementById('add-ingredient-btn');

  // Protect page
  try {
    await apiRequest('/api/auth/me');
  } catch {
    window.location.href = '/login.html';
    return;
  }

  const params = new URLSearchParams(window.location.search);
  const editId = params.get('id');

  function showError(msg) {
    errorBox.textContent = msg;
    errorBox.classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function clearError() {
    errorBox.textContent = '';
    errorBox.classList.add('hidden');
  }

  // Create one dynamic ingredient row (Name + Quantity + Remove button)
  function addIngredientRow(name = '', quantity = '') {
    const row = document.createElement('div');
    row.className = 'ingredient-row';

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.placeholder = 'Ingredient (e.g., Garlic)';
    nameInput.value = name;
    nameInput.className = 'ing-name';

    const qtyInput = document.createElement('input');
    qtyInput.type = 'text';
    qtyInput.placeholder = 'Qty (e.g., 3 cloves)';
    qtyInput.value = quantity;
    qtyInput.className = 'ing-qty';

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn btn-danger btn-sm';
    removeBtn.textContent = 'Remove';
    removeBtn.addEventListener('click', () => row.remove());

    row.append(nameInput, qtyInput, removeBtn);
    ingredientsList.appendChild(row);
  }

  addIngredientBtn.addEventListener('click', () => addIngredientRow());

  // If editing an existing recipe (?id=...), load its data into the form
  if (editId) {
    heading.textContent = 'Edit Recipe';
    saveBtn.textContent = 'Update Recipe';
    document.title = 'Edit Recipe — Recipe Journal';

    try {
      const { recipe } = await apiRequest(`/api/recipes/${editId}`);
      form.title.value = recipe.title || '';
      form.description.value = recipe.description || '';
      form.category.value = recipe.category || 'Dinner';
      form.difficulty.value = recipe.difficulty || 'Easy';
      form.prep_time.value = recipe.prep_time ?? 0;
      form.cook_time.value = recipe.cook_time ?? 0;
      form.image_url.value = recipe.image_url || '';
      form.instructions.value = recipe.instructions || '';
      form.journal_notes.value = recipe.journal_notes || '';

      if (recipe.ingredients && recipe.ingredients.length) {
        recipe.ingredients.forEach((ing) => addIngredientRow(ing.name, ing.quantity));
      } else {
        addIngredientRow();
      }
    } catch (err) {
      showError(err.message);
    }
  } else {
    // Start with 2 blank ingredient rows for new recipes
    addIngredientRow();
    addIngredientRow();
  }

  // Handle form submit (POST for new, PUT for edit)
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearError();

    const title = form.title.value.trim();
    const instructions = form.instructions.value.trim();

    if (!title) {
      return showError('Please enter a recipe title.');
    }
    if (!instructions) {
      return showError('Please enter at least one instruction step.');
    }

    const ingredients = [];
    ingredientsList.querySelectorAll('.ingredient-row').forEach((row) => {
      const name = row.querySelector('.ing-name').value.trim();
      const quantity = row.querySelector('.ing-qty').value.trim();
      if (name) {
        ingredients.push({ name, quantity });
      }
    });

    const payload = {
      title,
      description: form.description.value.trim(),
      category: form.category.value,
      difficulty: form.difficulty.value,
      prep_time: Number(form.prep_time.value || 0),
      cook_time: Number(form.cook_time.value || 0),
      image_url: form.image_url.value.trim(),
      instructions,
      journal_notes: form.journal_notes.value.trim(),
      ingredients,
    };

    try {
      saveBtn.disabled = true;
      const method = editId ? 'PUT' : 'POST';
      const url = editId ? `/api/recipes/${editId}` : '/api/recipes';
      const { recipe } = await apiRequest(url, {
        method,
        body: JSON.stringify(payload),
      });
      window.location.href = `/recipe.html?id=${recipe.id}`;
    } catch (err) {
      showError(err.message);
      saveBtn.disabled = false;
    }
  });
});