CREATE TABLE IF NOT EXISTS reward_points (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT UNIQUE,
  points INT DEFAULT 0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_reward_points_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS reward_transactions (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT,
  type ENUM('earn', 'redeem'),
  points INT,
  remaining_points INT DEFAULT 0,
  order_id INT NULL,
  expiry_date DATE NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_reward_transactions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_reward_transactions_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS reward_settings (
  id INT PRIMARY KEY AUTO_INCREMENT,
  points_per_amount INT DEFAULT 1,
  amount_per_points DECIMAL(10,2) DEFAULT 10,
  redeem_points INT DEFAULT 100,
  redeem_value DECIMAL(10,2) DEFAULT 50,
  expiry_days INT DEFAULT 30,
  is_enabled BOOLEAN DEFAULT TRUE,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT INTO reward_settings (
  points_per_amount,
  amount_per_points,
  redeem_points,
  redeem_value,
  expiry_days,
  is_enabled
)
SELECT 1, 10, 100, 50, 30, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM reward_settings
);

SET @add_reward_points_used_column = (
  SELECT IF(
    EXISTS (
      SELECT 1
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'orders'
        AND COLUMN_NAME = 'reward_points_used'
    ),
    'SELECT 1',
    'ALTER TABLE orders ADD COLUMN reward_points_used INT DEFAULT 0'
  )
);
PREPARE stmt FROM @add_reward_points_used_column;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @add_reward_discount_amount_column = (
  SELECT IF(
    EXISTS (
      SELECT 1
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'orders'
        AND COLUMN_NAME = 'reward_discount_amount'
    ),
    'SELECT 1',
    'ALTER TABLE orders ADD COLUMN reward_discount_amount DECIMAL(10,2) DEFAULT 0'
  )
);
PREPARE stmt FROM @add_reward_discount_amount_column;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
