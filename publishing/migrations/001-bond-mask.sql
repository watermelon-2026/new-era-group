ALTER TABLE posts ADD COLUMN bond_mask INTEGER CHECK (bond_mask IS NULL OR (section='bonds' AND bond_mask IN (3,5,9,6,10,12,7,11,13,14,15)));
