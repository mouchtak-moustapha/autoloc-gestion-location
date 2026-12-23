/* =========================================================
   AutoLoc — payment.js (Finances & Passerelle Bancaire & Stats)
   ========================================================= */

function formatCurrency(amount){
  return (Number(amount) || 0).toLocaleString('fr-FR', { minimumFractionDigits:2 }) + ' DH';
}

window.triggerPaymentGate = function(reservationId, totalAmount) {
  document.getElementById('payResId').value = reservationId;
  document.getElementById('payAmountTarget').textContent = formatCurrency(totalAmount);
  
  document.getElementById('paymentForm').reset();
  if(typeof openModal === 'function') openModal('paymentModal');
};

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('paymentForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const resId = parseInt(document.getElementById('payResId').value);
    const cardNum = document.getElementById('cardNum').value.replace(/\s+/g, '');
    const cvv = document.getElementById('cardCvv').value;
    const expDate = document.getElementById('cardExp').value;

    if(cardNum.length !== 16 || isNaN(cardNum)) { 
      if(typeof showToast === 'function') showToast('error', 'Échec', 'Numéro de carte bancaire incorrect (16 chiffres requis).');
      return;
    }
    if(cvv.length !== 3 || isNaN(cvv)) { 
      if(typeof showToast === 'function') showToast('error', 'Échec', 'CVV non valide (3 chiffres requis).');
      return;
    }
    if(!expDate) {
      if(typeof showToast === 'function') showToast('error', 'Échec', "Date d'expiration obligatoire.");
      return;
    }

    const today = new Date();
    const selectedExp = new Date(expDate + '-01');
    if(selectedExp < new Date(today.getFullYear(), today.getMonth(), 1)) { 
      if(typeof showToast === 'function') showToast('error', 'Paiement refusé', 'La carte bancaire est expirée.');
      return;
    }

    if(typeof getReservations === 'function') {
      let reservations = getReservations();
      reservations = reservations.map(r => r.id === resId ? { ...r, paiement: 'paye' } : r);
      localStorage.setItem('autoloc_reservations', JSON.stringify(reservations));
      if(typeof renderReservations === 'function') renderReservations();
    }

    if(typeof showToast === 'function') showToast('success', '✓ Paiement effectué', 'Paiement effectué avec succès.');
    if(typeof closeModal === 'function') closeModal('paymentModal');
    if(typeof updateDashboardStats === 'function') updateDashboardStats();
  });
});

window.updateDashboardStats = function() {
  if(!document.getElementById('dashboard-section')) return;

  const cars = typeof getCars === 'function' ? getCars() : [];
  const clients = typeof getClients === 'function' ? getClients() : [];
  const reservations = typeof getReservations === 'function' ? getReservations() : [];

  const totalCars = cars.length; 
  const availableCars = cars.filter(c => c.disponible).length; 
  const rentedCars = cars.filter(c => !c.disponible).length; 
  const revenue = reservations.filter(r => r.paiement === 'paye').reduce((sum, r) => sum + r.montantTotal, 0); 

  document.getElementById('statTotalCars').textContent = totalCars; 
  document.getElementById('statAvailableCars').textContent = availableCars; 
  document.getElementById('statRentedCars').textContent = rentedCars; 
  document.getElementById('statClients').textContent = clients.length; 
  document.getElementById('statReservations').textContent = reservations.length; 
  document.getElementById('statRevenue').textContent = formatCurrency(revenue); 

  const tx = totalCars ? Math.round((rentedCars / totalCars) * 100) : 0;
  const bar = document.getElementById('occupationFill');
  const lbl = document.getElementById('occupationLabel');
  if(bar) bar.style.width = tx + '%';
  if(lbl) lbl.textContent = `${tx}% de la flotte est actuellement engagée sur le terrain.`;

  const recentBox = document.getElementById('recentReservations');
  if(recentBox) {
    const sorted = [...reservations].sort((a,b) => b.id - a.id).slice(0, 3);
    if(!sorted.length) {
      recentBox.innerHTML = '<p class="subtext">Aucun mouvement récent.</p>';
    } else {
      recentBox.innerHTML = sorted.map(r => {
        const vr = cars.find(c => c.id === r.voitureId);
        const cl = clients.find(c => c.id === r.clientId);
        return `
          <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid rgba(0,0,0,0.04)">
            <span style="font-size:0.88rem">${vr ? vr.marque : 'Voiture'} ➜ ${cl ? cl.nom : 'Client'}</span>
            <span class="badge ${r.paiement === 'paye' ? 'green' : 'red'}">${r.paiement === 'paye' ? 'Réglé' : 'Attente'}</span>
          </div>`;
      }).join('');
    }
  }
};