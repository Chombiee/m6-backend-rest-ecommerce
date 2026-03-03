# Portafolio Módulo 6 – Backend REST con Node.js

API RESTful desarrollada con Node.js y Express para un e-commerce.  
Implementa manejo de archivos con File System (fs), persistencia en JSON, uso de UUID y códigos de estado HTTP correctos.

---

## 🚀 Tecnologías utilizadas

- Node.js
- Express
- File System (fs)
- UUID
- JSON

---

## 📁 Estructura del proyecto

m6-backend/  
├─ public/  
├─ data/  
│  ├─ productos.json  
│  └─ ventas.json  
├─ server.js  
├─ package.json  

---

## 📌 Endpoints implementados

- GET / → sirve la aplicación cliente
- GET /productos → obtiene todos los productos
- POST /producto → crea un nuevo producto
- PUT /producto → actualiza un producto existente
- DELETE /producto → elimina un producto por id
- POST /venta → registra una venta, calcula el total y actualiza inventario
- GET /ventas → obtiene todas las ventas registradas

---

## 🛒 Lógica de venta

- Calcula el monto total de la compra
- Genera ID único con UUID
- Guarda la venta en ventas.json
- Descuenta stock en productos.json
- Maneja errores con try/catch
- Utiliza códigos HTTP correctos (200, 201, 400, 404, 409, 500)

---

## ▶️ Instalación y ejecución

Instalar dependencias:

npm install

Iniciar servidor:

npm start

Servidor disponible en:

http://localhost:3000