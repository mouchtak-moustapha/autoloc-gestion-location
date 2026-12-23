function getReservations() {
  const raw = localStorage.getItem('autoloc_reservations');
  if(!raw) {
    const def = [
      { id:1, voitureId:2, clientId:1, dateDebut: '2026-06-10', dateFin: '2026-06-15', montantTotal: 1750, paiement:'paye' }
    ];
    localStorage.setItem('autoloc_reservations', JSON.stringify(def));
    return def;
  }
  return JSON.parse(raw);
}

function renderReservations() {
  const tbody = document.getElementById('reservationsTableBody');
  if(!tbody) return;
  tbody.innerHTML = '';

  const reservations = getReservations();
  const cars = typeof getCars === 'function' ? getCars() : [];
  const clients = typeof getClients === 'function' ? getClients() : [];

  reservations.forEach(res => {
    const car = cars.find(c => c.id === res.voitureId);
    const client = clients.find(c => c.id === res.clientId);
    
    const carLabel = car ? `${car.marque} ${car.modele}` : `ID: ${res.voitureId}`;
    const clientLabel = client ? `${client.nom.toUpperCase()} ${client.prenom}` : `ID: ${res.clientId}`;

    const row = document.createElement('tr');
    row.innerHTML = `
      <td><strong>#${res.id}</strong></td>
      <td>${carLabel}</td>
      <td>${clientLabel}</td>
      <td>${res.dateDebut}</td> 
      <td>${res.dateFin}</td> 
      <td><strong>${res.montantTotal} DH</strong></td>
      <td>
        <span class="badge ${res.paiement === 'paye' ? 'green' : 'red'}">
          ${res.paiement === 'paye' ? 'Payé' : 'Non Payé'} 
        </span>
      </td>
      <td>
        ${res.paiement !== 'paye' ? `<button class="btn btn-success btn-sm" onclick="triggerPaymentGate(${res.id}, ${res.montantTotal})"><i class="fa-solid fa-cash-register"></i> Payer</button>` : `<span class="subtext"><i class="fa-solid fa-circle-check"></i> Clôturé</span>`}
        <button class="btn btn-danger btn-sm" onclick="deleteReservationRequest(${res.id})"><i class="fa-solid fa-calendar-xmark"></i></button> 
      </td>
    `;
    tbody.appendChild(row);
  });
}

window.openModal = function(id) { document.getElementById(id)?.classList.add('active'); };
window.closeModal = function(id) { document.getElementById(id)?.classList.remove('active'); };

window.openReservationModal = function() {
  const carSelect = document.getElementById('resCar');
  const clientSelect = document.getElementById('resClient');
  
  if(carSelect) carSelect.innerHTML = (typeof getCars === 'function' ? getCars() : []).filter(c=>c.disponible).map(c=>`<option value="${c.id}">${c.marque} ${c.modele} (${c.prixJour} DH/J)</option>`).join(''); 
  if(clientSelect) clientSelect.innerHTML = (typeof getClients === 'function' ? getClients() : []).map(c=>`<option value="${c.id}">${c.nom.toUpperCase()} ${c.prenom}</option>`).join(''); 
  
  document.getElementById('reservationForm').reset();
  const livePriceElement = document.getElementById('livePrice');
  if(livePriceElement) livePriceElement.textContent = "0.00 DH";
  openModal('reservationModal');
};

function updateLivePrice() {
  const carId = parseInt(document.getElementById('resCar').value);
  const startStr = document.getElementById('resDebut').value;
  const endStr = document.getElementById('resFin').value;
  
  if(!carId || !startStr || !endStr) return;

  const car = typeof getCars === 'function' ? getCars().find(c => c.id === carId) : null;
  const start = new Date(startStr);
  const end = new Date(endStr);
  
  const diffMs = end - start;
  const days = Math.round(diffMs / (1000 * 60 * 60 * 24)); 

  const livePriceElement = document.getElementById('livePrice');
  if(!livePriceElement) return;

  if(days > 0 && car) {
    livePriceElement.textContent = (days * car.prixJour) + " DH"; 
  } else {
    livePriceElement.textContent = "Dates invalides";
  }
}

function applyTheme(theme) {
  if (theme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark'); 
  } else {
    document.documentElement.removeAttribute('data-theme');
  }
  const icon = document.querySelector('#themeToggle i');
  if(icon) icon.className = theme === 'dark' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
  localStorage.setItem('autoloc_theme', theme);
}

window.showToast = function(type, title, message) {
  const container = document.getElementById('toastContainer');
  if(!container) return;
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.innerHTML = `<div class="toast-content"><strong>${title}</strong><span>${message}</span></div>`;
  container.appendChild(t);
  setTimeout(() => t.remove(), 3000);
};

let _confirmCall = null;
window.confirmAction = function(msg, callback) {
  const txt = document.getElementById('confirmText');
  if(txt) txt.textContent = msg;
  _confirmCall = callback;
  openModal('confirmModal');
};

