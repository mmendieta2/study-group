// Shared form handling: Log in, Create account, Post a session.

// On submit, passes the form's fields as an object to onSubmit(data).
// If onSubmit throws, the error message is shown under the field it is about
// ('Email is not valid' goes under the email box), or in the form's .form-error box.
export function handleForm(form, onSubmit) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearErrors(form);
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true; // stops double submits while waiting for the server
    try {
      await onSubmit(Object.fromEntries(new FormData(form)));
    } catch (err) {
      showError(form, err.message);
    } finally {
      button.disabled = false;
    }
  });
}

function showError(form, message) {
  const field = [...form.elements].find((el) => el.name && message.toLowerCase().startsWith(el.name));
  if (!field) {
    const box = form.querySelector('.form-error');
    box.textContent = message;
    box.hidden = false;
    return;
  }
  field.setAttribute('aria-invalid', 'true');
  field.insertAdjacentHTML('afterend', '<span class="field-error error" role="alert"></span>');
  field.nextElementSibling.textContent = message;
  field.focus();
}

function clearErrors(form) {
  form.querySelector('.form-error').hidden = true;
  form.querySelectorAll('.field-error').forEach((el) => el.remove());
  form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
}
