// ===================================================
//  TorneoHub — Frontend App (Vanilla JS)
//  Conecta con el backend Spring Boot en /api/torneos
// ===================================================

const API_URL = 'http://localhost:8080/api/torneos';

// ---- Estado global ----
let torneos = [];
let torneoAEliminar = null;
let modoEdicion = false;

// ---- Referencias DOM ----
const form = document.getElementById('torneoForm');
const torneoIdInput = document.getElementById('torneoId');
const nombreInput = document.getElementById('nombre');
const deporteInput = document.getElementById('deporte');
const fechaInicioInput = document.getElementById('fechaInicio');
const ciudadInput = document.getElementById('ciudad');
const submitBtn = document.getElementById('submitBtn');
const submitBtnText = document.getElementById('submitBtnText');
const cancelBtn = document.getElementById('cancelBtn');
const formTitleText = document.getElementById('form-title-text');

const tableBody = document.getElementById('torneoTableBody');
const tableWrapper = document.getElementById('tableWrapper');
const loadingState = document.getElementById('loadingState');
const emptyState = document.getElementById('emptyState');
const searchInput = document.getElementById('searchInput');

const toast = document.getElementById('toast');
const deleteModal = document.getElementById('deleteModal');
const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');

// Stats
const totalTorneosEl = document.getElementById('total-torneos');
const deportesCountEl = document.getElementById('deportes-count');
const ciudadesCountEl = document.getElementById('ciudades-count');

// ===================================================
//  API FUNCTIONS
// ===================================================

async function fetchTorneos() {
    try {
        showLoading(true);
        const res = await fetch(API_URL);
        if (!res.ok) throw new Error(`Error ${res.status}: ${res.statusText}`);
        torneos = await res.json();
        renderTorneos(torneos);
        updateStats(torneos);
    } catch (err) {
        console.error('Error al cargar torneos:', err);
        showToast('No se pudo conectar con el servidor. Verifica que el backend esté activo.', 'error');
        showLoading(false);
        showEmpty(true);
    }
}

async function crearTorneo(data) {
    const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });
    if (!res.ok) {
        const err = await res.json();
        throw err;
    }
    return res.json();
}

