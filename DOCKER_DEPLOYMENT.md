# Docker Deployment Guide for Scaffold

## Prerequisites
- Install Docker and Docker Compose on your server or local machine.
- Ensure your local database file (if needed) is ready for production use.

## Build and Run Containers
1. Open a terminal in your project root (`D:/Projects/Scaffold`).
2. Build and start all services:
   ```powershell
   docker-compose up --build -d
   ```
   This will build images for backend and frontend, start containers, and create a persistent volume for the database.

## Database Persistence
- The SQLite database is stored in the Docker volume `scaffold-db` and mounted at `/data/scaffold.db` in the backend container.
- To seed or restore your database, copy your local `scaffold.db` into the volume:
   ```powershell
   docker cp path/to/local/scaffold.db scaffold-backend:/data/scaffold.db
   ```
   Then restart the backend container:
   ```powershell
   docker-compose restart backend
   ```

## Environment Variables
- Edit `docker-compose.yml` to set production secrets and URLs as needed.
- You can override variables in the compose file or use `.env` files.

## Accessing the App
- Frontend: http://localhost (port 80)
- Backend API: http://localhost:3001

## Stopping and Removing Containers
- To stop all services:
   ```powershell
   docker-compose down
   ```
- To remove volumes (including the database):
   ```powershell
   docker-compose down -v
   ```

## Production Tips
- Use secure admin keys and secrets.
- Set up proper backups for your database volume.
- Use a reverse proxy and SSL for public deployments.

---
For further customization, edit the Dockerfiles and `docker-compose.yml` as needed.
