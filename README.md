# 🎓 AcadPulse — Student Academic Tracker

<p align="center">
  <strong>A personal academic tracking platform to manage student performance, attendance, marks and academic progress.</strong>
</p>

<p align="center">
  <a href="https://acadpulse.netlify.app/">🌐 Live Website</a> •
  <a href="https://github.com/pranathi2203/AcadPulse">📂 GitHub Repository</a>
</p>

<p align="center">
  ![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
  ![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
  ![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
  ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
  ![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
</p>

---

## ✨ About the Project

**AcadPulse** is a web-based Student Academic Tracker designed to make academic record management easier and more organized.

It provides students with a centralized dashboard to monitor their academic performance, maintain subject-wise records and track their progress throughout the semester.

The application combines a modern interface with authentication and database-backed academic records.

## 🚀 Features

- **Personal Dashboard** — View academic performance and important statistics in one place.
- **Student Profile** — Manage personal and academic details.
- **Attendance Management** — Record and monitor subject-wise attendance.
- **Marks Management** — Maintain assessment marks and academic scores.
- **CGPA & SGPA Tracking** — View and manage semester-wise academic performance.
- **Performance Analytics** — Visualize academic progress through interactive charts.
- **Customizable Settings** — Configure academic targets and preferences.
- **Authentication** — Individual student accounts.
- **Cloud Database** — Store academic information using Supabase.

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| React | Frontend development |
| JavaScript | Application logic |
| Vite | Development and build tool |
| Tailwind CSS | Styling and responsive design |
| React Router | Page navigation |
| Recharts | Data visualization |
| Lucide React | Icons |
| Supabase | Authentication and database |
| PostgreSQL | Data storage |
| Netlify | Deployment |

## 📸 Application Preview

Visit the live application to explore the interface:

**[Open AcadPulse →](https://acadpulse.netlify.app/)**

*Screenshots can be added here as the application evolves.*

## ⚙️ Getting Started

Follow these steps to run AcadPulse locally.

### 1. Clone the repository

```bash
git clone https://github.com/pranathi2203/AcadPulse.git
```

### 2. Navigate to the project directory

```bash
cd AcadPulse
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env` file in the project root:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

Add your own Supabase project URL and publishable key.

### 5. Start the development server

```bash
npm run dev
```

Open the local URL displayed in your terminal.

## 🔐 Security

- Individual student authentication.
- Row Level Security (RLS) policies for protecting academic records.
- Environment variables for project configuration.
- Private credentials must never be committed to the repository.

## 📁 Project Structure

```text
AcadPulse/
│
├── public/
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── charts/
│   │   ├── layout/
│   │   └── ui/
│   ├── context/
│   ├── data/
│   ├── lib/
│   ├── pages/
│   ├── services/
│   └── utils/
│
├── supabase/
├── .gitignore
├── index.html
├── package.json
└── vite.config.js
```

## 🎯 Project Goals

- Make academic record management simpler.
- Provide a clear overview of student performance.
- Help students monitor attendance and academic progress.
- Build a responsive and user-friendly academic management platform.

## 👩‍💻 Developer

**Pranathi Kuchimanchi**

Computer Science & Engineering Student

[![GitHub](https://img.shields.io/badge/GitHub-pranathi2203-181717?style=for-the-badge&logo=github)](https://github.com/pranathi2203)

---

<p align="center">
  <strong>Built with 💜 to make academic tracking simpler.</strong>
</p>
