// ===================== 
// 🔥 CONFIGURACIÓN FIREBASE (Etapa 16A + Auth)
// =====================
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js";
import {
  getFirestore, collection, addDoc, getDocs, getDoc, doc, setDoc, updateDoc, deleteDoc,
  onSnapshot, query, where, orderBy, serverTimestamp, limit
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword,
  signOut, setPersistence, browserSessionPersistence,
  createUserWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js";


// 🔧 CONFIGURA TU PROYECTO (reemplazá por tus credenciales de Firebase)
const firebaseConfig = {
  apiKey: "AIzaSyDTbf-Dn7ejsucUGxRJcsOt1JaCo2gbxxc",
  authDomain: "turnoprofesionales.firebaseapp.com",
  projectId: "turnoprofesionales",
  storageBucket: "turnoprofesionales.firebasestorage.app",
  messagingSenderId: "671112762727",
  appId: "1:671112762727:web:1f7fbc7a84d47e0d6fcbc2"
};

// Inicializar Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const colTurnos = collection(db, "turnos");

// =====================
// 🔐 AUTH + ROLES
// =====================
const auth = getAuth(app);

// 🚫 Evita login automático al recargar la página
setPersistence(auth, browserSessionPersistence)
  .then(() => {
    console.log("🔐 Sesión solo mientras la pestaña está abierta. Siempre pedir login al recargar.");
  })
  .catch(console.error);



// =====================
// 🔐 AUTENTICACIÓN (LOGIN / REGISTRO / LOGOUT)
// =====================
const inputEmail = document.getElementById('authEmail');
const inputPass = document.getElementById('authPassword');
const btnLogin = document.getElementById('btnLogin');
const btnRegister = document.getElementById('btnRegister');
const btnLogout = document.getElementById('btnLogout');
const msgAuth = document.getElementById('authMsg');

// 🔹 Iniciar sesión
btnLogin?.addEventListener('click', async () => {
  const email = inputEmail.value.trim();
  const pass = inputPass.value.trim();

  if (!email || !pass) {
    msgAuth.textContent = 'Por favor, completa email y contraseña.';
    return;
  }

  try {
    await signInWithEmailAndPassword(auth, email, pass);
    msgAuth.textContent = '';

  } catch (err) {
    console.error(err);
    msgAuth.textContent = 'Error: ' + (err.message.includes('auth/invalid-credential')
      ? 'Credenciales incorrectas.'
      : err.message);
  }
});

// 🔹 Crear nueva cuenta
btnRegister?.addEventListener('click', async () => {
  const email = inputEmail.value.trim();
  const pass = inputPass.value.trim();

  if (!email || !pass) {
    msgAuth.textContent = 'Por favor, completa email y contraseña.';
    return;
  }

  try {
    const cred = await createUserWithEmailAndPassword(auth, email, pass);
    await registrarUsuarioEnFirestore(cred.user);
    msgAuth.textContent = 'Cuenta creada exitosamente. Ahora puedes ingresar.';
    mostrarToast('Cuenta creada correctamente', 'success');
  } catch (err) {
    console.error(err);
    msgAuth.textContent = 'Error: ' + (err.message.includes('auth/email-already-in-use')
      ? 'El correo ya está registrado.'
      : err.message);
  }
});

// 🔹 Cerrar sesión
btnLogout?.addEventListener('click', async () => {
  try {
    // 🔹 Detenemos listeners activos
    if (unsubTurnos) unsubTurnos();
    if (unsubUsuarios) unsubUsuarios();
    if (unsubBackups) unsubBackups();
    unsubTurnos = unsubUsuarios = unsubBackups = null;

    await signOut(auth);

    mostrarToast('👋 Sesión cerrada correctamente.', 'info');
    showAuth();

    // 🔹 Limpiar datos de sesión
    turnos = [];
    renderTabla();
    renderResumen();
    renderGraficos();

    console.log("✅ Sesión cerrada y listeners detenidos.");
  } catch (err) {
    console.error("Error al cerrar sesión:", err);
    mostrarToast('Error al cerrar sesión.', 'error');
  }
});



// Lista mínima de administradores por email (puedes mover esto a Firestore/Remote Config luego)
const ADMIN_EMAILS = [
  "admin@tuclinica.com",
  "gerente@clinica.com",
  "secretaria@clinica.com"
];



// Estado actual
let currentUser = null;
let isAdmin = false;
let unsubTurnos = null; // para desuscribir el listener cuando cambie el usuario
let unsubUsuarios = null;
let unsubBackups = null;


// =====================
// 👥 SINCRONIZACIÓN DE USUARIOS EN FIRESTORE (Etapa 17C)
// =====================


const colUsuarios = collection(db, "usuarios");

// 🔹 Guardar usuario nuevo al crear cuenta
async function registrarUsuarioEnFirestore(user, rol = "profesional") {
  try {
    await setDoc(doc(colUsuarios, user.uid), {
      uid: user.uid,
      email: user.email,
      rol: rol || "profesional",
      creado: serverTimestamp()
    });

    console.log("Usuario registrado en Firestore:", user.email);
  } catch (err) {
    console.error("Error guardando usuario:", err);
  }
}

// 🔹 Obtener lista completa de usuarios (solo admin)
// =====================
// 🔄 Escuchar usuarios en tiempo real (Etapa 17D)
// =====================
let unsubscribeUsuarios = null;

function escucharUsuariosRealtime(callback) {
  if (unsubUsuarios) unsubUsuarios(); // evita duplicar listeners

  unsubUsuarios = onSnapshot(colUsuarios, (snapshot) => {
    const lista = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    callback(lista);
  }, (error) => {
    console.error("Error escuchando usuarios:", error);
  });
}





// =====================
// 🔔 SISTEMA DE NOTIFICACIONES (TOAST)
// =====================
function mostrarToast(mensaje, tipo = 'info', duracion = 6000) {
  const contenedor = document.getElementById('toast-container');
  if (!contenedor) return;

  const toast = document.createElement('div');
  toast.className = `toast ${tipo}`;
  toast.textContent = mensaje;
  contenedor.appendChild(toast);

  // Eliminar automáticamente con animación
  setTimeout(() => {
    toast.style.animation = 'toastOut 0.4s forwards';
    setTimeout(() => toast.remove(), 400);
  }, duracion);
}

// =====================
// 🔔 TOAST INTERACTIVO CON BOTONES
// =====================
// =====================
// 🔔 TOAST INTERACTIVO CON BOTONES
// =====================
// =====================
// 🔔 TOAST INTERACTIVO CON BOTONES (mejorado)
// =====================
function mostrarToastConfirmacion(mensaje, onConfirm, duracion = 8000) {
  const contenedor = document.getElementById('toast-container');
  if (!contenedor) return;

  const toast = document.createElement('div');
  toast.className = 'toast info';
  const uniqueId = 'toast_' + Math.random().toString(36).slice(2, 8);
  toast.innerHTML = `
    <p>${mensaje}</p>
    <div style="display:flex;gap:10px;justify-content:center;margin-top:8px;">
      <button class="btn ok" id="${uniqueId}_confirm">✅ Sí</button>
      <button class="btn warn" id="${uniqueId}_cancel">❌ No</button>
    </div>
  `;
  contenedor.appendChild(toast);

  const timer = setTimeout(() => toast.remove(), duracion);

  toast.querySelector(`#${uniqueId}_confirm`).onclick = () => {
    clearTimeout(timer);
    toast.remove();
    onConfirm();
  };

  toast.querySelector(`#${uniqueId}_cancel`).onclick = () => {
    clearTimeout(timer);
    toast.remove();
    //mostrarToast('Operación cancelada.', 'warn', 3000);
  };
}


// =====================
// 🔧 CONFIGURACIÓN GENERAL
// =====================
let intervaloMinutos = 30; // ⏱️ Cambiar según profesión (15, 30, 45 o 60)

const form = document.getElementById('turnoForm');
const tablaBody = document.querySelector('#tablaTurnos tbody');
const btnPDF = document.getElementById('exportarPDF');
const btnCSV = document.getElementById('exportarCSV');
const btnLimpiar = document.getElementById('limpiarForm');
const inputBuscar = document.getElementById('buscar');
const selFiltroProf = document.getElementById('filtroProf');
const inputFiltroFecha = document.getElementById('filtroFecha');
const btnLimpiarFiltros = document.getElementById('limpiarFiltros');

let editId = null;
let turnos = []; // 🔥 Variable global sincronizada con Firestore

// =====================
// 👁️ Control de vistas (Auth / App)
// =====================
function showApp() {
  document.getElementById('auth-section')?.setAttribute('style', 'display:none;');
  document.getElementById('app-section')?.setAttribute('style', 'display:block;');
  document.getElementById('userBar')?.setAttribute('style', 'display:flex;');
}

function showAuth() {
  document.getElementById('auth-section')?.setAttribute('style', 'display:block;max-width:480px;margin:20px auto;background:#fff;border-radius:16px;padding:20px;box-shadow:0 10px 28px rgba(0,0,0,.12);');
  document.getElementById('app-section')?.setAttribute('style', 'display:none;');
  document.getElementById('userBar')?.setAttribute('style', 'display:none;');
}


// =====================
// 💾 FUNCIONES FIRESTORE
// =====================

// ➕ Agregar un nuevo turno
async function guardarTurnoFirestore(turno) {
  await addDoc(colTurnos, { ...turno, timestamp: serverTimestamp() });
}

// ✏️ Actualizar un turno existente
async function actualizarTurnoFirestore(id, datos) {
  await updateDoc(doc(db, "turnos", id), datos);
}

// ❌ Eliminar un turno
async function eliminarTurnoFirestore(id) {
  await deleteDoc(doc(db, "turnos", id));
}

// 👂 Escuchar cambios en tiempo real
function escucharTurnosRealtime() {
  onSnapshot(colTurnos, (snapshot) => {
    turnos = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    renderTabla();
    renderResumen();
    renderGraficos();

    // 🔔 Mostrar aviso de próximos turnos después de cargar Firestore
    if (turnos.length > 0) {
      setTimeout(() => verificarTurnosProximos(), 1500);
    }
  });
}
function iniciarListenerTurnos() {
  if (!auth.currentUser) return;
  // corta anterior si lo hubiera
  if (unsubTurnos) { unsubTurnos(); unsubTurnos = null; }

  // Admin: ve todo. No admin: solo sus turnos (ownerUid = su uid)
  const baseRef = colTurnos;
  const q = isAdmin
    ? query(baseRef, orderBy('timestamp', 'desc'))
    : query(baseRef, where('ownerUid', '==', auth.currentUser.uid), orderBy('timestamp', 'desc'));

  unsubTurnos = onSnapshot(q, (snapshot) => {
    turnos = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    renderTabla();
    renderResumen();
    renderGraficos();
    if (turnos.length > 0) {
      setTimeout(() => verificarTurnosProximos(), 1500);
    }
  }, (err) => {
    console.error(err);
    mostrarToast('Error leyendo turnos. Reintentá más tarde.', 'error');
  });
}




// ================================
// 🔹 MONITOREO DE SESIÓN (onAuthStateChanged)
// ================================
showAuth(); // Oculta la app hasta verificar usuario

onAuthStateChanged(auth, async (user) => {
  currentUser = user || null;
  isAdmin = false;

  if (!user) {
    // 🧹 Usuario salió
    if (unsubTurnos) unsubTurnos();
    if (unsubUsuarios) unsubUsuarios();
    if (unsubBackups) unsubBackups();
    unsubTurnos = unsubUsuarios = unsubBackups = null;

    turnos = [];
    renderTabla();
    renderResumen();
    renderGraficos();
    showAuth();
    console.log("🔒 Sesión cerrada.");
    return;
  }

  try {
    // 🔎 Verificamos rol en Firestore
    const userDoc = await getDoc(doc(db, "usuarios", user.uid));
    if (!userDoc.exists()) {
      await registrarUsuarioEnFirestore(user, "profesional");
      console.log("🆕 Usuario nuevo registrado automáticamente.");
    }

    isAdmin = userDoc.data()?.rol === "admin";

    // 🔹 Actualizar interfaz
    mostrarToast(`Bienvenido ${user.email}`, 'success');
    showApp();
    document.getElementById('userInfo').textContent =
      `${user.email}${isAdmin ? ' (Admin)' : ''}`;

    // 🔹 Activar listeners según rol
    iniciarListenerTurnos();
    renderPanelAdmin();

    const panelBackups = document.getElementById("panelBackups");
    const mensajeNoAdmin = document.getElementById("mensajeNoAdmin");

    if (isAdmin) {
      if (panelBackups) panelBackups.style.display = "block";
      if (mensajeNoAdmin) mensajeNoAdmin.style.display = "none";
    } else {
      if (panelBackups) panelBackups.style.display = "block";
      if (mensajeNoAdmin) mensajeNoAdmin.style.display = "block";
    }

    setTimeout(() => crearBackupAutomatico(), 30000);
    console.log(`👤 Usuario autenticado: ${user.email} | Rol: ${isAdmin ? 'Admin' : 'Profesional'}`);
  } catch (err) {
    console.error("Error en onAuthStateChanged:", err);
    mostrarToast('Error cargando sesión.', 'error');
  }
});






// 🔑 Generador de ID local (por compatibilidad)
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);




