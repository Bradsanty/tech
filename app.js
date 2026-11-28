const STORAGE_KEY = 'techdiagnostic_reports';
let currentStep = 1;

const $ = (selector, context = document) => context.querySelector(selector);
const $$ = (selector, context = document) => [...context.querySelectorAll(selector)];

function getReports() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
}

function saveReport(report) {
  const reports = getReports();
  reports.unshift(report);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(reports.slice(0, 50)));
}

function showView(viewName) {
  $$('.view').forEach(view => view.classList.remove('active'));
  $(`#${viewName}View`)?.classList.add('active');
  $$('.nav-item').forEach(item => item.classList.remove('active'));
  $(`.nav-item[data-view="${viewName}"]`)?.classList.add('active');

  const titles = {
    panel: ['Centro de soporte', 'Panel principal'],
    diagnosis: ['Nuevo caso', 'Nuevo diagnóstico'],
    clients: ['Base de datos', 'Clientes'],
    reports: ['Historial', 'Reportes']
  };
  if (titles[viewName]) {
    $('#pageEyebrow').textContent = titles[viewName][0];
    $('#pageTitle').textContent = titles[viewName][1];
  }
  $('.sidebar')?.classList.remove('open');
  if (viewName === 'panel') renderRecent();
  if (viewName === 'clients') renderClients();
  if (viewName === 'reports') renderReports();
}

function startDiagnosis(device) {
  if (device) {
    const radio = $(`input[name="device"][value="${CSS.escape(device)}"]`);
    if (radio) radio.checked = true;
  }
  resetDiagnosis();
  if (device) {
    const radio = $(`input[name="device"][value="${CSS.escape(device)}"]`);
    if (radio) radio.checked = true;
  }
  showView('diagnosis');
  updateSummary();
}

function resetDiagnosis() {
  currentStep = 1;
  $('#diagnosisForm').reset();
  $$('.step').forEach(step => step.classList.remove('active'));
  $('.step[data-step="1"]').classList.add('active');
  $('#backButton').disabled = true;
  $('#nextButton').innerHTML = 'Continuar <span>→</span>';
  updateProgress();
}

function updateProgress() {
  const total = 5;
  const percent = Math.round((currentStep / total) * 100);
  $('#stepLabel').textContent = currentStep === 5 ? 'Diagnóstico completo' : `Paso ${currentStep} de 4`;
  $('#progressPercent').textContent = `${percent}%`;
  $('#progressBar').style.width = `${percent}%`;
}

function goToStep(step) {
  $$('.step').forEach(el => el.classList.remove('active'));
  $(`.step[data-step="${step}"]`)?.classList.add('active');
  currentStep = step;
  $('#backButton').disabled = step === 1;
  $('#nextButton').innerHTML = step === 5 ? 'Nuevo diagnóstico <span>↻</span>' : 'Continuar <span>→</span>';
  updateProgress();
}

function validateCurrentStep() {
  if (currentStep === 1 && !$('input[name="device"]:checked')) {
    showToast('Selecciona el tipo de equipo');
    return false;
  }
  if (currentStep === 2 && !$('input[name="symptom"]:checked')) {
    showToast('Selecciona al menos un síntoma');
    return false;
  }
  return true;
}

function checkedValues(name) {
  return $$(`input[name="${name}"]:checked`).map(input => input.value);
}

function updateSummary() {
  const device = $('input[name="device"]:checked')?.value;
  const client = $('#clientName').value.trim();
  const symptoms = checkedValues('symptom');
  const duration = $('input[name="duration"]:checked')?.value;
  $('#summaryDevice').textContent = device || 'Equipo por seleccionar';
  $('#summaryClient').textContent = client || 'Sin nombre';
  $('#summarySymptoms').textContent = symptoms.length ? symptoms.map(formatSymptom).join(', ') : 'Sin registrar';
  $('#summaryDuration').textContent = duration || 'Sin registrar';
}

