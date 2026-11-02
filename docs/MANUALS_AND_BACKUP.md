# Administrator, User Manuals & Backup Procedures
## Wolkite MESOB One-Stop Service Center

---

## Part 1: User & Officer Manual

### 1. Citizen Portal Guide
1. **Accessing the Portal:** Visit `http://localhost:3000` (or `https://wolkite.mesob.et`). Select your preferred language (Amharic or English) in the top bar.
2. **Citizen Registration:** Navigate to `/citizen/register`. Enter your full name, mobile phone number, gender, and password.
3. **Applying for Services:**
   - Browse `/services` and click on an available online service.
   - Click **Apply Online** to launch the dynamic application wizard.
   - Enter your application justification and attach the required supporting documents.
   - Click **Submit Application** to receive an official application tracking reference (`APP-YYYYMMDD-XXXX`).
4. **Tracking Applications:** View your timeline progress anytime under `/citizen/applications`.

---

### 2. Reception & Walk-In Officer Manual
1. **Walk-In Registration:**
   - Open `/reception`.
   - Enter the visitor's name and mobile phone number (optional).
   - Select the requested service from the dropdown menu.
   - Select priority tier (*Priority* for elderly, pregnant women, or persons with disabilities).
   - Click **Generate Ticket**.
2. **Printing Tickets:** Click **Print Ticket** to issue a paper receipt with the queue number and assigned office.

---

### 3. Counter Officer Manual
1. Open `/reception/counter`. Select your assigned desk (e.g. *Counter 02*).
2. Click **Call Next Ticket** when ready to receive a citizen.
3. When the citizen approaches your counter, click **Start Serving**.
4. Once documents are verified and service is delivered, click **Complete Service**.
5. If the visitor fails to appear after 3 calls, click **Mark No-Show**.

---

## Part 2: Backup & Disaster Recovery Procedures

### 1. Automated PostgreSQL Daily Backup Script
Add a cron job on the production Linux server (e.g., daily at 02:00 AM):

```bash
#!/bin/bash
BACKUP_DIR="/var/backups/mesob"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
DATABASE="mesob_db"
USER="mesob"

mkdir -p $BACKUP_DIR

# Dump database with gzip compression
docker exec mesob_postgres pg_dump -U $USER $DATABASE | gzip > $BACKUP_DIR/mesob_backup_$TIMESTAMP.sql.gz

# Delete backups older than 30 days
find $BACKUP_DIR -type f -name "mesob_backup_*.sql.gz" -mtime +30 -exec rm {} \;

echo "Backup completed: $BACKUP_DIR/mesob_backup_$TIMESTAMP.sql.gz"
```

### 2. Database Restoration Procedure
In the event of hardware failure or disaster recovery:

```bash
# 1. Ensure Postgres container is running
docker compose up -d postgres

# 2. Decompress and restore database
gunzip < /var/backups/mesob/mesob_backup_YYYYMMDD_HHMMSS.sql.gz | docker exec -i mesob_postgres psql -U mesob -d mesob_db

# 3. Verify database tables
docker exec -it mesob_postgres psql -U mesob -d mesob_db -c "\dt"
```