// 🔹 Cambiar rol del usuario
async function cambiarRol(uid, nuevoRol) {
  try {
    await updateDoc(doc(colUsuarios, uid), { rol: nuevoRol });
    mostrarToast('Rol actualizado correctamente', 'success');
    renderPanelAdmin();
  } catch (err) {
    console.error(err);
    mostrarToast('Error actualizando rol', 'error');
  }
}
// 👇 Hacer accesible desde el HTML
window.cambiarRol = cambiarRol;

// ======================
// 📦 PANEL DE BACKUPS (Etapa 22A)
// ======================

// =====================
// 🔁 ETAPA 22B — Restaurar Backup desde Firestore (solo Admin)
// =====================
async function restaurarBackup(emailUsuario) {
  try {
    const q = query(collection(db, "backups"), where("email", "==", emailUsuario), orderBy("timestamp", "desc"));
    const snap = await getDocs(q);

    if (snap.empty) {
      mostrarToast(`No hay backups disponibles para ${emailUsuario}`, "warn");
      return;
    }

    const docData = snap.docs[0].data(); // último backup
    const data = docData.data || [];

    mostrarToastConfirmacion(
      `¿Deseas restaurar el último backup de <strong>${emailUsuario}</strong>?`,
      async () => {
        // Borrar turnos actuales
        const turnosRef = collection(db, "turnos");
        const turnosSnap = await getDocs(turnosRef);
        for (const t of turnosSnap.docs) {
          await deleteDoc(t.ref);
        }

        // Restaurar datos desde backup
        for (const t of data) {
          await addDoc(turnosRef, t);
        }

        mostrarToast(`✅ Backup de ${emailUsuario} restaurado correctamente.`, "success", 8000);
      },
      10000
    );
  } catch (err) {
    console.error(err);
    mostrarToast("Error al restaurar backup.", "error");
  }
}
window.restaurarBackup = restaurarBackup;


