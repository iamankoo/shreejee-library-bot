#!/bin/bash

# ==========================================
# ShreeJee Library CRM - Automated Backup
# ==========================================

# Variables
DATE=$(date +"%Y%m%d_%H%M%S")
BACKUP_DIR="$(pwd)/backups"
UPLOADS_DIR="$(pwd)/uploads"
SESSIONS_DIR="$(pwd)/sessions"
MONGO_URI=${MONGODB_URI:-"mongodb://127.0.0.1:27017/shreejee-library"}

# Retention variables
MONGO_RETENTION=7
UPLOADS_RETENTION=14
SESSIONS_RETENTION=7

echo "🚀 Starting Automated Backup at $DATE..."

# Ensure Backup Directories Exist
mkdir -p "$BACKUP_DIR/mongodb"
mkdir -p "$BACKUP_DIR/uploads"
mkdir -p "$BACKUP_DIR/sessions"

# 1. MongoDB Backup
echo "💾 Backing up MongoDB..."
mongodump --uri="$MONGO_URI" --archive="$BACKUP_DIR/mongodb/mongo_$DATE.gz" --gzip
echo "✅ MongoDB backup created."

# 2. Uploads Archive
echo "📂 Archiving Uploads directory..."
tar -czf "$BACKUP_DIR/uploads/uploads_$DATE.tar.gz" -C "$UPLOADS_DIR" .
echo "✅ Uploads archive created."

# 3. Sessions Archive
echo "📱 Archiving WhatsApp Sessions..."
tar -czf "$BACKUP_DIR/sessions/sessions_$DATE.tar.gz" -C "$SESSIONS_DIR" .
echo "✅ Sessions archive created."

# ==========================================
# Rotation (Cleanup older archives)
# ==========================================
echo "🧹 Cleaning up older backups..."

# Clean MongoDB backups older than 7 days
find "$BACKUP_DIR/mongodb" -type f -name "mongo_*.gz" -mtime +$MONGO_RETENTION -exec rm {} \;

# Clean Uploads older than 14 days
find "$BACKUP_DIR/uploads" -type f -name "uploads_*.tar.gz" -mtime +$UPLOADS_RETENTION -exec rm {} \;

# Clean Sessions older than 7 days
find "$BACKUP_DIR/sessions" -type f -name "sessions_*.tar.gz" -mtime +$SESSIONS_RETENTION -exec rm {} \;

echo "✅ Cleanup complete."
echo "🎉 Backup process finished successfully."
