# Friendify

A full-stack web application that connects music lovers and enables collaborative playlist creation with friends.

## Table of Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Installation](#installation)
- [Running the Application](#running-the-application)
- [Deployment](#deployment)
- [Contributing](#contributing)

## Features

- User authentication and login
- Music discovery and exploration
- Create and manage personal playlists
- Collaborate with friends on shared playlists
- Real-time chat functionality
- Friend management system
- Spotify integration for music playback

## Screenshots

### Home Page
![Home Page Screenshot](./screenshots/home.png)
*Main landing page displaying featured content and quick access to features*

### Login Page
![Login Page Screenshot](./screenshots/login.png)
*User authentication interface*

### Listen Page
![Listen Page Screenshot](./screenshots/listen.png)
*Music player and playback controls*

## Project Structure

```
Friendify/
├── backend/
│   ├── app.py              # Flask application entry point
│   ├── requirements.txt    # Python dependencies
│   ├── Dockerfile          # Backend container configuration
│   └── rds_schema.sql      # Database schema
├── frontend/
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── pages/          # Page components
│   │   ├── App.jsx         # Main App component
│   │   └── main.jsx        # Entry point
│   ├── package.json        # Node.js dependencies
│   ├── vite.config.js      # Vite configuration
│   ├── Dockerfile          # Frontend container configuration
│   └── index.html          # HTML template
├── docker-compose.yml      # Multi-container setup
└── deploy-*.sh             # Deployment scripts
```

## Getting Started

### Prerequisites

- Node.js 16+ and npm
- Python 3.8+
- Docker and Docker Compose (optional, for containerized setup)
- Spotify Developer Account (for music integration)

## Installation

### Backend Setup

```bash
cd backend
pip install -r requirements.txt
```

### Frontend Setup

```bash
cd frontend
npm install
```

## Running the Application

### Development Mode

**Backend:**
```bash
cd backend
python app.py
```

**Frontend:**
```bash
cd frontend
npm run dev
```

The frontend will typically run on `http://localhost:5173` and the backend on `http://localhost:5000`.

### Docker Compose

To run both services using Docker Compose:

```bash
docker-compose up
```

## Deployment

### AWS Deployment

For detailed AWS deployment instructions, see [AWS_DEPLOYMENT.md](./AWS_DEPLOYMENT.md).

The project includes deployment scripts for:
- ECR (Elastic Container Registry): `deploy-ecr.sh`
- App Runner: `deploy-apprunner.sh`

### Running Deployment Scripts

```bash
# Deploy to ECR
./deploy-ecr.sh

# Deploy to App Runner
./deploy-apprunner.sh
```

## Contributing

Contributions are welcome! Please follow these guidelines:

1. Create a feature branch (`git checkout -b feature/amazing-feature`)
2. Commit your changes (`git commit -m 'Add amazing feature'`)
3. Push to the branch (`git push origin feature/amazing-feature`)
4. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support, please open an issue in the repository or contact the maintainers.
