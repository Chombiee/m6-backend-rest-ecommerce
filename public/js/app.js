async function cargarProductos() {
  try {
    const res = await fetch('/productos');
    catalogo = await res.json();
    renderizarCatalogo();
  } catch (error) {
    console.error("Error cargando productos");
  }
}

async function cargarVentas() {
  const res = await fetch("/ventas");
  const ventas = await res.json();

  console.log("Ventas:", ventas);
}

let catalogo = [];

let carrito = [];
let descuentoActivo = false;


const PASSWORD_MAESTRA = "1234";
let usuarioLogueado = false;
let nombreUsuarioActual = "";


/**
 * Agrega un producto al carrito
 * @param {number} idProducto - ID del producto a agregar
 */
function agregarProducto(idProducto) {
  const prod = catalogo.find(p => p.id === idProducto);
  if (prod) {
    carrito.push({ ...prod });
    renderizarCarrito();
    actualizarBadgeCarrito();
    mostrarNotificacion(`${prod.nombre} agregado al carrito`, 'success');
  }
}

/**
 * Quita una instancia del producto del carrito
 * @param {number} idProducto - ID del producto a quitar
 */
function quitarProducto(idProducto) {
  const idx = carrito.findIndex(p => p.id === idProducto);
  if (idx >= 0) {
    const nombreProducto = carrito[idx].nombre;
    carrito.splice(idx, 1);
    renderizarCarrito();
    actualizarBadgeCarrito();
    mostrarNotificacion(`${nombreProducto} eliminado del carrito`, 'info');
  }
}

/**
 * Aplica un descuento basado en el código ingresado
 * @param {string} codigoDescuento - Código de descuento
 * @returns {number} Factor de descuento (1 = sin descuento, 0.85 = 15% off)
 */
function aplicarDescuento(codigoDescuento) {
  if (codigoDescuento === "DESC15") {
    carrito.forEach(p => p.descuentoAplicado = true);
    descuentoActivo = true;
    return 0.85; // 15% de descuento
  }
  descuentoActivo = false;
  return 1; // Sin descuento
}

/**
 * Calcula el total del carrito con descuento opcional
 * @param {string} codigo - Código de descuento opcional
 * @returns {number} Total calculado
 */
function calcularTotal(codigo = "") {
  const factor = codigo ? aplicarDescuento(codigo) : (descuentoActivo ? 0.85 : 1);
  const total = carrito.reduce((acc, p) => acc + p.precio, 0);
  return Math.round(total * factor);
}

/**
 * Calcula el subtotal sin descuento
 * @returns {number} Subtotal
 */
function calcularSubtotal() {
  return carrito.reduce((acc, p) => acc + p.precio, 0);
}

/**
 * Renderiza la tabla del carrito en el HTML
 */