// 👇 Integrar en la carga de panel admin
function renderPanelAdmin() {
  const panel = document.getElementById("adminPanel");
  const tbody = document.querySelector("#tablaUsuarios tbody");
  if (!panel || !tbody) return;

  if (!isAdmin) {
    panel.style.display = "none";
    return;
  }

  panel.style.display = "block";
  tbody.innerHTML = "<tr><td colspan='3' style='text-align:center;'>Cargando usuarios...</td></tr>";

  escucharUsuariosRealtime((usuarios) => {
    tbody.innerHTML = usuarios.map(u => `
  <tr>
    <td data-label="Email">${u.email}</td>
    <td data-label="Rol">${u.rol}</td>
    <td data-label="Acción">
      ${u.rol === 'admin'
        ? `<button class="btn warn" onclick="cambiarRol('${u.uid}','profesional')">Quitar Admin</button>`
        : `<button class="btn ok" onclick="cambiarRol('${u.uid}','admin')">Hacer Admin</button>`}
    </td>
  </tr>
`).join('');

  });

  // 🚀 Mostrar panel de backups al mismo tiempo
  renderPanelBackups();
}

// =====================
// 🔄 ETAPA 22B — Escucha en tiempo real de backups
// =====================
// =====================
// 📦 ETAPA 22B — Panel de Backups (versión mejorada)
// =====================
async function renderPanelBackups(lista = null) {
  const panel = document.getElementById('panelBackups');
  const tbody = document.querySelector('#tablaBackups tbody');
  if (!panel || !tbody) return;

  if (!isAdmin) {
    panel.style.display = 'none';
    return;
  }

  panel.style.display = 'block';
  tbody.innerHTML = "<tr><td colspan='4' style='text-align:center;'>Cargando...</td></tr>";

  try {
    // si ya recibimos datos en vivo desde escucharBackupsRealtime(), usamos eso
    let backups = lista;
    if (!lista) {
      const colBackups = collection(db, "backups");
      const snap = await getDocs(colBackups);
      backups = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }

    // agrupar backups por usuario
    const mapa = {};
    backups.forEach(data => {
      if (!data.uid) return;
      if (!mapa[data.uid]) mapa[data.uid] = { email: data.email, backups: [] };
      mapa[data.uid].backups.push(data);
    });

    // generar filas
    const filas = Object.values(mapa).map(u => {
      const total = u.backups.length;
      const ultimo = u.backups
        .map(b => b.timestamp?.toDate?.() || new Date(0))
        .sort((a, b) => b - a)[0];
      const fechaUltimo = ultimo > 0 ? ultimo.toLocaleString() : '—';

      return `
        <tr>
          <td>${u.email}</td>
          <td>${total}</td>
          <td>${fechaUltimo}</td>
          <td>
            <button class="btn ok" onclick="crearBackupAutomatico()">📦 Crear</button>
            <button class="btn info" onclick="restaurarBackup('${u.email}')">🔄 Restaurar</button>
            <button class="btn warn" onclick="limpiarBackupsViejos()">🧹 Limpiar</button>
          </td>
        </tr>
      `;
    });

    tbody.innerHTML = filas.join('') || "<tr><td colspan='4'>No hay backups aún.</td></tr>";
  } catch (err) {
    console.error("Error cargando backups:", err);
    mostrarToast("⚠️ Error cargando backups.", "error");
  }
}

// =====================
// 🔄 ETAPA 22B — Escucha en tiempo real de Backups
// =====================
function escucharBackupsRealtime() {
  const colBackups = collection(db, "backups");

  if (unsubBackups) unsubBackups(); // corta escucha previa si existía

  unsubBackups = onSnapshot(colBackups, (snapshot) => {
    const lista = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    renderPanelBackups(lista);
  }, (err) => {
    console.error("Error escuchando backups:", err);
    mostrarToast("Error escuchando actualizaciones de backups.", "error");
  });
}




// =====================
// VALIDACIÓN DE HORARIOS
// =====================
const horaToMin = (h) => {
  const [hh, mm] = h.split(':').map(Number);
  return hh * 60 + mm;
};
const solapado = (prof, fecha, hora) => {
  const inicio = horaToMin(hora);
  const fin = inicio + intervaloMinutos;
  return turnos.some(t => t.profesion === prof && t.fecha === fecha && t.id !== editId && (
    horaToMin(t.hora) < fin && horaToMin(t.hora) + intervaloMinutos > inicio
  ));
};

