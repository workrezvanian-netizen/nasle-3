/* ============================================================================
   NegarKhodro Gen-3 Smart Checkup Screen Controller
   Hosts the interactive Vehicle X-Ray Explorer moved from Notch Tab 2 ("خودرو").
   ============================================================================ */

(() => {
  const $ = (id) => document.getElementById(id);
  const screenHome = $('screenHome');
  const screenCheckup = $('screenCheckup');
  const btnOpenCheckup = $('btnOpenCheckup');
  const btnHome = $('chkBtnHome');

  if (!screenCheckup) return;

  function openCheckup() {
    screenHome.classList.remove('active');
    $('screenDiag')?.classList.remove('active');
    screenCheckup.classList.add('active');
    window.NelinVehicleExplorer?.reset();
    requestAnimationFrame(() => {
      window.NelinVehicleExplorer?.refresh();
    });
  }

  function closeToHome() {
    window.NelinVehicleExplorer?.reset();
    screenCheckup.classList.remove('active');
    screenHome.classList.add('active');
  }

  if (btnOpenCheckup) {
    btnOpenCheckup.addEventListener('click', openCheckup);
    btnOpenCheckup.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openCheckup();
      }
    });
  }
  if (btnHome) btnHome.addEventListener('click', closeToHome);

  // Only recess in non-docked modal mode; in docked mode dock.js keeps Checkup
  // live right beside the assistant panel!
  const isDockedMode = () => $('screenAgent')?.classList.contains('with-explorer');
  window.addEventListener('nelin-agent-opened', () => {
    if (!isDockedMode() && screenCheckup.classList.contains('active')) {
      screenCheckup.classList.add('depth-receded');
      screenCheckup.inert = true;
    }
  });
  window.addEventListener('nelin-agent-closed', () => {
    screenCheckup.classList.remove('depth-receded');
    screenCheckup.inert = false;
  });
})();
