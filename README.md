# Himachal Escapes

A full-stack travel and accommodation platform for exploring Himachal Pradesh. Built with React, FastAPI and PostgreSQL, the project brings together stay discovery, customer authentication, property owner onboarding and admin management.

## Features

- **Explore stays:** Browse accommodation options across Himachal Pradesh.
- **Customer accounts:** Register and log in to the platform.
- **Property owner portal:** Apply to list properties and access an owner dashboard after approval.
- **Admin dashboard:** Manage customers, property owners and owner applications.
- **Multilingual interface:** Switch languages while exploring the website.
- **Responsive design:** Use the platform on desktop and mobile devices.

## Tech stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript, CSS |
| Backend | Python, FastAPI |
| Database | PostgreSQL, SQLAlchemy |
| Database migrations | Alembic |
| OTP and caching | Redis |
| Email | SMTP |

## Project structure

```text
Himachal pradesh/
├── frontend/
│   ├── public/
│   │   └── videos/
│   └── src/
│       ├── components/
│       └── pages/
│           ├── Owner/
│           ├── Stays/
│           ├── admin/
│           └── homepage/
├── backend/
│   ├── api/
│   ├── core/
│   ├── migrations/
│   ├── schemas/
│   ├── services/
│   ├── main.py
│   └── requirements.txt
└── README.md
```

## Getting started

### Prerequisites

- Node.js and npm
- Python 3
- PostgreSQL
- Redis

### 1. Clone the repository

```bash
git clone  https://github.com/Sakshi77486/himachal-escapes.git 
cd "Himachal pradesh"
```

### 2. Set up the backend

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment on Windows using Git Bash:

```bash
source .venv/Scripts/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create a local `.env` file using the configuration required by `core/config.py`. Set up your PostgreSQL database, Redis connection and email credentials.

Run the database migrations:

```bash
alembic upgrade head
```

Start the backend:

```bash
uvicorn main:app --reload
```

### 3. Set up the frontend

Open a second terminal from the project root:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL displayed in the terminal.

## Environment variables

Keep your `.env` file local. Never commit database passwords, SMTP credentials, API keys or authentication secrets to GitHub.

## Project status

In development. The current focus is property discovery, owner onboarding and admin workflows.

## License

No license has been specified yet.
