
const DEMO_EMAIL = "admin@location.com";
const DEMO_PASSWORD = "Admin123"; 

const STORAGE_KEYS = {
  auth: 'autoloc_logged_in'
};

document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('loginForm');
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const confirmPasswordInput = document.getElementById('confirmPassword');
  
  const alertBox = document.getElementById('loginAlert') || createAlertElement();
  const alertText = alertBox.querySelector('.alert-text') || alertBox;

  if (!loginForm) {
    console.error("⚠️ Formulaire 'loginForm' introuvable dans l'HTML. Vérifie l'id du <form>.");
    return;
  }

  document.querySelectorAll('.toggle-password').forEach(btn => {
  btn.addEventListener('click', () => {
    const targetId = btn.getAttribute('data-toggle');
    const input = document.getElementById(targetId);
    if (!input) return;
    const isPass = input.type === 'password';
    input.type = isPass ? 'text' : 'password';
    const icon = btn.querySelector('i');
    if (icon) icon.className = isPass ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye';
  });
});

  if(emailInput) {
    emailInput.addEventListener('input', () => validateEmail(emailInput));
  }
  if(passwordInput) {
    passwordInput.addEventListener('input', () => validatePassword(passwordInput));
  }
  if(confirmPasswordInput) {
    confirmPasswordInput.addEventListener('input', () => validateMatch(passwordInput, confirmPasswordInput));
  }

  loginForm.addEventListener('submit', (e) => {
    e.preventDefault(); 

    const emailVal = emailInput.value.trim();
    const passwordVal = passwordInput.value;
    const confirmPasswordVal = confirmPasswordInput ? confirmPasswordInput.value : '';

    let isValid = true;

    if (!emailVal) {
      showInputError(emailInput, "L'adresse email est obligatoire.");
      isValid = false;
    } else if (!isValidEmailFormat(emailVal)) {
      showInputError(emailInput, "Le format de l'email est invalide.");
      isValid = false;
    } else {
      clearInputError(emailInput);
    }

    if (!passwordVal) {
      showInputError(passwordInput, "Le mot de passe est obligatoire.");
      isValid = false;
    } else if (passwordVal.length < 8) {
      showInputError(passwordInput, "Le mot de passe doit contenir au moins 8 caractères.");
      isValid = false;
    } else {
      clearInputError(passwordInput);
    }

    if (confirmPasswordInput) {
      if (!confirmPasswordVal) {
        showInputError(confirmPasswordInput, "Veuillez confirmer votre mot de passe.");
        isValid = false;
      } else if (passwordVal !== confirmPasswordVal) {
        showInputError(confirmPasswordInput, "Les deux mots de passe ne correspondent pas.");
        isValid = false;
      } else {
        clearInputError(confirmPasswordInput);
      }
    }

    if (!isValid) {
      showAlert("error", "Veuillez corriger les erreurs de validation.");
      return;
    }

    if (emailVal.toLowerCase() === DEMO_EMAIL.toLowerCase() && passwordVal === DEMO_PASSWORD) {
      
      alertBox.className = "login-alert success show";
      alertText.textContent = "Connexion réussie! Redirection...";
      
      localStorage.setItem(STORAGE_KEYS.auth, 'true');
      
      console.log("✓ Authentification réussie. Passage vers dashboard.html");

      setTimeout(() => { 
        window.location.href = 'dashboard.html'; 
      }, 800);

    } else {
      alertBox.className = "login-alert error show";
      alertText.textContent = "Identifiants invalides (Email ou Mot de passe incorrect).";
      
      console.warn("❌ Échec d'authentification.");
    }
  });
});


function isValidEmailFormat(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

function validateEmail(input) {
  const val = input.value.trim();
  if(!val) {
    showInputError(input, "L'email est obligatoire.");
  } else if(!isValidEmailFormat(val)) {
    showInputError(input, "Format email invalide (ex: admin@location.com).");
  } else {
    clearInputError(input);
  }
}

function validatePassword(input) {
  const val = input.value;
  if(!val) {
    showInputError(input, "Le mot de passe est obligatoire.");
  } else if(val.length < 8) {
    showInputError(input, "Minimum 8 caractères requis.");
  } else {
    clearInputError(input);
  }
}

function validateMatch(passInput, confirmInput) {
  if(passInput.value !== confirmInput.value) {
    showInputError(confirmInput, "Les mots de passe ne sont pas identiques.");
  } else {
    clearInputError(confirmInput);
  }
}

function showInputError(input, message) {
  const group = input.parentElement;
  group.classList.add('has-error');
  let errorMsg = group.querySelector('.error-message');
  if (!errorMsg) {
    errorMsg = document.createElement('span');
    errorMsg.className = 'error-message';
    group.appendChild(errorMsg);
  }
  errorMsg.textContent = message;
}

function clearInputError(input) {
  const group = input.parentElement;
  group.classList.remove('has-error');
  const errorMsg = group.querySelector('.error-message');
  if (errorMsg) {
    errorMsg.remove();
  }
}

function createAlertElement() {
  const box = document.createElement('div');
  box.id = "loginAlert";
  box.className = "login-alert";
  
  const text = document.createElement('span');
  text.className = "alert-text";
  box.appendChild(text);
  
  const form = document.getElementById('loginForm');
  if(form) form.insertBefore(box, form.firstChild);
  
  return box;
}

function showAlert(type, message) {
  const alertBox = document.getElementById('loginAlert');
  if(alertBox) {
    alertBox.className = `login-alert ${type} show`;
    const text = alertBox.querySelector('.alert-text') || alertBox;
    text.textContent = message;
  }
}