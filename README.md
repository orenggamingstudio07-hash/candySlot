# Sugar Rush 3D - Candy Crush Saga Slot Casino

A full-stack 3D interactive Slot Casino game inspired by **Candy Crush Saga**, featuring:
- **Backend**: Spring Boot 3.4 + MongoDB (`backend/`)
- **Player 3D Casino Frontend**: React + Vite + Tailwind CSS + Three.js (`frontend/`)
- **Casino Admin Ops Panel**: React + Vite + Tailwind CSS (`admin/`)

Every subproject (`backend/`, `frontend/`, `admin/`) includes `.env`, `.env.example`, and `.gitignore`, while the root directory includes `.gitignore`.

## Prerequisites
- Java 21+ (tested with Java 25 LTS)
- Node.js 20+ & npm
- MongoDB running on `mongodb://localhost:27017` (database: `candyslot`)

## Running Locally

### 1. Backend (Port `8080`)
Configure `backend/.env` if needed, then run with Maven (or Maven wrapper cache):
```powershell
cd backend
mvn spring-boot:run
```
Seeded demo credentials:
- **Player**: `sugarplayer` / `Candy@123`
- **Admin**: `admin` / `Admin@123`

### 2. 3D Slot Frontend (Port `5173`)
```powershell
cd frontend
npm install
npm run dev
```

### 3. Admin Panel (Port `5174`)
```powershell
cd admin
npm install
npm run dev
```
# candySlot
