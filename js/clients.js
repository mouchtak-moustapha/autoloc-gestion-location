

function getClients() {
  const raw = localStorage.getItem('autoloc_clients');
  if(!raw) {
    const defaultClients = [
      { id:1, nom:'El Amrani', prenom:'Sara', telephone:'0612345678', email:'sara.elamrani@gmail.com', permis:'B452178' },
      { id:2, nom:'Bennani', prenom:'Yassine', telephone:'0698765432', email:'y.bennani@gmail.com', permis:'B998211' }
    ];
    localStorage.setItem('autoloc_clients', JSON.stringify(defaultClients));
    return defaultClients;
  }
  return JSON.parse(raw);
}

function saveClients(list) {
  localStorage.setItem('autoloc_clients', JSON.stringify(list));
  if(typeof updateDashboardStats === 'function') updateDashboardStats();
}

function renderClients(filterText = '') {
  const tbody = document.getElementById('clientsTableBody');
  if(!tbody) return;
  tbody.innerHTML = '';

  const clients = getClients();
  
  const filtered = clients.filter(c => 
    c.nom.toLowerCase().includes(filterText.toLowerCase()) || 
    c.prenom.toLowerCase().includes(filterText.toLowerCase()) || 
    c.email.toLowerCase().includes(filterText.toLowerCase())
  );

  filtered.forEach(client => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td><strong>#${client.id}</strong></td> 
      <td>${client.nom.toUpperCase()} ${client.prenom}</td> 
      <td>${client.telephone}</td> 
      <td>${client.email}</td> 
      <td><span class="badge" style="background:rgba(0,0,0,0.05);color:var(--text-main)">${client.permis}</span></td> 
      <td>
        <button class="btn btn-secondary btn-sm" onclick="editClient(${client.id})"><i class="fa-solid fa-user-pen"></i></button>
        <button class="btn btn-danger btn-sm" onclick="deleteClientRequest(${client.id})"><i class="fa-solid fa-user-xmark"></i></button> 
      </td>
    `;
    tbody.appendChild(row);
  });
}

window.openClientModal = function(id = null) {
  const modal = document.getElementById('clientModal');
  const form = document.getElementById('clientForm');
  if(!form || !modal) return;
  form.reset();
  document.getElementById('clientId').value = '';
  document.getElementById('clientModalTitle').textContent = "Ajouter un client";

  if(id) {
    document.getElementById('clientModalTitle').textContent = "Modifier la fiche client";
    const cl = getClients().find(c => c.id === id);
    if(cl) {
      document.getElementById('clientId').value = cl.id;
      document.getElementById('clientNom').value = cl.nom;
      document.getElementById('clientPrenom').value = cl.prenom;
      document.getElementById('clientPhone').value = cl.telephone;
      document.getElementById('clientEmail').value = cl.email;
      document.getElementById('clientPermis').value = cl.permis;
    }
  }
  modal.classList.add('active');
};

window.editClient = function(id) { openClientModal(id); };

window.deleteClientRequest = function(id) {
  if(typeof confirmAction === 'function') {
    confirmAction("Voulez-vous vraiment supprimer cet élément ?", () => {
      let cls = getClients();
      cls = cls.filter(c => c.id !== id);
      saveClients(cls);
      renderClients();
      if(typeof showToast === 'function') showToast('success', 'Suppression réussie', 'Le compte client a été purgé.');
    });
  } else {
    if(confirm("Voulez-vous vraiment supprimer cet élément ?")) {
      let cls = getClients();
      cls = cls.filter(c => c.id !== id);
      saveClients(cls);
      renderClients();
    }
  }
};

document.addEventListener('DOMContentLoaded', () => {
  renderClients();

  document.getElementById('searchClient')?.addEventListener('input', (e) => {
    renderClients(e.target.value); 
  });

  document.getElementById('clientForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('clientId').value;
    const nom = document.getElementById('clientNom').value.trim();
    const prenom = document.getElementById('clientPrenom').value.trim();
    const phone = document.getElementById('clientPhone').value.trim();
    const email = document.getElementById('clientEmail').value.trim();
    const permis = document.getElementById('clientPermis').value.trim();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if(nom.length < 3 || prenom.length < 1 || phone.length < 10 || !emailRegex.test(email) || !permis) { 
      if(typeof showToast === 'function') showToast('error', 'Erreur de saisie', 'Veuillez vérifier les contraintes réglementaires.');
      return;
    }

    let cls = getClients();
    if(id) {
      cls = cls.map(c => c.id == id ? { id: parseInt(id), nom, prenom, telephone: phone, email, permis } : c); 
      if(typeof showToast === 'function') showToast('success', 'Client mis à jour', 'Sauvegarde validée.');
    } else {
      const newId = cls.length ? Math.max(...cls.map(c => c.id)) + 1 : 1;
      cls.push({ id: newId, nom, prenom, telephone: phone, email, permis });
      if(typeof showToast === 'function') showToast('success', '✓ Client ajouté', 'Fiche opérationnelle.');
    }

    saveClients(cls);
    renderClients();
    if(typeof closeModal === 'function') closeModal('clientModal');
  });
});