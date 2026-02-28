# DizMeets - Setup Guide

A Granola-style meeting recording and transcription app with AI-powered summaries.

## Features

- 🎙️ **Browser-based Recording** - Record meetings directly in your browser
- 📝 **AI Transcription** - Powered by LemonFox AI for accurate transcription
- ✨ **Smart Summaries** - AI-generated summaries with key points
- 🔒 **Secure & Private** - Self-hosted solution with local database and file storage
- 💼 **User Authentication** - Secure login and session management

## Tech Stack

- **Frontend & Backend**: Next.js 14 with App Router
- **Database**: PostgreSQL with Prisma ORM
- **UI**: Tailwind CSS + shadcn/ui components
- **Authentication**: NextAuth.js v5
- **Transcription**: LemonFox AI
- **Summarization**: OpenAI GPT-4

## Prerequisites

Before you begin, make sure you have:

- Node.js 18+ installed
- PostgreSQL installed and running
- LemonFox AI API key (for transcription)
- OpenAI API key (for summarization)

## Installation Steps

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up PostgreSQL Database

Create a new PostgreSQL database:

```bash
# Login to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE dizmeets;

# Exit psql
\q
```

### 3. Configure Environment Variables

The `.env` file has been created for you. Update the following values:

```env
# Update this with your actual PostgreSQL credentials
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/dizmeets?schema=public"

# Generate a secure secret for NextAuth (use: openssl rand -base64 32)
NEXTAUTH_SECRET="your-secret-key-change-this-in-production"
NEXTAUTH_URL="http://localhost:3000"

# Add your API keys here
LEMONFOX_API_KEY="your-lemonfox-api-key"
OPENAI_API_KEY="your-openai-api-key"
```

### 4. Run Database Migrations

```bash
# Generate Prisma client
npx prisma generate

# Run migrations to create database tables
npx prisma migrate dev --name init
```

### 5. Start the Development Server

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) to see your app!

## API Keys Setup

### LemonFox AI API Key

1. Sign up at [LemonFox AI](https://www.lemonfox.ai)
2. Navigate to API Keys section at `/apis/keys`
3. Generate a new API key
4. Add it to your `.env` file as `LEMONFOX_API_KEY`

**Note**: The transcription API endpoint uses:
```
https://api.lemonfox.ai/v1/audio/transcriptions
```
LemonFox AI is OpenAI-compatible and uses Whisper large-v3 model with support for 100+ languages.

### OpenAI API Key

1. Sign up at [OpenAI Platform](https://platform.openai.com)
2. Go to API Keys section
3. Create a new API key
4. Add it to your `.env` file as `OPENAI_API_KEY`

## Deployment to Your VPS

### 1. Prepare Your VPS

Install required software on your VPS:

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 18+
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install PostgreSQL
sudo apt install -y postgresql postgresql-contrib

# Install Nginx
sudo apt install -y nginx

# Install PM2 for process management
sudo npm install -g pm2
```

### 2. Set Up PostgreSQL on VPS

```bash
# Switch to postgres user
sudo -u postgres psql

# Create database and user
CREATE DATABASE dizmeets;
CREATE USER dizmeets_user WITH ENCRYPTED PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE dizmeets TO dizmeets_user;
\q
```

### 3. Clone and Build Your App

```bash
# Clone your repository (or upload your files)
git clone <your-repo-url>
cd DizMeets

# Install dependencies
npm install

# Update .env with production values
nano .env

# Build the application
npm run build

# Run migrations
npx prisma migrate deploy
```

### 4. Start with PM2

```bash
# Start the app with PM2
pm2 start npm --name "dizmeets" -- start

# Save PM2 configuration
pm2 save

# Set PM2 to start on boot
pm2 startup
```

### 5. Configure Nginx

Create Nginx configuration:

```bash
sudo nano /etc/nginx/sites-available/dizmeets
```

Add this configuration:

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    # Increase max upload size for audio files
    client_max_body_size 100M;
}
```

Enable the site:

```bash
sudo ln -s /etc/nginx/sites-available/dizmeets /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### 6. Set Up SSL (Optional but Recommended)

```bash
# Install Certbot
sudo apt install -y certbot python3-certbot-nginx

# Get SSL certificate
sudo certbot --nginx -d your-domain.com
```

## Usage

1. **Sign Up**: Create a new account at `/signup`
2. **Create Meeting**: Click "New Meeting" on the dashboard
3. **Record**: Click the microphone button to start recording
4. **Stop & Process**: Stop the recording - it will automatically transcribe and summarize
5. **View Results**: Check the Summary and Transcription tabs

## File Storage

Audio files are stored locally in the `uploads/recordings/` directory. Make sure this directory has proper permissions:

```bash
chmod 755 uploads/recordings
```

## Database Management

View your database with Prisma Studio:

```bash
npx prisma studio
```

This will open a GUI at [http://localhost:5555](http://localhost:5555)

## Troubleshooting

### Recording doesn't start
- Check browser permissions for microphone access
- Ensure you're using HTTPS in production (required for MediaRecorder API)

### Transcription fails
- Verify your `LEMONFOX_API_KEY` is correct
- Ensure your audio file is under 100MB (LemonFox AI limit)
- Check server logs for API errors

### Summary fails
- Verify your `OPENAI_API_KEY` is correct
- Ensure you have credits in your OpenAI account
- Check server logs for API errors

### Database connection errors
- Verify PostgreSQL is running: `sudo systemctl status postgresql`
- Check `DATABASE_URL` in `.env` file
- Ensure database exists and user has proper permissions

## Development Commands

```bash
# Start development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Run database migrations
npx prisma migrate dev

# Reset database (WARNING: deletes all data)
npx prisma migrate reset

# View database
npx prisma studio

# Generate Prisma client
npx prisma generate
```

## License

MIT

## Support

For issues and questions, please check the application logs:

```bash
# If using PM2
pm2 logs dizmeets

# Or check console output in development
```