// =====================
// FILTROS Y ORDEN
// =====================
const normalizar = s => (s || '').toLowerCase().trim();
const compararFechaHora = (a, b) => new Date(`${a.fecha}T${a.hora}`) - new Date(`${b.fecha}T${b.hora}`);

function getTurnosFiltrados() {
  const q = normalizar(inputBuscar.value);
  const prof = selFiltroProf.value;
  const f = inputFiltroFecha.value;
  return turnos
    .filter(t => !q || normalizar(t.nombre).includes(q))
    .filter(t => !prof || t.profesion === prof)
    .filter(t => !f || t.fecha === f)
    .sort(compararFechaHora);
}

// =====================
// RENDER TABLA
// =====================
function renderTabla() {
  const data = getTurnosFiltrados();
  tablaBody.innerHTML = '';
  if (!data.length) {
    tablaBody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:18px;color:#6b7280;">No hay turnos</td></tr>`;
    return;
  }
  data.forEach(t => {
    const tr = document.createElement('tr');
    if (t.notificado) tr.style.opacity = '0.6'; // 👈 Visualmente indica "ya notificado"

    tr.innerHTML = `
      <td>${t.nombre}</td>
      <td>${t.profesion}</td>
      <td>${t.fecha}</td>
      <td>${t.hora}</td>
      <td>${t.comentarios || ''}</td>
      <td>
  <div class="row-actions">
    <button class="btn sec" data-id="${t.id}" data-act="edit">✏️</button>
    <button class="btn warn" data-id="${t.id}" data-act="del">🗑️</button>
    <button class="btn info" data-id="${t.id}" data-act="whatsapp">💬</button>
    <button class="btn ok" data-id="${t.id}" data-act="email">✉️</button>
  </div> </td>`;
    tablaBody.appendChild(tr);
  });
}

// =====================
// 📊 RESUMEN ESTADÍSTICO
// =====================
function renderResumen() {
  const contEst = document.getElementById('estadisticas');
  const listaProx = document.getElementById('listaProximos');
  if (!contEst || !listaProx) return;

  // Total de turnos
  const total = turnos.length;

  // Conteo por profesión
  const porProf = turnos.reduce((acc, t) => {
    acc[t.profesion] = (acc[t.profesion] || 0) + 1;
    return acc;
  }, {});

  // Generar tarjetas
  contEst.innerHTML = `
    <div class="card"><h4>Total de turnos</h4><p>${total}</p></div>
    ${Object.entries(porProf).map(([prof, cant]) =>
    `<div class="card"><h4>${prof}</h4><p>${cant}</p></div>`).join('')}
  `;

  // Próximos turnos (5 más cercanos a hoy)
  const hoy = new Date();
  const proximos = turnos
    .filter(t => new Date(`${t.fecha}T${t.hora}`) >= hoy)
    .sort((a, b) => new Date(`${a.fecha}T${a.hora}`) - new Date(`${b.fecha}T${b.hora}`))
    .slice(0, 5);

  listaProx.innerHTML = proximos.length
    ? proximos.map(t =>
      `<li>📅 <strong>${t.fecha}</strong> — ${t.hora} | <strong>${t.profesion}</strong> → ${t.nombre}</li>`
    ).join('')
    : `<li style="color:#666;">No hay turnos próximos</li>`;
}

// =====================
// 🧩 ETAPA 20B — Validación de Turnos Duplicados
// =====================
// =====================
// 🧩 Validación de Turnos Duplicados + Intervalo Mínimo (30 min)
// =====================
async function verificarTurnoDuplicado(fecha, hora, profesion, excluirId = null) {
  const q = query(
    collection(db, "turnos"),
    where("fecha", "==", fecha),
    where("profesion", "==", profesion)
  );

  const snap = await getDocs(q);
  if (snap.empty) return false;

  // Convertir hora actual a minutos
  const [h, m] = hora.split(":").map(Number);
  const minutosActual = h * 60 + m;

  for (const docu of snap.docs) {
    if (docu.id === excluirId) continue; // Ignorar el turno que se está editando
    const t = docu.data();
    if (!t.hora) continue;

    const [hExist, mExist] = t.hora.split(":").map(Number);
    const minutosExist = hExist * 60 + mExist;

    const diferencia = Math.abs(minutosActual - minutosExist);

    // 🔸 Si es el mismo horario o dentro de 30 min, bloquear
    if (diferencia < 30) {
      console.warn(`⏰ Conflicto: turno existente a las ${t.hora} (${diferencia} min de diferencia)`);
      return true;
    }
  }

  return false;
}


// =====================
// FORMULARIO
// =====================
form.addEventListener('submit', async e => {
  e.preventDefault();

  const nombre = document.getElementById('nombre').value.trim();
  const profesion = document.getElementById('profesion').value;
  const fecha = document.getElementById('fecha').value;
  const hora = document.getElementById('hora').value;
  const comentarios = document.getElementById('comentarios').value.trim();
  const telefono = document.getElementById('telefono').value.trim();
  const emailPaciente = document.getElementById('emailPaciente').value.trim();

  const nuevo = {
    nombre, profesion, fecha, hora, comentarios, telefono, emailPaciente,
    ownerUid: auth.currentUser?.uid || null,
    ownerEmail: auth.currentUser?.email || null
  };

  // 🧩 Validaciones básicas
  if (!nombre || !profesion || !fecha || !hora) {
    mostrarToast('Por favor completa todos los campos obligatorios.', 'error');
    return;
  }
  // 🧩 Verificar duplicado (solo si no estamos editando o si cambió fecha/hora/profesional)
  if (!editId && await verificarTurnoDuplicado(fecha, hora, profesion)) {
    mostrarToast('Ya existe un turno para esa fecha, hora y profesional.', 'warn');
    return;
  }

  if (editId && await verificarTurnoDuplicado(fecha, hora, profesion, editId)) {
    mostrarToast('Ya existe otro turno con esa fecha, hora y profesional.', 'warn');
    return;
  }


  // 🧩 Bloquear botón mientras guarda
  const btnGuardar = document.querySelector('button[type="submit"]');
  btnGuardar.disabled = true;
  btnGuardar.textContent = "Guardando...";

  try {
    if (editId) {
      await actualizarTurnoFirestore(editId, nuevo);
      mostrarToast('Turno actualizado en la nube.', 'success');
      resaltarTurnoGuardado(editId);
      editId = null;
    } else {
      await guardarTurnoFirestore(nuevo);
      mostrarToast('Turno registrado en Firestore.', 'success');
    }
  } catch (err) {
    console.error(err);
    mostrarToast('Error guardando el turno.', 'error');
  } finally {
    btnGuardar.disabled = false;
    btnGuardar.textContent = "Guardar Turno";
  }

  form.reset();
});

