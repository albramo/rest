# MySQL Setup

1. Create database

```sql
CREATE DATABASE IF NOT EXISTS resdb CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

2. Table (will be created automatically on server start)

```sql
USE resdb;
CREATE TABLE IF NOT EXISTS menu_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  image VARCHAR(512) DEFAULT '/placeholder.svg',
  category VARCHAR(128) DEFAULT 'General',
  isVegetarian TINYINT(1) DEFAULT 0,
  isSpicy TINYINT(1) DEFAULT 0,
  rating DECIMAL(3,1) DEFAULT 4.8,
  prepTime VARCHAR(64) DEFAULT '15-20 min',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

3. Env variables (create `server/.env`)

```
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=resdb
```

4. Run API

```
npm run api
```