window.deleteReservationRequest = function(id) {
  confirmAction('Voulez-vous vraiment supprimer cet élément ?', () => {
    const allRes = getReservations();
    const target = allRes.find(r => r.id === id);
    const remaining = allRes.filter(r => r.id !== id);
    localStorage.setItem('autoloc_reservations', JSON.stringify(remaining));

    if (target && typeof getCars === 'function') {
      const stillRented = remaining.some(r => r.voitureId === target.voitureId);
      if (!stillRented) {
        const cars = getCars().map(c =>
          c.id === target.voitureId ? { ...c, disponible: true } : c
        );
        localStorage.setItem('autoloc_cars', JSON.stringify(cars));
        if (typeof renderCars === 'function') renderCars();
      }
    }

    renderReservations();
    if (typeof updateDashboardStats === 'function') updateDashboardStats();
    showToast('success', '✓ Suppression réussie', 'Réservation effacée.');
  });
};

window.exportPDF = function() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  doc.text("AutoLoc - Rapport des Réservations", 14, 15);
  
  const headers = ["ID", "Voiture ID", "Client ID", "Début", "Fin", "Montant"];
  const body = getReservations().map(r => [r.id, r.voitureId, r.clientId, r.dateDebut, r.dateFin, r.montantTotal + ' DH']);
  
  doc.autoTable({ head: [headers], body: body, startY: 22 });
  doc.save('reservations-autoloc.pdf'); 
};

window.exportExcel = function() {
  const ws = XLSX.utils.json_to_sheet(getReservations());
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Reservations");
  XLSX.writeFile(wb, "reservations-autoloc.xlsx"); 
};

document.addEventListener('DOMContentLoaded', () => {
  if(!window.location.pathname.includes('dashboard.html')) return;

  if(localStorage.getItem('autoloc_logged_in') !== 'true') { 
    window.location.href = 'index.html'; 
    return; 
  }

  applyTheme(localStorage.getItem('autoloc_theme') || 'light');

  const themeToggle = document.getElementById('themeToggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      applyTheme(isDark ? 'light' : 'dark');
    });
  }

  const navToggle = document.getElementById('navToggle');
  const navLinksBox = document.querySelector('.nav-links');
  navToggle?.addEventListener('click', () => {
  navLinksBox?.classList.toggle('open');
});

  document.getElementById('logoutBtn')?.addEventListener('click', (e) => {
    e.preventDefault();
    if(confirm("Voulez-vous vraiment vous déconnecter ?")) {
      localStorage.removeItem('autoloc_logged_in'); 
      window.location.href = 'index.html';
    }
  });

  document.getElementById('resCar')?.addEventListener('change', updateLivePrice);
  document.getElementById('resDebut')?.addEventListener('input', updateLivePrice);
  document.getElementById('resFin')?.addEventListener('input', updateLivePrice);

  document.querySelectorAll('[data-close-modal]').forEach(b => {
    b.addEventListener('click', () => closeModal(b.getAttribute('data-close-modal')));
  });
  document.getElementById('confirmYes')?.addEventListener('click', () => {
    if(_confirmCall) _confirmCall();
    closeModal('confirmModal');
  });

  renderReservations();
  if(typeof updateDashboardStats === 'function') updateDashboardStats();

  const navLinks = document.querySelectorAll('.nav-link[data-section]');
  const contentSections = document.querySelectorAll('main section, body > section, .dashboard-section, section');

  if (navLinks.length > 0) {
    navLinks.forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        
        const targetSectionId = link.getAttribute('data-section');
        console.log("Switching to section:", targetSectionId);

        contentSections.forEach(section => {
          if (section.id === targetSectionId) {
            section.style.display = 'block';
            section.classList.add('fade-in-animation'); 
          } else {
            section.style.display = 'none';
            section.classList.remove('fade-in-animation');
          }
        });

        navLinks.forEach(l => l.classList.remove('active'));
        link.classList.add('active');
      });
    });
  }

  document.getElementById('reservationForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const carId = parseInt(document.getElementById('resCar').value);
    const clientId = parseInt(document.getElementById('resClient').value);
    const startStr = document.getElementById('resDebut').value;
    const endStr = document.getElementById('resFin').value;

    if(!carId || !clientId || !startStr || !endStr || new Date(endStr) <= new Date(startStr)) {
      showToast('error', 'Invalide', 'Vérifiez les dates saisies.');
      return;
    }

    const car = getCars().find(c => c.id === carId);
    const days = Math.round((new Date(endStr) - new Date(startStr)) / (1000*60*60*24));
    const total = days * car.prixJour;

    const list = getReservations();
    const newId = list.length ? Math.max(...list.map(r=>r.id)) + 1 : 1;
    
    list.push({ id: newId, voitureId: carId, clientId, dateDebut: startStr, dateFin: endStr, montantTotal: total, paiement: 'non-paye' });
    localStorage.setItem('autoloc_reservations', JSON.stringify(list));

    let allCars = getCars();
    allCars = allCars.map(c => c.id === carId ? { ...c, disponible: false } : c);
    localStorage.setItem('autoloc_cars', JSON.stringify(allCars));

    if(typeof renderCars === 'function') renderCars();
    renderReservations();
    if(typeof updateDashboardStats === 'function') updateDashboardStats();
    closeModal('reservationModal');
    showToast('success', '✓ Réservation créée', 'Enregistrement sécurisé.');
  });
});