// =====================
// ✨ Resaltar turno guardado o editado
// =====================
function resaltarTurnoGuardado(idTurno) {
  const fila = document.querySelector(`[data-id="${idTurno}"]`);
  if (fila) {
    fila.style.transition = "background 0.4s ease";
    fila.style.background = "#d1f7d6";
    setTimeout(() => (fila.style.background = ""), 1200);
  }
}



btnLimpiar.addEventListener('click', () => form.reset());

// =====================
// EDITAR / ELIMINAR
// =====================
tablaBody.addEventListener('click', async (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const id = btn.dataset.id;
  const act = btn.dataset.act;
  const t = turnos.find(x => x.id === id);
  if (!t) return;

  if (act === 'edit') {
    document.getElementById('nombre').value = t.nombre;
    document.getElementById('telefono').value = t.telefono;
    document.getElementById('emailPaciente').value = t.emailPaciente;
    document.getElementById('profesion').value = t.profesion;
    document.getElementById('fecha').value = t.fecha;
    document.getElementById('hora').value = t.hora;
    document.getElementById('comentarios').value = t.comentarios || '';
    editId = id;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    mostrarToast(`✏️ Editando turno de ${t.nombre}`, 'info', 4000);

  }

  // 🗑️ Eliminación sincronizada con Firestore mediante TOAST
  if (act === 'del') {
    mostrarToastConfirmacion(
      `¿Deseas eliminar el turno de <strong>${t.nombre}</strong> (${t.profesion})?`,
      async () => {
        await eliminarTurnoFirestore(id);
        mostrarToast('🗑️ Turno eliminado correctamente de Firestore.', 'info', 5000);
      }
    );
  }




  // 💬 Enviar recordatorio por WhatsApp
  // 💬 Enviar recordatorio por WhatsApp
  if (act === 'whatsapp') {
    if (!t.telefono) {
      mostrarToast('El paciente no tiene número de teléfono registrado.', 'warn');
      return;
    }
    const mensaje = `Hola ${t.nombre}, te recordamos tu turno con el/la ${t.profesion} el día ${t.fecha} es a las ${t.hora}.`;
    const url = `https://wa.me/${t.telefono.replace(/\D/g, '')}?text=${encodeURIComponent(mensaje)}`;
    window.open(url, '_blank');
    mostrarToast('Redirigiendo a WhatsApp...', 'info');
  }

  // ✉️ Enviar recordatorio por Email
  if (act === 'email') {
    if (!t.emailPaciente) {
      mostrarToast('El paciente no tiene email registrado.', 'warn');
      return;
    }
    const asunto = encodeURIComponent('Recordatorio de turno');
    const cuerpo = encodeURIComponent(`Hola ${t.nombre},\n\nLe recordamos su turno con el/la ${t.profesion} el día ${t.fecha} a las ${t.hora}.\n\nSaludos.`);
    const mailto = `mailto:${t.emailPaciente}?subject=${asunto}&body=${cuerpo}`;
    window.location.href = mailto;
    mostrarToast('Abriendo cliente de correo...', 'info');
  }



});

// =====================
// FILTROS
// =====================
const debounce = (fn, ms = 250) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
[inputBuscar, selFiltroProf, inputFiltroFecha].forEach(el => el.addEventListener('input', debounce(renderTabla)));
btnLimpiarFiltros.addEventListener('click', () => {
  inputBuscar.value = ''; selFiltroProf.value = ''; inputFiltroFecha.value = ''; renderTabla();
});

// =====================
// EXPORTAR PDF / CSV
// =====================
btnPDF.addEventListener('click', () => {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(0, 51, 153);
  doc.text('REGISTRO DE TURNOS PROFESIONALES', 105, 18, { align: 'center' });
  doc.line(25, 21, 185, 21);

  doc.setFontSize(12);
  doc.setTextColor(255, 255, 255);
  doc.setFillColor(0, 102, 204);
  doc.rect(12, 26, 186, 10, 'F');
  doc.text('PACIENTE', 14, 33);
  doc.text('PROFESIONAL', 58, 33);
  doc.text('FECHA', 110, 33);
  doc.text('HORA', 138, 33);
  doc.text('OBS.', 160, 33);

  let y = 42;
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  const data = getTurnosFiltrados();
  if (!data.length) doc.text('No hay turnos.', 14, y);
  else data.forEach((t, i) => {
    if (y > 280) { doc.addPage(); y = 20; }
    const fill = i % 2 === 0 ? [240, 248, 255] : [255, 255, 255];
    doc.setFillColor(...fill);
    doc.rect(12, y - 5.8, 186, 9.8, 'F');
    doc.text(t.nombre.slice(0, 26), 14, y);
    doc.text(t.profesion.slice(0, 18), 58, y);
    doc.text(t.fecha, 110, y);
    doc.text(t.hora, 138, y);
    doc.text((t.comentarios || '').slice(0, 22), 160, y);
    y += 10;
  });
  doc.save('turnos_profesionales.pdf');
});

btnCSV.addEventListener('click', () => {
  if (!turnos.length) { alert('No hay turnos para exportar.'); return; }
  const encabezado = ['Paciente', 'Profesional', 'Fecha', 'Hora', 'Observaciones'];
  const filas = turnos.map(t => [t.nombre, t.profesion, t.fecha, t.hora, t.comentarios || '']);
  const csv = [encabezado, ...filas].map(r => r.map(c => `\"${c}\"`).join(',')).join('\\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'turnos_profesionales.csv';
  link.click();
});
// =====================
// 💾 EXPORTAR / IMPORTAR JSON (ETAPA 14)
// =====================
const btnExportJSON = document.getElementById('exportarJSON');
const inputImportJSON = document.getElementById('importarJSON');
const btnImportar = document.getElementById('btnImportar');

// 📤 Exportar todos los turnos como archivo JSON
if (btnExportJSON) {
  btnExportJSON.addEventListener('click', () => {
    if (!turnos.length) {
      mostrarToast('No hay turnos para exportar.', 'warn', 6000);
      return;
    }
    const blob = new Blob([JSON.stringify(turnos, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'turnos_backup.json';
    link.click();
    mostrarToast('Respaldo JSON generado con éxito.', 'success', 6000);
  });
}

// 📥 Botón visible para abrir el selector de archivos
if (btnImportar && inputImportJSON) {
  btnImportar.addEventListener('click', () => inputImportJSON.click());
}

// 🧩 Helper: normaliza registros importados (asegura id y campos esperados)
function normalizarTurno(t) {
  const copia = { ...t };
  // id obligatorio
  if (!copia.id) copia.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  // campos opcionales
  copia.comentarios = (copia.comentarios ?? '').toString();
  copia.telefono = (copia.telefono ?? '').toString();
  copia.emailPaciente = (copia.emailPaciente ?? '').toString();
  copia.notificado = Boolean(copia.notificado);
  return copia;
}

// 📂 Importar un archivo JSON con turnos
if (inputImportJSON) {
  inputImportJSON.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const datos = JSON.parse(event.target.result);

        if (!Array.isArray(datos)) {
          mostrarToast('Archivo inválido: no contiene un arreglo de turnos.', 'error', 8000);
          return;
        }

        // Confirmación antes de reemplazar TODO
        mostrarToastConfirmacion(
          '¿Deseas <strong>reemplazar</strong> los turnos actuales por el respaldo seleccionado?',
          () => {
            // Normaliza y guarda
            turnos = datos.map(normalizarTurno);

            renderTabla();
            renderResumen();
            renderGraficos();
            // Si tenés calendario sincronizado, también se actualizará por el hook de renderTabla()
            mostrarToast('Turnos restaurados correctamente desde el respaldo.', 'success', 8000);
            // Limpia el input para permitir re-importar el mismo archivo si es necesario
            inputImportJSON.value = '';
          },
          12000 // duración extendida del toast de confirmación
        );

      } catch (err) {
        console.error(err);
        mostrarToast('Error al leer el archivo JSON. Verifica el formato.', 'error', 8000);
      }
    };

    reader.readAsText(file);
  });
}