function formatSymptom(value) {
  const labels = {
    'no-enciende': 'No enciende', 'pantalla-negra': 'Sin imagen', reinicios: 'Se reinicia',
    lentitud: 'Funciona lento', ruidos: 'Ruidos extraños', calentamiento: 'Se calienta',
    pitidos: 'Hace pitidos', perifericos: 'Falla periférico'
  };
  return labels[value] || value;
}

function generateDiagnosis() {
  const symptoms = checkedValues('symptom');
  const device = $('input[name="device"]:checked')?.value || 'Equipo';
  const description = $('#failureDescription').value.trim();
  let problem, resultDescription, actions, score;

  if (symptoms.includes('pitidos') || (symptoms.includes('no-enciende') && symptoms.includes('reinicios'))) {
    problem = 'Posible falla en memoria RAM';
    resultDescription = 'Los síntomas son compatibles con problemas de memoria, suciedad en los contactos o una incompatibilidad entre módulos.';
    actions = ['Apagar y desconectar el equipo', 'Limpiar los módulos y contactos con cuidado', 'Probar la memoria RAM por separado', 'Solicitar medición y reemplazo si persiste'];
    score = 88;
  } else if (symptoms.includes('no-enciende') && (symptoms.includes('pantalla-negra') || symptoms.includes('ruidos'))) {
    problem = 'Posible falla de alimentación';
    resultDescription = 'La ausencia de arranque puede estar relacionada con la fuente de poder, el cableado interno o el interruptor de encendido.';
    actions = ['Verificar cables y enchufe', 'Probar con una toma y cargador conocidos', 'Revisar la fuente de alimentación', 'Evitar pruebas internas sin equipo adecuado'];
    score = 82;
  } else if (symptoms.includes('lentitud') || symptoms.includes('calentamiento')) {
    problem = 'Posible saturación o sobrecalentamiento';
    resultDescription = 'El equipo podría tener almacenamiento saturado, exceso de procesos, ventilación obstruida o acumulación de polvo.';
    actions = ['Cerrar aplicaciones innecesarias', 'Revisar espacio libre y temperatura', 'Limpiar entradas de ventilación', 'Actualizar sistema y controladores'];
    score = 78;
  } else if (symptoms.includes('pantalla-negra') || symptoms.includes('reinicios')) {
    problem = 'Posible falla de video o sistema operativo';
    resultDescription = 'Puede existir una anomalía en el sistema gráfico, el monitor, los controladores o el almacenamiento de arranque.';
    actions = ['Reiniciar y probar modo seguro', 'Reconectar o cambiar el cable de video', 'Actualizar o revertir controladores', 'Revisar discos y archivos del sistema'];
    score = 75;
  } else if (symptoms.includes('perifericos')) {
    problem = 'Posible falla periférica o de conexión';
    resultDescription = 'El síntoma apunta a un puerto, controlador o periférico específico más que a una falla crítica interna.';
    actions = ['Probar el periférico en otro equipo', 'Cambiar cable o puerto', 'Actualizar controladores', 'Desactivar accesorios que no sean necesarios'];
    score = 72;
  } else {
    problem = 'Revisión técnica general requerida';
    resultDescription = 'La combinación de síntomas no permite identificar una causa única. Se recomienda una revisión secuencial básica.';
    actions = ['Registrar cuándo ocurre exactamente', 'Revisar cables y conexiones', 'Actualizar el sistema y controladores', 'Solicitar una inspección profesional'];
    score = 68;
  }

  $('#resultTitle').textContent = `Para tu ${device}`;
  $('#scoreValue').textContent = `${score}%`;
  $('#resultProblem').textContent = problem;
  $('#resultDescription').textContent = description ? `${resultDescription} Observación registrada: “${description}”.` : resultDescription;
  $('#resultActions').innerHTML = actions.map(action => `<li>${action}</li>`).join('');

  const report = {
    id: Date.now(),
    device,
    client: $('#clientName').value.trim() || 'Cliente sin nombre',
    symptoms,
    problem,
    score,
    date: new Date().toISOString()
  };
  saveReport(report);
  updateSummary();
}

