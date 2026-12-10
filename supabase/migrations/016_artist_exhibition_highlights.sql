-- Seed Exhibition Highlights for Artist page (two editable slots; matches artist-data defaults)

INSERT INTO content_blocks (key, title, content, page_id) VALUES
  (
    'artist_exhibitions_section_title',
    'Exhibitions Section Title',
    'Exhibition Highlights',
    'artist'
  ),
  (
    'artist_exhibition_1_year',
    'Exhibition 1 — Year',
    '2024',
    'artist'
  ),
  (
    'artist_exhibition_1_title',
    'Exhibition 1 — Title',
    'Contemporary Expressions',
    'artist'
  ),
  (
    'artist_exhibition_1_venue',
    'Exhibition 1 — Venue',
    'Modern Art Gallery, New York',
    'artist'
  ),
  (
    'artist_exhibition_1_description',
    'Exhibition 1 — Description',
    'Solo exhibition featuring the latest series exploring animal migration patterns and their connection to human movement and displacement.',
    'artist'
  ),
  (
    'artist_exhibition_2_year',
    'Exhibition 2 — Year',
    '2023',
    'artist'
  ),
  (
    'artist_exhibition_2_title',
    'Exhibition 2 — Title',
    'Ancient Echoes',
    'artist'
  ),
  (
    'artist_exhibition_2_venue',
    'Exhibition 2 — Venue',
    'International Art Fair, London',
    'artist'
  ),
  (
    'artist_exhibition_2_description',
    'Exhibition 2 — Description',
    'Featured artist presentation highlighting the influence of ancient petroglyphs on contemporary artistic practice.',
    'artist'
  )
ON CONFLICT (key) DO NOTHING;