// =====================
// 📥 ETAPA 15 — Importar (UNIR sin reemplazar)
// =====================

// Usamos el mismo input de archivo de la Etapa 14
const btnImportarMerge = document.getElementById('btnImportarMerge');

// Activamos "modoMerge" para saber que el usuario quiere unir y no reemplazar
let modoImportacion = 'reemplazar'; // 'reemplazar' | 'merge'

if (btnImportarMerge && inputImportJSON) {
  btnImportarMerge.addEventListener('click', () => {
    modoImportacion = 'merge';
    inputImportJSON.click();
  });
}

// 🔧 Normaliza strings para clave lógica
const normStr = (s) =>
  (s || '')
    .toString()
    .normalize('NFD')                 // separa acentos
    .replace(/[\u0300-\u036f]/g, '') // quita acentos
    .toLowerCase()
    .trim();

// 🔑 Clave lógica para detectar duplicados
function claveTurno(t) {
  return [
    normStr(t.profesion),
    normStr(t.fecha),
    normStr(t.hora),
    normStr(t.nombre)
  ].join('|');
}

// 🧠 Lógica de MERGE (no duplica; preserva existentes)
function unirTurnos(existing, incoming) {
  const mapa = new Map();
  // 1) cargar existentes en mapa
  existing.forEach(t => mapa.set(claveTurno(t), t));

  let agregados = 0;
  let ignorados = 0;

  incoming.forEach(raw => {
    const t = normalizarTurno(raw); // misma helper de Etapa 14
    const key = claveTurno(t);

    if (!mapa.has(key)) {
      // no existe: agregamos
      mapa.set(key, t);
      agregados++;
    } else {
      // existe: preservamos el existente (opción A)
      ignorados++;
    }
  });

  return {
    resultado: Array.from(mapa.values()),
    agregados,
    ignorados
  };
}

// 🔄 Integramos con el listener de importación YA EXISTENTE (Etapa 14)
// Buscá el `inputImportJSON.addEventListener('change', ...)` de la Etapa 14.
// Dentro del `reader.onload = (...)` ya está el bloque para REEMPLAZAR.
// Debajo de ese `mostrarToastConfirmacion(...)` agregamos este else-if para MERGE:

/*
Reemplazá dentro del reader.onload:

if (!Array.isArray(datos)) { ... }

mostrarToastConfirmacion(
  '¿Deseas <strong>reemplazar</strong> los turnos actuales por el respaldo seleccionado?',
  () => { ... }, 12000
);

POR ESTE BLOQUE COMPLETO:
*/

inputImportJSON?.addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const datos = JSON.parse(event.target.result);
      if (!Array.isArray(datos)) {
        mostrarToast('Archivo inválido: no contiene un arreglo de turnos.', 'error', 8000);
        return;
      }

      if (modoImportacion === 'merge') {
        // --- MODO UNIR (sin reemplazar)
        const { resultado, agregados, ignorados } = unirTurnos(turnos, datos);
        turnos = resultado;

        renderTabla();
        renderResumen();
        renderGraficos();
        mostrarToast(`Importación (unir): +${agregados} agregado(s), ${ignorados} duplicado(s) ignorado(s).`, 'success', 9000);
        inputImportJSON.value = '';
        modoImportacion = 'reemplazar'; // volver a estado por defecto
      } else {
        // --- MODO REEMPLAZAR (comportamiento Etapa 14)
        mostrarToastConfirmacion(
          '¿Deseas <strong>reemplazar</strong> los turnos actuales por el respaldo seleccionado?',
          () => {
            turnos = datos.map(normalizarTurno);

            renderTabla();
            renderResumen();
            renderGraficos();
            mostrarToast('Turnos restaurados correctamente desde el respaldo.', 'success', 8000);
            inputImportJSON.value = '';
          },
          12000
        );
      }
    } catch (err) {
      console.error(err);
      mostrarToast('Error al leer el archivo JSON. Verifica el formato.', 'error', 8000);
    }
  };
  reader.readAsText(file);
});


// =====================
// 🧪 BOTÓN DE TEST DE RECORDATORIOS (Etapa 13 - modo prueba)
// =====================
const btnTestRecordatorios = document.getElementById('btnTestRecordatorios');
if (btnTestRecordatorios) {
  btnTestRecordatorios.addEventListener('click', () => {
    mostrarToast('🧪 Ejecutando test de recordatorios automáticos...', 'info', 4000);
    enviarRecordatoriosAutomaticos();
  });
}


// =====================
// 📊 GRÁFICOS CON CHART.JS
// =====================
let graficoProfesiones = null;
let graficoMensual = null;

