# ✏️ PropapeWeb

Sistema web de ventas e inventario para papelería.

## 🛠️ Tecnologías

- **Frontend:** React + Vite
- **Backend:** Node.js + Express
- **Base de datos:** PostgreSQL
- **Autenticación:** JWT

---

## 🚀 Instalación y Uso

Sigue estos pasos para levantar el entorno de desarrollo local.

### 💻 1. Clonar el repositorio

Si aún no has descargado el proyecto en tu máquina, abre tu terminal y ejecuta:

````bash
git clone [https://github.com/OmarMoralesLeon/PropapeWeb.git](https://github.com/OmarMoralesLeon/PropapeWeb.git)
cd PropapeWeb
🎨 2. Configurar y arrancar el Frontend
El código del frontend se encuentra directamente en la raíz del proyecto. Abre una terminal y ejecuta:

Bash
# Instalar las dependencias de React y Vite
npm install

# Iniciar el servidor de desarrollo del frontend
npm run dev
⚙️ 3. Configurar y arrancar el Backend
El servidor de la API se encuentra dentro de la carpeta correspondiente. Abre una segunda terminal, navega hacia esa carpeta y levanta el servicio:

Bash
# Entrar a la carpeta del backend
cd "backend de propapeweb"

# Instalar las dependencias de Node.js y Express
npm install

# Iniciar el servidor de desarrollo del backend
npm run dev
⚙️ Variables de Entorno
Para que el backend funcione correctamente, debes crear un archivo llamado .env dentro de la carpeta "backend de propapeweb". Puedes guiarte y copiar el contenido del archivo .env.ejemplo que se encuentra en la raíz:

Fragmento de código
PORT=4000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=propapeweb
DB_USER=postgres
DB_PASSWORD=tu_contraseña
JWT_SECRET=tu_secreto
👤 Credenciales de Prueba
Una vez que el sistema esté corriendo, puedes utilizar los siguientes datos para acceder al panel de administración:

Usuario / Admin: admin@propapeweb.com

Contraseña: Admin2026$


---

### ¿Cómo lo subes ahora a GitHub?
Una vez que hayas guardado el archivo con este contenido, ejecuta estos tres comandos en tu terminal para actualizar tu repositorio en la nube:

```bash
git add README.md
git commit -m "Documentación: PASO 8 - README.md completo y adaptado"
git push
````