function renderizarCarrito() {
  const tbody = document.querySelector("#carrito-tbody");
  
  if (carrito.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="3" class="text-center text-muted py-4">
          <i class="bi bi-cart-x fs-1"></i>
          <p class="mt-2">El carrito está vacío</p>
        </td>
      </tr>
    `;
    document.querySelector("#subtotal").textContent = formatearPrecio(0);
    document.querySelector("#total").textContent = formatearPrecio(0);
    return;
  }

  // Agrupar productos por ID para mostrar cantidad
  const productosAgrupados = {};
  carrito.forEach(p => {
    if (productosAgrupados[p.id]) {
      productosAgrupados[p.id].cantidad++;
    } else {
      productosAgrupados[p.id] = { ...p, cantidad: 1 };
    }
  });

  tbody.innerHTML = Object.values(productosAgrupados).map(p => `
    <tr>
      <td>
        <strong>${p.nombre}</strong>
        <span class="badge bg-secondary ms-2">x${p.cantidad}</span>
      </td>
      <td>${formatearPrecio(p.precio * p.cantidad)}</td>
      <td class="text-center">
        <button class="btn btn-sm btn-success me-1" onclick="agregarProducto(${p.id})" 
                title="Agregar uno más">
          <i class="bi bi-plus-circle"></i>
        </button>
        <button class="btn btn-sm btn-danger" onclick="quitarProducto(${p.id})"
                title="Quitar uno">
          <i class="bi bi-dash-circle"></i>
        </button>
      </td>
    </tr>
  `).join('');

  // Actualizar totales
  const subtotal = calcularSubtotal();
  const total = calcularTotal();
  
  document.querySelector("#subtotal").textContent = formatearPrecio(subtotal);
  document.querySelector("#total").textContent = formatearPrecio(total);

  // Guardar en localStorage
  guardarCarritoEnStorage();
}

/**
 * Actualiza el badge del carrito en la navbar
 */
function actualizarBadgeCarrito() {
  const badge = document.querySelector("#badge-carrito");
  badge.textContent = carrito.length;
  
  if (carrito.length > 0) {
    badge.classList.remove('bg-danger');
    badge.classList.add('bg-success');
  } else {
    badge.classList.remove('bg-success');
    badge.classList.add('bg-danger');
  }
}

/**
 * Aplica el código de descuento desde el input
 */
function aplicarCodigoDescuento() {
  const input = document.querySelector("#input-descuento");
  const codigo = input.value.trim().toUpperCase();
  const mensajeDiv = document.querySelector("#mensaje-descuento");

  if (codigo === "DESC15") {
    aplicarDescuento(codigo);
    renderizarCarrito();
    mensajeDiv.textContent = "✓ Descuento del 15% aplicado correctamente";
    mensajeDiv.className = "text-success fw-bold";
    mostrarNotificacion("¡Descuento aplicado! 15% OFF", 'success');
  } else {
    descuentoActivo = false;
    renderizarCarrito();
    mensajeDiv.textContent = "✗ Código de descuento inválido";
    mensajeDiv.className = "text-danger";
    mostrarNotificacion("Código de descuento inválido", 'warning');
  }
}

/**
 * Formatea un número como precio en pesos chilenos
 * @param {number} precio - Precio a formatear
 * @returns {string} Precio formateado
 */
function formatearPrecio(precio) {
  return new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP'
  }).format(precio);
}

// Finalizar compra
async function finalizarCompra() {
  if (carrito.length === 0) {
    mostrarNotificacion("El carrito está vacío", 'warning');
    return;
  }

  if (!usuarioLogueado) {
    mostrarNotificacion("Debes iniciar sesión para finalizar la compra", 'warning');
    mostrarModal('login');
    return;
  }

  try {
    const res = await fetch('/venta', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        productos: carrito,
        usuario: nombreUsuarioActual
      })
    });

    const data = await res.json();

    if (!res.ok) {
      mostrarNotificacion(data.error, 'danger');
      return;
    }

    mostrarNotificacion("¡Compra realizada con éxito!", 'success');

    carrito = [];
    renderizarCarrito();
    actualizarBadgeCarrito();

    cargarProductos(); // refresca stock visual

  } catch (error) {
    mostrarNotificacion("Error conectando con el servidor", 'danger');
  }
}

// ============================================
// FUNCIONES DE AUTENTICACIÓN
// ============================================

/**
 * Muestra el modal de autenticación
 * @param {string} tipo - Tipo de modal (login o registro)
 */
function mostrarModal(tipo) {
  const modal = new bootstrap.Modal(document.getElementById('modalAuth'));
  const titulo = document.getElementById('modal-titulo');
  
  titulo.innerHTML = '<i class="bi bi-person-circle"></i> Iniciar Sesión';
  
  // Limpiar mensajes previos
  document.getElementById('mensaje-error').classList.add('d-none');
  document.getElementById('mensaje-exito').classList.add('d-none');
  document.getElementById('input-usuario').value = '';
  document.getElementById('input-password').value = '';
  
  modal.show();
}

/**
 * Procesa el login del usuario
 */
function procesarLogin() {
  const usuario = document.getElementById('input-usuario').value.trim();
  const password = document.getElementById('input-password').value;
  
  iniciarSesion(usuario, password);
}

/**
 * Inicia sesión validando las credenciales
 * @param {string} usuario - Nombre de usuario
 * @param {string} password - Contraseña
 */
function iniciarSesion(usuario, password) {
  const mensajeError = document.getElementById('mensaje-error');
  const mensajeExito = document.getElementById('mensaje-exito');

  if (!usuario || !password) {
    mensajeError.textContent = "Por favor completa todos los campos";
    mensajeError.classList.remove('d-none');
    return;
  }

  if (password === PASSWORD_MAESTRA) {
    usuarioLogueado = true;
    nombreUsuarioActual = usuario;
    
    console.log("✓ Usuario logueado:", usuario);
    
    // Mostrar mensaje de éxito
    mensajeError.classList.add('d-none');
    mensajeExito.classList.remove('d-none');
    
    // Actualizar UI
    setTimeout(() => {
      const modal = bootstrap.Modal.getInstance(document.getElementById('modalAuth'));
      modal.hide();
      actualizarUIUsuario();
      mostrarNotificacion(`¡Bienvenido, ${usuario}!`, 'success');
    }, 1000);
    
  } else {
    console.warn("✗ Credenciales inválidas");
    mensajeError.textContent = "Contraseña incorrecta. Intenta con: 1234";
    mensajeError.classList.remove('d-none');
    mensajeExito.classList.add('d-none');
  }
}

/**
 * Actualiza la interfaz cuando el usuario inicia sesión
 */
function actualizarUIUsuario() {
  const navLogin = document.getElementById('nav-login');
  const navUsuario = document.getElementById('nav-usuario');
  const nombreSpan = document.getElementById('nombre-usuario');
  
  navLogin.classList.add('d-none');
  navUsuario.classList.remove('d-none');
  nombreSpan.textContent = nombreUsuarioActual;
}

/**
 * Cierra la sesión del usuario
 */
function cerrarSesion() {
  usuarioLogueado = false;
  nombreUsuarioActual = "";
  
  const navLogin = document.getElementById('nav-login');
  const navUsuario = document.getElementById('nav-usuario');
  
  navLogin.classList.remove('d-none');
  navUsuario.classList.add('d-none');
  
  mostrarNotificacion("Sesión cerrada correctamente", 'info');
  console.log("✓ Sesión cerrada");
}

// ============================================
// FUNCIONES DE CATÁLOGO
// ============================================

/**
 * Renderiza el catálogo de productos
 */
function renderizarCatalogo() {
  const contenedor = document.getElementById('productos-catalogo');
  
  contenedor.innerHTML = catalogo.map(producto => `
    <div class="col-md-6 col-lg-4">
      <div class="card h-100 shadow-sm producto-card">
        <img src="${producto.imagen}" class="card-img-top" alt="${producto.nombre}">
        <div class="card-body d-flex flex-column">
          <h5 class="card-title">${producto.nombre}</h5>
          <p class="card-text text-muted">${producto.descripcion}</p>
          <div class="mt-auto">
            <p class="card-text">
              <span class="h4 text-primary">${formatearPrecio(producto.precio)}</span>
            </p>
            <button class="btn btn-primary w-100" onclick="agregarProducto(${producto.id})">
              <i class="bi bi-cart-plus"></i> Agregar al Carrito
            </button>
          </div>
        </div>
      </div>
    </div>
  `).join('');
}

// ============================================
// UTILIDADES
// ============================================

/**
 * Muestra una notificación toast
 * @param {string} mensaje - Mensaje a mostrar
 * @param {string} tipo - Tipo de notificación (success, info, warning, danger)
 */
function mostrarNotificacion(mensaje, tipo = 'info') {
  // Crear contenedor de toast si no existe
  let toastContainer = document.getElementById('toast-container');
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.id = 'toast-container';
    toastContainer.className = 'toast-container position-fixed bottom-0 end-0 p-3';
    toastContainer.style.zIndex = '9999';
    document.body.appendChild(toastContainer);
  }

  const iconos = {
    success: 'bi-check-circle-fill',
    info: 'bi-info-circle-fill',
    warning: 'bi-exclamation-triangle-fill',
    danger: 'bi-x-circle-fill'
  };

  const toastHTML = `
    <div class="toast align-items-center text-bg-${tipo} border-0" role="alert">
      <div class="d-flex">
        <div class="toast-body">
          <i class="bi ${iconos[tipo]} me-2"></i>${mensaje}
        </div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
      </div>
    </div>
  `;

  toastContainer.insertAdjacentHTML('beforeend', toastHTML);
  const toastElement = toastContainer.lastElementChild;
  const toast = new bootstrap.Toast(toastElement, { delay: 3000 });
  toast.show();

  // Eliminar el toast del DOM después de que se oculte
  toastElement.addEventListener('hidden.bs.toast', () => {
    toastElement.remove();
  });
}

/**
 * Guarda el carrito en localStorage
 */
function guardarCarritoEnStorage() {
  localStorage.setItem('carrito', JSON.stringify(carrito));
  localStorage.setItem('descuentoActivo', descuentoActivo);
}

/**
 * Carga el carrito desde localStorage
 */
function cargarCarritoDesdeStorage() {
  const carritoGuardado = localStorage.getItem('carrito');
  const descuentoGuardado = localStorage.getItem('descuentoActivo');
  
  if (carritoGuardado) {
    carrito = JSON.parse(carritoGuardado);
    descuentoActivo = descuentoGuardado === 'true';
    renderizarCarrito();
    actualizarBadgeCarrito();
  }
}

/**
 * Inicializa la aplicación
 */
function inicializarApp() {
  cargarProductos();
  cargarCarritoDesdeStorage();
  
  // Event listener para Enter en el campo de descuento
  document.getElementById('input-descuento').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      aplicarCodigoDescuento();
    }
  });

  // Event listener para Enter en el modal de login
  document.getElementById('input-password').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      procesarLogin();
    }
  });

  console.log("✓ Aplicación E-Commerce inicializada correctamente");
  console.log("📦 Catálogo cargado:", catalogo.length, "productos");
}

// Ejecutar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', inicializarApp);
