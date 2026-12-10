-- Hierarchical categories: sub-collections under Paintings, Prints, Textiles (e.g. animal-migrations).
-- Slug is unique per parent; top-level slugs remain globally unique among roots.

ALTER TABLE categories ADD COLUMN IF NOT EXISTS parent_id UUID REFERENCES categories(id) ON DELETE SET NULL;

ALTER TABLE categories DROP CONSTRAINT IF EXISTS categories_slug_key;

CREATE UNIQUE INDEX IF NOT EXISTS categories_slug_root_unique
  ON categories (slug)
  WHERE parent_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS categories_slug_per_parent_unique
  ON categories (parent_id, slug)
  WHERE parent_id IS NOT NULL;

COMMENT ON COLUMN categories.parent_id IS 'Parent category for sub-collections (e.g. Abstracts under Paintings). NULL = top-level artwork area.';

-- Paintings sub-collections
INSERT INTO categories (slug, name, parent_id)
SELECT v.slug, v.name, p.id
FROM (VALUES
  ('animal-migrations', 'Animal Migrations'),
  ('portraits', 'People'),
  ('landscapes', 'People & Animals'),
  ('abstracts', 'Abstracts')
) AS v(slug, name)
JOIN categories p ON p.slug = 'paintings' AND p.parent_id IS NULL
WHERE NOT EXISTS (
  SELECT 1 FROM categories c WHERE c.parent_id = p.id AND c.slug = v.slug
);

-- Prints sub-collections (same slugs as paintings, different parent)
INSERT INTO categories (slug, name, parent_id)
SELECT v.slug, v.name, p.id
FROM (VALUES
  ('animal-migrations', 'Migrations (Red Rock)'),
  ('portraits', 'People')
) AS v(slug, name)
JOIN categories p ON p.slug = 'prints' AND p.parent_id IS NULL
WHERE NOT EXISTS (
  SELECT 1 FROM categories c WHERE c.parent_id = p.id AND c.slug = v.slug
);

-- Textiles sub-collections
INSERT INTO categories (slug, name, parent_id)
SELECT v.slug, v.name, p.id
FROM (VALUES
  ('framed-textiles', 'Framed Textiles'),
  ('unframed-textiles', 'Unframed Textiles')
) AS v(slug, name)
JOIN categories p ON p.slug = 'textiles' AND p.parent_id IS NULL
WHERE NOT EXISTS (
  SELECT 1 FROM categories c WHERE c.parent_id = p.id AND c.slug = v.slug
);