function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast.timeout);
  showToast.timeout = setTimeout(() => toast.classList.remove('show'), 2600);
}

function formatDate(iso) {
  return new Intl.DateTimeFormat('es-CO', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
}

function renderRecent() {
  const reports = getReports();
  const container = $('#recentList');
  if (!reports.length) {
    container.innerHTML = '<div class="empty-state">Aún no hay diagnósticos registrados.</div>';
    return;
  }
  container.innerHTML = reports.slice(0, 3).map(report => `
    <div class="recent-item">
      <div class="recent-item-icon">${report.device === 'Laptop' ? '▯' : '▰'}</div>
      <span><strong>${escapeHtml(report.client)}</strong><small>${escapeHtml(report.problem)}</small></span>
      <time>${formatDate(report.date)}</time>
    </div>`).join('');
}

function renderClients() {
  const reports = getReports();
  const clients = [...new Map(reports.filter(r => r.client !== 'Cliente sin nombre').map(r => [r.client, r])).values()];
  const container = $('#clientsList');
  if (!clients.length) {
    container.innerHTML = '<div class="empty-state">Los clientes aparecerán después de completar un diagnóstico.</div>';
    return;
  }
  container.innerHTML = clients.map(client => `
    <div class="table-row">
      <div class="table-icon">♙</div>
      <div><strong>${escapeHtml(client.client)}</strong><small>${escapeHtml(client.device)}</small></div>
      <time>${formatDate(client.date)}</time>
      <span class="status-badge">Registrado</span>
    </div>`).join('');
}

function renderReports() {
  const reports = getReports();
  const container = $('#reportsList');
  if (!reports.length) {
    container.innerHTML = '<div class="empty-state">No hay reportes disponibles.</div>';
    return;
  }
  container.innerHTML = reports.map(report => `
    <div class="table-row">
      <div class="table-icon">▤</div>
      <div><strong>${escapeHtml(report.problem)}</strong><small>${escapeHtml(report.client)} · ${escapeHtml(report.device)}</small></div>
      <time>${formatDate(report.date)}</time>
      <span class="status-badge">${report.score}%</span>
    </div>`).join('');
}

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[char]);
}

$$('.nav-item[data-view]').forEach(button => button.addEventListener('click', () => showView(button.dataset.view)));
$$('[data-view-link]').forEach(button => button.addEventListener('click', () => showView(button.dataset.viewLink)));
$('#startDiagnosis').addEventListener('click', () => startDiagnosis());
$$('.device-option').forEach(button => button.addEventListener('click', () => startDiagnosis(button.dataset.device)));
$('#menuButton').addEventListener('click', () => $('.sidebar').classList.toggle('open'));

$('#backButton').addEventListener('click', () => {
  if (currentStep > 1) goToStep(currentStep - 1);
});

$('#nextButton').addEventListener('click', () => {
  if (currentStep === 5) {
    resetDiagnosis();
    return;
  }
  if (!validateCurrentStep()) return;
  if (currentStep === 4) {
    generateDiagnosis();
    goToStep(5);
  } else {
    goToStep(currentStep + 1);
  }
});

$('#diagnosisForm').addEventListener('change', updateSummary);
$('#clientName').addEventListener('input', updateSummary);
$('#failureDescription').addEventListener('input', updateSummary);

$('#clearHistory').addEventListener('click', () => {
  if (getReports().length && confirm('¿Deseas eliminar todos los diagnósticos guardados?')) {
    localStorage.removeItem(STORAGE_KEY);
    renderReports();
    renderRecent();
    showToast('Historial eliminado');
  }
});

$('#configButton').addEventListener('click', () => showToast('Configuración disponible en una próxima versión'));

renderRecent();
updateSummary();