async function actualizarTorneo(id, data) {
    const res = await fetch(`${API_URL}/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });
    if (!res.ok) {
        const err = await res.json();
        throw err;
    }
    return res.json();
}

async function eliminarTorneo(id) {
    const res = await fetch(`${API_URL}/${id}`, {
        method: 'DELETE'
    });
    if (!res.ok) throw new Error('Error al eliminar el torneo');
    return res.json();
}

// ===================================================
//  RENDER FUNCTIONS
// ===================================================

function renderTorneos(lista) {
    showLoading(false);

    if (!lista || lista.length === 0) {
        showEmpty(true);
        tableWrapper.style.display = 'none';
        return;
    }

    showEmpty(false);
    tableWrapper.style.display = 'block';
    tableBody.innerHTML = '';

    lista.forEach((torneo, index) => {
        const tr = document.createElement('tr');
        tr.classList.add('fade-in');
        tr.dataset.id = torneo.id;

        // Formatear fecha
        const fecha = formatearFecha(torneo.fechaInicio);

        // Ícono de deporte
        const deporteIcon = getDeporteIcon(torneo.deporte);

        tr.innerHTML = `
            <td class="table-id">#${torneo.id}</td>
            <td class="table-name">${escapeHtml(torneo.nombre)}</td>
            <td>
                <span class="sport-badge">
                    ${deporteIcon} ${escapeHtml(torneo.deporte)}
                </span>
            </td>
            <td class="date-cell">📅 ${fecha}</td>
            <td class="city-cell">📍 ${escapeHtml(torneo.ciudad)}</td>
            <td class="actions-cell">
                <button class="btn-edit" onclick="iniciarEdicion(${torneo.id})" title="Editar torneo" id="edit-btn-${torneo.id}">
                    ✏️ Editar
                </button>
                <button class="btn-delete" onclick="mostrarModalEliminar(${torneo.id})" title="Eliminar torneo" id="delete-btn-${torneo.id}">
                    🗑️ Eliminar
                </button>
            </td>
        `;
        tableBody.appendChild(tr);
    });
}

function updateStats(lista) {
    animateCounter(totalTorneosEl, lista.length);

    const deportesUnicos = new Set(lista.map(t => t.deporte?.toLowerCase())).size;
    animateCounter(deportesCountEl, deportesUnicos);

    const ciudadesUnicas = new Set(lista.map(t => t.ciudad?.toLowerCase())).size;
    animateCounter(ciudadesCountEl, ciudadesUnicas);
}

function animateCounter(el, target) {
    const start = parseInt(el.textContent) || 0;
    const duration = 600;
    const step = (target - start) / (duration / 16);
    let current = start;

    const timer = setInterval(() => {
        current += step;
        if ((step > 0 && current >= target) || (step < 0 && current <= target)) {
            current = target;
            clearInterval(timer);
        }
        el.textContent = Math.round(current);
    }, 16);
}

// ===================================================
//  FORM HANDLERS
// ===================================================

form.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!validarFormulario()) return;

    const data = {
        nombre: nombreInput.value.trim(),
        deporte: deporteInput.value.trim(),
        fechaInicio: fechaInicioInput.value,
        ciudad: ciudadInput.value.trim()
    };

    submitBtn.disabled = true;
    submitBtnText.textContent = modoEdicion ? 'Actualizando...' : 'Registrando...';

    try {
        if (modoEdicion) {
            const id = torneoIdInput.value;
            const torneoActualizado = await actualizarTorneo(id, data);
            showToast(`✅ Torneo "${torneoActualizado.nombre}" actualizado exitosamente`, 'success');
        } else {
            const torneoCreado = await crearTorneo(data);
            showToast(`✅ Torneo "${torneoCreado.nombre}" registrado exitosamente`, 'success');
        }

        resetFormulario();
        await fetchTorneos();

    } catch (err) {
        console.error('Error al guardar torneo:', err);

        if (typeof err === 'object' && !err.message) {
            // Errores de validación del backend
            Object.entries(err).forEach(([campo, msg]) => {
                mostrarErrorCampo(campo, msg);
            });
            showToast('Por favor corrige los errores del formulario', 'error');
        } else {
            showToast('Error al guardar el torneo. Intenta de nuevo.', 'error');
        }
    } finally {
        submitBtn.disabled = false;
        submitBtnText.textContent = modoEdicion ? 'Actualizar Torneo' : 'Registrar Torneo';
    }
});

cancelBtn.addEventListener('click', () => {
    resetFormulario();
});

// ===================================================
//  EDICIÓN
// ===================================================

function iniciarEdicion(id) {
    const torneo = torneos.find(t => t.id === id);
    if (!torneo) return;

    modoEdicion = true;
    torneoIdInput.value = torneo.id;
    nombreInput.value = torneo.nombre;
    deporteInput.value = torneo.deporte;
    fechaInicioInput.value = torneo.fechaInicio;
    ciudadInput.value = torneo.ciudad;

    formTitleText.textContent = 'Editar Torneo';
    submitBtnText.textContent = 'Actualizar Torneo';
    submitBtn.querySelector('.btn-icon').textContent = '💾';
    cancelBtn.style.display = 'inline-flex';

    // Scroll al formulario
    document.getElementById('formulario').scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => nombreInput.focus(), 500);
}

// ===================================================
//  ELIMINACIÓN
// ===================================================

function mostrarModalEliminar(id) {
    torneoAEliminar = id;
    deleteModal.style.display = 'flex';
}

confirmDeleteBtn.addEventListener('click', async () => {
    if (!torneoAEliminar) return;

    confirmDeleteBtn.disabled = true;
    confirmDeleteBtn.textContent = 'Eliminando...';

    try {
        await eliminarTorneo(torneoAEliminar);
        const nombre = torneos.find(t => t.id === torneoAEliminar)?.nombre || '';
        showToast(`🗑️ Torneo "${nombre}" eliminado exitosamente`, 'success');
        await fetchTorneos();
    } catch (err) {
        showToast('Error al eliminar el torneo', 'error');
    } finally {
        cerrarModal();
        confirmDeleteBtn.disabled = false;
        confirmDeleteBtn.textContent = 'Eliminar';
        torneoAEliminar = null;
    }
});

cancelDeleteBtn.addEventListener('click', cerrarModal);
deleteModal.addEventListener('click', (e) => {
    if (e.target === deleteModal) cerrarModal();
});

function cerrarModal() {
    deleteModal.style.display = 'none';
    torneoAEliminar = null;
}

// ===================================================
//  BÚSQUEDA
// ===================================================

searchInput.addEventListener('input', () => {
    const q = searchInput.value.toLowerCase().trim();
    if (!q) {
        renderTorneos(torneos);
        return;
    }
    const filtrados = torneos.filter(t =>
        t.nombre?.toLowerCase().includes(q) ||
        t.deporte?.toLowerCase().includes(q) ||
        t.ciudad?.toLowerCase().includes(q)
    );
    renderTorneos(filtrados);
});

// ===================================================
//  VALIDACIÓN
// ===================================================

function validarFormulario() {
    let valido = true;

    limpiarErrores();

    if (!nombreInput.value.trim()) {
        mostrarErrorCampo('nombre', 'El nombre del torneo es obligatorio');
        valido = false;
    }

    if (!deporteInput.value.trim()) {
        mostrarErrorCampo('deporte', 'El deporte es obligatorio');
        valido = false;
    }

    if (!fechaInicioInput.value) {
        mostrarErrorCampo('fechaInicio', 'La fecha de inicio es obligatoria');
        valido = false;
    }

    if (!ciudadInput.value.trim()) {
        mostrarErrorCampo('ciudad', 'La ciudad es obligatoria');
        valido = false;
    }

    return valido;
}

function mostrarErrorCampo(campo, mensaje) {
    const errorEl = document.getElementById(`${campo}-error`);
    const inputEl = document.getElementById(campo);
    if (errorEl) errorEl.textContent = mensaje;
    if (inputEl) inputEl.classList.add('error');
}

function limpiarErrores() {
    ['nombre', 'deporte', 'fechaInicio', 'ciudad'].forEach(campo => {
        const errorEl = document.getElementById(`${campo}-error`);
        const inputEl = document.getElementById(campo);
        if (errorEl) errorEl.textContent = '';
        if (inputEl) inputEl.classList.remove('error');
    });
}

// Limpiar error al escribir en el campo
[nombreInput, deporteInput, fechaInicioInput, ciudadInput].forEach(input => {
    input.addEventListener('input', () => {
        input.classList.remove('error');
        const errorEl = document.getElementById(`${input.id}-error`);
        if (errorEl) errorEl.textContent = '';
    });
});

// ===================================================
//  UTILS
// ===================================================

function resetFormulario() {
    form.reset();
    torneoIdInput.value = '';
    modoEdicion = false;
    formTitleText.textContent = 'Registrar Torneo';
    submitBtnText.textContent = 'Registrar Torneo';
    submitBtn.querySelector('.btn-icon').textContent = '✨';
    cancelBtn.style.display = 'none';
    limpiarErrores();
}

function showLoading(show) {
    loadingState.style.display = show ? 'block' : 'none';
    if (show) {
        tableWrapper.style.display = 'none';
        emptyState.style.display = 'none';
    }
}

function showEmpty(show) {
    emptyState.style.display = show ? 'block' : 'none';
}

function showToast(mensaje, tipo = 'success') {
    toast.textContent = mensaje;
    toast.className = `toast ${tipo}`;
    toast.style.display = 'block';

    if (toast._timer) clearTimeout(toast._timer);
    toast._timer = setTimeout(() => {
        toast.style.display = 'none';
    }, 4000);
}

function formatearFecha(fecha) {
    if (!fecha) return 'Sin fecha';
    try {
        // Si ya es una fecha en formato YYYY-MM-DD
        const [year, month, day] = fecha.split('-');
        if (year && month && day) {
            const meses = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
            return `${day} ${meses[parseInt(month) - 1]} ${year}`;
        }
    } catch (e) { /* ignorar */ }
    return fecha;
}

function getDeporteIcon(deporte) {
    if (!deporte) return '🏅';
    const d = deporte.toLowerCase();
    if (d.includes('fútbol') || d.includes('futbol') || d.includes('soccer')) return '⚽';
    if (d.includes('basket') || d.includes('baloncesto')) return '🏀';
    if (d.includes('tenis') || d.includes('tennis')) return '🎾';
    if (d.includes('volei') || d.includes('voley')) return '🏐';
    if (d.includes('béisbol') || d.includes('baseball')) return '⚾';
    if (d.includes('natacion') || d.includes('natación')) return '🏊';
    if (d.includes('ciclismo')) return '🚴';
    if (d.includes('atletismo')) return '🏃';
    if (d.includes('golf')) return '⛳';
    if (d.includes('boxeo')) return '🥊';
    return '🏅';
}

function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;')
              .replace(/"/g, '&quot;')
              .replace(/'/g, '&#039;');
}

// ===================================================
//  INIT
// ===================================================
document.addEventListener('DOMContentLoaded', () => {
    fetchTorneos();
});
