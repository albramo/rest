# Email Setup Instructions

## Setting up Gmail for Newsletter Emails

To enable the newsletter functionality, you need to configure Gmail SMTP:

### 1. Enable 2-Factor Authentication
- Go to your Google Account settings
- Enable 2-Factor Authentication

### 2. Generate App Password
- Go to Google Account > Security > 2-Step Verification
- Click on "App passwords"
- Generate a new app password for "Mail"
- Copy the generated password

### 3. Update Environment Variables
Create or update `server/.env` file:

```env
# Database Configuration
DB_HOST=127.0.0.1
DB_USER=root
DB_PASSWORD=
DB_NAME=resdb
DB_PORT=3306

# Email Configuration (Gmail)
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password-here

# Server Configuration
PORT=3001
```

### 4. Install Dependencies
```bash
npm install nodemailer
```

### 5. Test the Setup
- Start the server
- Try subscribing to the newsletter from the footer
- Add a new menu item from admin panel
- Check if emails are sent successfully

## Features

- **Newsletter Subscription**: Users can subscribe via footer form
- **Automatic Notifications**: Subscribers receive emails when new dishes are added
- **Email Templates**: Beautiful HTML email templates for new dish announcements
- **Unsubscribe Support**: Users can unsubscribe via API endpoint

## API Endpoints

- `POST /api/newsletter/subscribe` - Subscribe to newsletter
- `POST /api/newsletter/unsubscribe` - Unsubscribe from newsletter

## Database Tables

- `newsletter_subscribers` - Stores subscriber emails and status