function renderGraficos() {
  const ctxProf = document.getElementById('graficoProfesiones');
  const ctxMes = document.getElementById('graficoMensual');
  if (!ctxProf || !ctxMes) return;

  // --- Datos por profesión ---
  const conteo = turnos.reduce((acc, t) => {
    acc[t.profesion] = (acc[t.profesion] || 0) + 1;
    return acc;
  }, {});

  const profesiones = Object.keys(conteo);
  const valores = Object.values(conteo);
  const colores = ['#007bff', '#28a745', '#fd7e14', '#6f42c1', '#17a2b8', '#6c757d'];

  // Destruir gráficos previos (si existen)
  if (graficoProfesiones) graficoProfesiones.destroy();
  if (graficoMensual) graficoMensual.destroy();

  // --- Gráfico de torta por profesión ---
  graficoProfesiones = new Chart(ctxProf, {
    type: 'doughnut',
    data: {
      labels: profesiones,
      datasets: [{
        data: valores,
        backgroundColor: colores.slice(0, profesiones.length),
        borderWidth: 1,
        hoverOffset: 8
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false, // 👈 permite que respete el tamaño del contenedor CSS
      layout: {
        padding: 10
      },
      plugins: {
        title: {
          display: true,
          text: 'Turnos por Profesional',
          font: { size: 18, weight: 'bold' },
          color: '#333',
          padding: { top: 10, bottom: 20 }
        },
        legend: {
          position: 'bottom',
          labels: {
            color: '#555',
            font: { size: 13 },
            padding: 14,
            boxWidth: 14
          }
        },
        tooltip: {
          backgroundColor: '#007bff',
          titleFont: { weight: 'bold' },
          bodyFont: { size: 13 },
          boxPadding: 6,
          cornerRadius: 8
        }
      },
      cutout: '60%', // 👈 mejora estética tipo “donut”
      animation: {
        animateRotate: true,
        animateScale: true,
        duration: 1200
      }
    }
  });


  // --- Gráfico de barras por mes ---
  const porMes = {};
  turnos.forEach(t => {
    const mes = new Date(t.fecha).toLocaleString('es-ES', { month: 'long' });
    porMes[mes] = (porMes[mes] || 0) + 1;
  });

  graficoMensual = new Chart(ctxMes, {
    type: 'bar',
    data: {
      labels: Object.keys(porMes),
      datasets: [{
        label: 'Turnos por mes',
        data: Object.values(porMes),
        backgroundColor: '#007bffaa'
      }]
    },
    options: {
      plugins: {
        title: {
          display: true,
          text: 'Distribución Mensual de Turnos',
          font: { size: 16, weight: 'bold' }
        }
      },
      scales: {
        y: { beginAtZero: true, ticks: { stepSize: 1 } }
      }
    }
  });
}


renderTabla();
renderResumen();
renderGraficos();

// =====================
// 💾 ETAPA 21A — Backup Automático en Firestore
// =====================


// =====================
// 💾 ETAPA 21A — Backup Automático en Firestore
// =====================

async function crearBackupAutomatico() {
  if (!auth.currentUser) return;

  try {
    // 🔹 Obtener todos los turnos del usuario
    const baseRef = collection(db, "turnos"); // 👈 ESTA LÍNEA ES LA CLAVE
    const q = isAdmin
      ? query(baseRef)
      : query(baseRef, where("ownerUid", "==", auth.currentUser.uid));

    const snap = await getDocs(q);
    const listaTurnos = snap.docs.map(d => ({ id: d.id, ...d.data() }));

    // 🔹 Guardar en la colección "backups"
    const backupRef = collection(db, "backups");
    const docRef = doc(backupRef, `${auth.currentUser.uid}_${new Date().toISOString()}`);

    await setDoc(docRef, {
      uid: auth.currentUser.uid,
      email: auth.currentUser.email,
      timestamp: serverTimestamp(),
      totalTurnos: listaTurnos.length,
      data: listaTurnos
    });

    mostrarToast(`📦 Backup automático creado (${listaTurnos.length} turnos)`, 'success', 6000);
  } catch (err) {
    console.error("Error creando backup:", err);
    mostrarToast("⚠️ Error creando backup automático", "error", 6000);
  }
}


// =====================
// 💾 ETAPA 21B — Limpieza Automática de Backups Antiguos
// =====================
async function limpiarBackupsViejos() {
  if (!auth.currentUser) return;

  try {
    const q = query(
      collection(db, "backups"),
      where("uid", "==", auth.currentUser.uid),
      orderBy("timestamp", "desc")
    );

    const snap = await getDocs(q);
    const docs = snap.docs;

    // Si hay más de 5, se eliminan los más antiguos
    if (docs.length > 5) {
      const eliminar = docs.slice(5); // deja los 5 más nuevos
      for (const docu of eliminar) {
        await deleteDoc(docu.ref);
      }
      mostrarToast(`🧹 Se limpiaron ${eliminar.length} backups antiguos.`, "info", 6000);
    }
  } catch (err) {
    console.error("Error limpiando backups viejos:", err);
    mostrarToast("⚠️ Error limpiando backups antiguos", "error", 6000);
  }
}


// ⏱️ Ejecutar automáticamente cada 6 horas
setInterval(async () => {
  await crearBackupAutomatico();
  await limpiarBackupsViejos();
}, 6 * 60 * 60 * 1000);

// ⏱️ Ejecutar también 30 segundos después del login (para test)
setTimeout(async () => {
  await crearBackupAutomatico();
  await limpiarBackupsViejos();
}, 30000);


// ⏱️ Ejecutar también 30 segundos después del login (para test)
setTimeout(() => crearBackupAutomatico(), 30000);



// 🧠 Esperar 10 segundos tras cargar la página antes de enviar recordatorios automáticos
setTimeout(() => {
  enviarRecordatoriosAutomaticos();
}, 10000); // ⏱️ 10 segundos de retardo

// 🔁 Revisar cada 15 minutos si hay turnos próximos
setInterval(enviarRecordatoriosAutomaticos, 15 * 60 * 1000);




// =====================
// ⏰ RECORDATORIO AUTOMÁTICO DE TURNOS PRÓXIMOS
// =====================
function verificarTurnosProximos() {
  if (!turnos.length) return;

  const ahora = new Date();
  const mañana = new Date(ahora.getTime() + 24 * 60 * 60 * 1000); // +24 h

  const proximos = turnos.filter(t => {
    const fechaHora = new Date(`${t.fecha}T${t.hora}`);
    return fechaHora >= ahora && fechaHora <= mañana;
  });

  if (proximos.length > 0) {
    const lista = proximos
      .map(t => `📅 ${t.fecha} — ${t.hora} (${t.profesion}: ${t.nombre})`)
      .join('\n');

    // 🔸 Calcular duración dinámica: 4 s base + 0.8 s por línea
    const duracion = 4000 + (lista.split('\n').length * 800);

    mostrarToast(
      `Tienes ${proximos.length} turno(s) próximo(s):\n${lista}`,
      'info',
      duracion
    );
  }
}







// =====================
// 🤖 ENVÍO AUTOMÁTICO DE RECORDATORIOS POR WHATSAPP
// =====================
function enviarRecordatoriosAutomaticos() {
  if (!turnos.length) return;

  const ahora = new Date();
  const limite = new Date(ahora.getTime() + 2 * 60 * 60 * 1000); // ⏰ Próximas 2 horas

  const turnosProximos = turnos.filter(t => {
    if (!t.telefono) return false; // solo si hay teléfono
    const fechaHora = new Date(`${t.fecha}T${t.hora}`);
    return fechaHora >= ahora && fechaHora <= limite;
  });

  turnosProximos.forEach(t => {
    const mensaje = `Hola ${t.nombre}, te recordamos tu turno con el/la ${t.profesion} hoy a las ${t.hora}.`;
    const url = `https://wa.me/${t.telefono.replace(/\D/g, '')}?text=${encodeURIComponent(mensaje)}`;

    // Verificar si ya se notificó este turno
    mostrarToastConfirmacion(
      `¿Enviar recordatorio automático a <strong>${t.nombre}</strong> (${t.profesion})?`,
      () => {
        window.open(url, '_blank');
        t.notificado = true;

        mostrarToast(`Recordatorio enviado a ${t.nombre}`, 'success', 7000);
        renderTabla();
      }
    );

  });


}


// =====================
// 📅 FULLCALENDAR (Etapa 5)
// =====================
document.addEventListener('DOMContentLoaded', () => {
  const calendarEl = document.getElementById('calendar');
  if (!calendarEl) return;

  const calendar = new FullCalendar.Calendar(calendarEl, {
    initialView: 'dayGridMonth',
    locale: 'es',
    height: 'auto',
    firstDay: 1,
    buttonText: {
      today: 'Hoy',
      month: 'Mes',
      week: 'Semana',
      day: 'Día',
      list: 'Lista'
    },
    titleFormat: { year: 'numeric', month: 'long' },
    allDayText: 'Todo el día',
    noEventsText: 'No hay turnos registrados',
    headerToolbar: {
      left: 'prev,next today',
      center: 'title',
      right: 'dayGridMonth,timeGridWeek,timeGridDay,listWeek'
    },

    // 📌 Muestra los turnos almacenados
    events: obtenerEventosTurnos(),

    /// 🪟 Al hacer clic en un evento => abrir modal
    eventClick: function (info) {
      const evento = info.event.extendedProps;
      const idTurno = turnos.find(t =>
        t.nombre === info.event.title &&
        t.fecha === info.event.startStr.split('T')[0]
      )?.id;

      // Mostrar datos en el modal
      document.getElementById('modalPaciente').textContent = info.event.title;
      document.getElementById('modalProfesion').textContent = evento.profesion;
      document.getElementById('modalFecha').textContent = new Date(info.event.start).toLocaleDateString('es-AR');
      document.getElementById('modalHora').textContent = evento.hora;
      document.getElementById('modalComentarios').textContent = evento.comentarios || 'Sin observaciones';

      // Mostrar modal
      const modal = document.getElementById('modalTurno');
      modal.style.display = 'flex';

      // Cerrar modal
      document.getElementById('cerrarModal').onclick = () => (modal.style.display = 'none');
      window.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };

      // ✏️ Editar turno (llena el formulario con los datos del evento)
      document.getElementById('editarTurnoBtn').onclick = () => {
        const turno = turnos.find(t => t.id === idTurno);
        if (turno) {
          document.getElementById('nombre').value = turno.nombre;
          document.getElementById('profesion').value = turno.profesion;
          document.getElementById('fecha').value = turno.fecha;
          document.getElementById('hora').value = turno.hora;
          document.getElementById('comentarios').value = turno.comentarios;
          editId = idTurno;
          modal.style.display = 'none';
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      };

      // 🗑️ Eliminar turno (sincronizado con Firestore)
      document.getElementById('eliminarTurnoBtn').onclick = async () => {
        if (!idTurno) return;
        mostrarToastConfirmacion(
          '¿Deseas eliminar este turno?',
          async () => {
            await eliminarTurnoFirestore(idTurno);
            mostrarToast('Turno eliminado.', 'info');
            modal.style.display = 'none';
          }
        );
      };
    },

    // 🆕 Crear turno desde el calendario (Etapa 5)
    dateClick: function (info) {
      const fechaSeleccionada = info.dateStr;

      // Completa la fecha del formulario automáticamente
      document.getElementById('fecha').value = fechaSeleccionada;

      // Hace scroll al formulario
      window.scrollTo({ top: 0, behavior: 'smooth' });

      // Resalta el formulario por un momento
      const form = document.getElementById('turnoForm');
      form.style.boxShadow = '0 0 12px 2px rgba(0,123,255,0.3)';
      setTimeout(() => form.style.boxShadow = 'none', 1500);
    }
  });

  // Renderizar calendario
  calendar.render();
  renderResumen();
  renderGraficos();


  // 🔁 Actualizar calendario si cambian los turnos
  const renderCalendario = () => {
    calendar.removeAllEvents();
    calendar.addEventSource(obtenerEventosTurnos());
  };

  // Sincronizar tabla ↔ calendario
  const renderOriginal = renderTabla;
  renderTabla = function () {
    renderOriginal();
    renderCalendario();
  };

  // Obtener eventos desde la lista de turnos
  // 🎨 Colores por tipo de profesional
  function obtenerEventosTurnos() {
    const colores = {
      'Médico': '#007bff',
      'Odontólogo': '#28a745',
      'Kinesiólogo': '#fd7e14',
      'Psicólogo': '#6f42c1',
      'Nutricionista': '#17a2b8',
      'Otro': '#6c757d'
    };

    return turnos.map(t => ({
      title: t.nombre,
      start: `${t.fecha}T${t.hora}`,
      profesion: t.profesion,
      hora: t.hora,
      comentarios: t.comentarios,
      backgroundColor: colores[t.profesion] || '#6c757d',
      borderColor: colores[t.profesion] || '#6c757d',
      textColor: '#fff'
    }));
  }

});

// 🔍 TEST: Verificar permisos para leer backups
async function testLeerBackups() {
  try {
    const colBackups = collection(db, "backups");
    const snap = await getDocs(colBackups);
    console.log("✅ Acceso correcto. Total backups:", snap.size);
  } catch (err) {
    console.error("❌ Error al leer backups:", err);
  }
}


// 🔍 TEST: verificar lectura de backups (para depuración)
async function testBackups() {
  try {
    const snap = await getDocs(collection(db, "backups"));
    console.log("✅ Lectura correcta. Total backups:", snap.size);
  } catch (err) {
    console.error("❌ Error al leer backups:", err);
  }
}


