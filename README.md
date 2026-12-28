# CampusHire 🎓

### A Smart College Placement Management Platform

CampusHire is a full-stack college placement management platform designed to simplify and streamline the campus recruitment process. It provides a centralized environment where students can explore job opportunities, recruiters can manage recruitment activities, and administrators can oversee the entire placement ecosystem.

The platform focuses on simplifying placement workflows through role-based dashboards, application tracking, resume management, and centralized recruitment administration.

---

## 🚀 Features

### 👨‍🎓 Student Portal
- Secure student registration and login.
- Personalized student dashboard.
- Browse and explore available job opportunities.
- View detailed job descriptions and eligibility criteria.
- Apply for jobs using uploaded resumes.
- Maintain multiple resumes for different job roles.
- Track application status.
- Save interesting job opportunities.
- Receive placement notifications.
- Manage personal and academic profiles.
- Light and dark theme support.

### 🏢 Recruiter Portal
- Dedicated recruiter registration and dashboard.
- Manage company profiles.
- Create and publish job opportunities.
- Edit and manage job postings.
- View applicants for published jobs.
- Review student profiles and resumes.
- Update application statuses.
- Monitor recruitment activities.

### 🛡️ Admin Portal
- Dedicated administrator dashboard.
- Manage student accounts.
- Manage recruiter accounts and approval requests.
- Monitor job postings.
- Manage student applications.
- View placement reports and analytics.
- Configure platform settings.
- Centralized placement administration.

---

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React.js |
| Build Tool | Vite |
| Styling | Tailwind CSS |
| Icons | Lucide React |
| Backend | Supabase |
| Database | PostgreSQL |
| Authentication | Supabase Auth |
| File Storage | Supabase Storage |
| Security | Row Level Security (RLS) |
| Routing | React Router |
| Version Control | Git & GitHub |
| Deployment | Vercel (Planned) |

---

## 🏗️ Architecture

CampusHire follows a role-based application architecture.

```text
                 CampusHire
                     |
          React Frontend (Vite)
                     |
              Supabase Backend
                     |
       +-------------+-------------+
       |             |             |
     Student      Recruiter       Admin
      Portal        Portal        Portal
       |             |             |
       +-------------+-------------+
                     |
              PostgreSQL
                     |
           Supabase Authentication
                     |
              Supabase Storage
```

---

## 📂 Project Structure

```text
campushire/
│
├── public/
│
├── src/
│   ├── components/
│   │   ├── AppHeader.jsx
│   │   ├── AppSidebar.jsx
│   │   ├── DashboardLayout.jsx
│   │   ├── RecruiterLayout.jsx
│   │   ├── AdminLayout.jsx
│   │   └── ResumeLibrary.jsx
│   │
│   ├── context/
│   │   ├── AuthContext.jsx
│   │   └── ThemeContext.jsx
│   │
│   ├── lib/
│   │   └── supabaseClient.js
│   │
│   ├── pages/
│   │   ├── Dashboard.jsx
│   │   ├── Login.jsx
│   │   ├── Register.jsx
│   │   ├── Profile.jsx
│   │   ├── Jobs.jsx
│   │   ├── JobDetails.jsx
│   │   ├── ApplyJob.jsx
│   │   ├── MyApplications.jsx
│   │   ├── SavedJobs.jsx
│   │   ├── StudentNotifications.jsx
│   │   ├── RecruiterDashboard.jsx
│   │   ├── RecruiterJobs.jsx
│   │   ├── RecruiterApplicants.jsx
│   │   └── AdminDashboard.jsx
│   │
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
│
├── .env.example
├── .gitignore
├── index.html
├── package.json
└── README.md
```

---

## ⚙️ Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/campushire.git
```

### 2. Navigate to the project directory

```bash
cd campushire
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env` file in the root directory.

Add your Supabase project credentials:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Use your actual Supabase project URL and publishable/anon key.

**Never expose your Supabase service-role key or secret key in frontend code.**

### 5. Start the development server

```bash
npm run dev
```

Open the local URL displayed in your terminal, usually:

```text
http://localhost:5173
```

---

## 🔐 Security

CampusHire uses Supabase security features to protect application data.

- Supabase Authentication for user authentication.
- Role-based access control for students, recruiters, and administrators.
- PostgreSQL Row Level Security (RLS).
- Protected application routes.
- Private resume storage.
- User-specific data access policies.
- Environment variables for project configuration.

---

## 🎯 Project Objectives

- Simplify the college placement process.
- Provide separate workspaces for students, recruiters, and administrators.
- Improve recruitment workflow management.
- Make job applications and tracking easier.
- Centralize placement-related information.
- Provide a secure and scalable platform.

---

## 🔮 Future Enhancements

- Email and real-time notification integration.
- Advanced placement analytics and reporting.
- Resume analysis and job recommendations.
- Automated recruitment workflow.
- Interview scheduling.
- Placement statistics and insights.

---

## 👨‍💻 Development Status

CampusHire is under active development.

The platform is being developed with a focus on usability, secure access control, maintainable architecture, and real-world placement workflows.

---

## 📄 License

This project is currently developed as an independent software project.

A formal open-source license can be added in a future release.
