# Render Deployment Configuration

## Backend Service (Web Service)

### Service Settings:
- **Name**: scaffold-api (or your preferred name)
- **Environment**: Node
- **Region**: Choose your preferred region
- **Branch**: main
- **Root Directory**: backend

### Build Command:
```
npm install
```

### Start Command:
```
node src/server.js
```

### Environment Variables:
```
NODE_ENV=production
PORT=10000
JWT_SECRET=your-super-secret-jwt-key-here-make-it-long-and-random
DATABASE_URL=./data/scaffold.db
```

**Important Notes for Backend:**
- Render will automatically set PORT to 10000, but you can override if needed
- Generate a strong JWT_SECRET (recommended: 64+ character random string)
- The SQLite database will be stored in the service's file system
- Data will persist during the service lifetime but may be lost on deploys

---

## Frontend Service (Static Site)

### Service Settings:
- **Name**: scaffold-frontend (or your preferred name)
- **Environment**: Static Site
- **Region**: Choose your preferred region
- **Branch**: main
- **Root Directory**: Frontend

### Build Command:
```
npm install && npm run build
```

### Publish Directory:
```
dist
```

### Environment Variables:
```
NODE_ENV=production
VITE_API_URL=https://scaffold-api.onrender.com
```

**Important Notes for Frontend:**
- Replace `scaffold-api` in VITE_API_URL with your actual backend service name
- The build process will create optimized static files in the `dist` directory
- Environment variables must be prefixed with `VITE_` to be accessible in the frontend

---

## Deployment Steps:

### 1. Deploy Backend First:
1. Go to Render Dashboard → New → Web Service
2. Connect your GitHub repository
3. Set Root Directory to `backend`
4. Configure build/start commands and environment variables
5. Deploy and note the service URL

### 2. Deploy Frontend Second:
1. Go to Render Dashboard → New → Static Site
2. Connect the same GitHub repository
3. Set Root Directory to `Frontend`
4. Configure build command and publish directory
5. Set VITE_API_URL to your backend service URL
6. Deploy

### 3. Test the Deployment:
1. Visit your frontend URL
2. Test user registration/login
3. Test board joining functionality
4. Verify member count updates

---

## Optional: Single Blueprint Deployment

You can also deploy both services at once using a render.yaml file (already created in your project root):

```yaml
services:
  - type: web
    name: scaffold-api
    env: node
    plan: free
    buildCommand: cd backend && npm install
    startCommand: cd backend && node src/server.js
    envVars:
      - key: NODE_ENV
        value: production
      - key: JWT_SECRET
        generateValue: true
      - key: DATABASE_URL
        value: ./data/scaffold.db

  - type: web
    name: scaffold-frontend
    env: static
    plan: free
    buildCommand: cd Frontend && npm install && npm run build
    staticPublishPath: ./Frontend/dist
    envVars:
      - key: NODE_ENV
        value: production
      - key: VITE_API_URL
        value: https://scaffold-api.onrender.com
```

To use this, just connect your repo and Render will deploy both services automatically.
