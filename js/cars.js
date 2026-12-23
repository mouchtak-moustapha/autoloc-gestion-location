const DEFAULT_CARS = [
  { id: 1, marque: 'Dacia', modele: 'Logan', annee: 2022, immatriculation: '12345-A-12', prixJour: 300, disponible: true },
  { id: 2, marque: 'Renault', modele: 'Clio', annee: 2023, immatriculation: '54321-B-6', prixJour: 350, disponible: false },
  { id: 3, marque: 'Hyundai', modele: 'Tucson', annee: 2021, immatriculation: '78965-D-25', prixJour: 600, disponible: true },
  { id: 4, marque: 'Peugeot', modele: '208', annee: 2024, immatriculation: '11223-W-9', prixJour: 380, disponible: true },
  { id: 5, marque: 'Toyota', modele: 'Yaris', annee: 2020, immatriculation: '45678-A-77', prixJour: 320, disponible: false }
];

function getCars() {
  const raw = localStorage.getItem('autoloc_cars');
  return raw ? JSON.parse(raw) : [];
}

function saveCars(carsList) {
  localStorage.setItem('autoloc_cars', JSON.stringify(carsList));
  if (typeof updateDashboardStats === 'function') updateDashboardStats();
}

async function initCarsData() {
  const raw = localStorage.getItem('autoloc_cars');
  const parsed = raw ? JSON.parse(raw) : [];

  if (!raw || parsed.length === 0) {
    try {
      const response = await fetch('data/cars.json');
      if (!response.ok) throw new Error('Erreur lors du chargement du JSON');
      const defaultCars = await response.json();
      localStorage.setItem('autoloc_cars', JSON.stringify(defaultCars));
    } catch (error) {
      console.warn('Fallback cars utilisé (lancez via Live Server pour fetch JSON):', error);
      localStorage.setItem('autoloc_cars', JSON.stringify(DEFAULT_CARS));
    }
  }

  renderCars();
  if (typeof updateDashboardStats === 'function') updateDashboardStats();
}

function renderCars(filterText = '') {
  const tbody = document.getElementById('carsTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';

  const cars = getCars();
  const q = filterText.trim().toLowerCase();
  const filtered = cars.filter(c =>
    !q ||
    c.marque.toLowerCase().includes(q) ||
    c.modele.toLowerCase().includes(q) ||
    c.immatriculation.toLowerCase().includes(q)
  );

  filtered.forEach(car => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td><strong>#${car.id}</strong></td>
      <td>${car.marque}</td>
      <td>${car.modele}</td>
      <td>${car.annee}</td>
      <td><code>${car.immatriculation}</code></td>
      <td>${car.prixJour} DH</td>
      <td>
        <span class="badge ${car.disponible ? 'green' : 'red'}">
          <i class="fa-solid ${car.disponible ? 'fa-check' : 'fa-lock'}"></i>
          ${car.disponible ? 'Disponible' : 'Louée'}
        </span>
      </td>
      <td>
        <button class="btn btn-secondary btn-sm" onclick="editCar(${car.id})" title="Modifier"><i class="fa-solid fa-pen"></i></button>
        <button class="btn btn-danger btn-sm" onclick="deleteCarRequest(${car.id})" title="Supprimer"><i class="fa-solid fa-trash"></i></button>
      </td>
    `;
    tbody.appendChild(row);
  });
}

window.openCarModal = function(id = null) {
  const modal = document.getElementById('carModal');
  const form = document.getElementById('carForm');
  if (!modal || !form) return;

  form.reset();
  document.getElementById('carId').value = '';
  document.getElementById('carModalTitle').textContent = 'Ajouter une voiture';

  if (id) {
    document.getElementById('carModalTitle').textContent = 'Modifier la voiture';
    const car = getCars().find(c => c.id === id);
    if (car) {
      document.getElementById('carId').value = car.id;
      document.getElementById('carMarque').value = car.marque;
      document.getElementById('carModele').value = car.modele;
      document.getElementById('carAnnee').value = car.annee;
      document.getElementById('carImmatriculation').value = car.immatriculation;
      document.getElementById('carPrix').value = car.prixJour;
      document.getElementById('carDispo').value = String(car.disponible);
    }
  }
  modal.classList.add('active');
};

window.editCar = function(id) { openCarModal(id); };

window.deleteCarRequest = function(id) {
  const remove = () => {
    const cars = getCars().filter(c => c.id !== id);
    saveCars(cars);
    renderCars(document.getElementById('searchCar')?.value || '');
    if (typeof showToast === 'function') showToast('success', 'Suppression réussie', 'Le véhicule a été retiré.');
  };

  if (typeof confirmAction === 'function') {
    confirmAction('Voulez-vous vraiment supprimer cet élément ?', remove);
  } else if (confirm('Voulez-vous vraiment supprimer cet élément ?')) {
    remove();
  }
};

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('carsTableBody') || document.getElementById('dashboard-section')) {
    initCarsData();
  }

  document.getElementById('searchCar')?.addEventListener('input', (e) => {
    renderCars(e.target.value);
  });

  document.getElementById('carForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('carId').value;
    const marque = document.getElementById('carMarque').value.trim();
    const modele = document.getElementById('carModele').value.trim();
    const annee = parseInt(document.getElementById('carAnnee').value, 10);
    const immat = document.getElementById('carImmatriculation').value.trim();
    const prix = parseFloat(document.getElementById('carPrix').value);
    const dispo = document.getElementById('carDispo').value === 'true';

    const currentYear = new Date().getFullYear();
    if (!marque || !modele || isNaN(annee) || annee < 2000 || annee > currentYear || !immat || isNaN(prix) || prix <= 0) {
      if (typeof showToast === 'function') showToast('error', 'Formulaire Invalide', 'Veuillez respecter les critères de validation.');
      return;
    }

    let cars = getCars();
    if (id) {
      cars = cars.map(c => c.id == id ? { id: parseInt(id, 10), marque, modele, annee, immatriculation: immat, prixJour: prix, disponible: dispo } : c);
      if (typeof showToast === 'function') showToast('success', 'Voiture modifiée', 'Mise à jour effectuée avec succès.');
    } else {
      const newId = cars.length ? Math.max(...cars.map(c => c.id)) + 1 : 1;
      cars.push({ id: newId, marque, modele, annee, immatriculation: immat, prixJour: prix, disponible: dispo });
      if (typeof showToast === 'function') showToast('success', '✓ Voiture ajoutée', 'Le véhicule est prêt.');
    }

    saveCars(cars);
    renderCars(document.getElementById('searchCar')?.value || '');
    if (typeof closeModal === 'function') closeModal('carModal');
  });
});