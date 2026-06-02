ALTER TABLE products
ADD COLUMN IF NOT EXISTS inventory_quantity INT NOT NULL DEFAULT 0;

UPDATE products p
LEFT JOIN inventory i ON i.product_id = p.id
SET p.inventory_quantity = COALESCE(i.quantity, p.inventory_quantity, 0);
