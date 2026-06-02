const API_URL = 'http://localhost:8080/api/torneos';

let torneos = [];
let modoEdicion = false;

const form = document.getElementById('torneoForm');
const torneoIdInput = document.getElementById('torneoId');
const nombreInput = document.getElementById('nombre');
const deporteInput = document.getElementById('deporte');
const fechaInicioInput = document.getElementById('fechaInicio');
const ciudadInput = document.getElementById('ciudad');
const submitBtn = document.getElementById('submitBtn');
const cancelBtn = document.getElementById('cancelBtn');
const tableBody = document.getElementById('torneoTableBody');

// Cargar torneos al iniciar
document.addEventListener('DOMContentLoaded', fetchTorneos);

async function fetchTorneos() {
    try {
        const res = await fetch(API_URL);
        if (!res.ok) throw new Error('Error al cargar');
        torneos = await res.json();
        renderTorneos();
    } catch (err) {
        alert('Error al conectar con el servidor.');
    }
}

function renderTorneos() {
    tableBody.innerHTML = '';
    torneos.forEach(torneo => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${torneo.id}</td>
            <td>${torneo.nombre}</td>
            <td>${torneo.deporte}</td>
            <td>${torneo.fechaInicio}</td>
            <td>${torneo.ciudad}</td>
            <td>
                <button onclick="editarTorneo(${torneo.id})">Editar</button>
                <button onclick="eliminarTorneo(${torneo.id})">Eliminar</button>
            </td>
        `;
        tableBody.appendChild(tr);
    });
}

form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const data = {
        nombre: nombreInput.value.trim(),
        deporte: deporteInput.value.trim(),
        fechaInicio: fechaInicioInput.value,
        ciudad: ciudadInput.value.trim()
    };

    try {
        if (modoEdicion) {
            const id = torneoIdInput.value;
            const res = await fetch(`${API_URL}/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            if (!res.ok) throw new Error('Error al editar');
            alert('Torneo actualizado');
        } else {
            const res = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            if (!res.ok) throw new Error('Error al crear');
            alert('Torneo creado');
        }

        resetForm();
        fetchTorneos();
    } catch (err) {
        alert('Ocurrió un error al guardar el torneo.');
    }
});

function editarTorneo(id) {
    const torneo = torneos.find(t => t.id === id);
    if (!torneo) return;

    modoEdicion = true;
    torneoIdInput.value = torneo.id;
    nombreInput.value = torneo.nombre;
    deporteInput.value = torneo.deporte;
    fechaInicioInput.value = torneo.fechaInicio;
    ciudadInput.value = torneo.ciudad;

    submitBtn.textContent = 'Actualizar Torneo';
    cancelBtn.style.display = 'inline-block';
}

cancelBtn.addEventListener('click', resetForm);

function resetForm() {
    form.reset();
    torneoIdInput.value = '';
    modoEdicion = false;
    submitBtn.textContent = 'Guardar Torneo';
    cancelBtn.style.display = 'none';
}

async function eliminarTorneo(id) {
    if (!confirm('¿Seguro que deseas eliminar este torneo?')) return;

    try {
        const res = await fetch(`${API_URL}/${id}`, {
            method: 'DELETE'
        });
        if (!res.ok) throw new Error('Error al eliminar');
        alert('Torneo eliminado');
        fetchTorneos();
    } catch (err) {
        alert('Ocurrió un error al eliminar el torneo.');
    }
}
