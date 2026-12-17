-- ============================================================================
-- Datos de ejemplo iniciales (OPCIONAL)
-- Ejecutar en el SQL Editor de Supabase luego de schema.sql si querés iniciar
-- con 14 jugadores, 3 canchas y 10 partidos de muestra.
-- ============================================================================

insert into public.venues (id, name, address, notes) values
  ('v1', 'El Predio Fútbol', 'Av. del Libertador 4820', 'Sintético caucho · Techada · Vestuario y parrilla'),
  ('v2', 'La Catedral Indoor', 'Honduras 5410, Palermo', 'F5 / F7 · Césped FIFA Quality · Estacionamiento'),
  ('v3', 'Parque Norte Sintético', 'Av. Cantilo s/n, Cancha 4', 'Aire libre · Iluminación LED · Bar post-partido')
on conflict (id) do nothing;

insert into public.players (id, name, nickname, positions, base_rating, active) values
  ('p1', 'Tomás Echeverría', 'Tomi', array['DEL','MED'], 7.5, true),
  ('p2', 'Lucas Fernández', 'Lucho', array['MED'], 8.5, true),
  ('p3', 'Mateo Quiroga', 'Mati', array['DEF','MED'], 8.5, true),
  ('p4', 'Santiago Morales', 'Santi', array['ARQ'], 7.5, true),
  ('p5', 'Nicolás Roldán', 'Nico', array['DEF'], 7.0, true),
  ('p6', 'Federico Gómez', 'Fede', array['DEL'], 8.0, true),
  ('p7', 'Joaquín Pereyra', 'Joaco', array['ARQ','DEF'], 7.0, true),
  ('p8', 'Agustín Cabrera', 'Agus', array['MED','DEL'], 7.5, true),
  ('p9', 'Ignacio Méndez', 'Nacho', array['DEF'], 6.5, true),
  ('p10', 'Bruno Acosta', 'Bruni', array['MED'], 7.0, true),
  ('p11', 'Valentín Sosa', 'Valen', array['DEL','MED'], 6.5, true),
  ('p12', 'Emiliano Duarte', 'Emi', array['DEF','DEL'], 7.5, true),
  ('p13', 'Franco Herrera', 'Fran', array['MED','DEF'], 6.0, true),
  ('p14', 'Martín Silva', 'Tincho', array['ARQ','MED'], 8.0, true)
on conflict (id) do nothing;

insert into public.matches (id, date, venue_id, format, status, result, notes) values
  ('m10', '2026-12-10', 'v1', 7, 'finished', 'A', 'Partidazo bajo lluvia, 6-5 en el último minuto'),
  ('m9', '2026-12-03', 'v2', 5, 'finished', 'DRAW', 'Empate 4-4 muy trabado en el medio'),
  ('m8', '2026-11-26', 'v3', 7, 'finished', 'B', 'Equipo B dominó de contraataque'),
  ('m7', '2026-11-19', 'v1', 5, 'finished', 'A', null),
  ('m6', '2026-11-12', 'v2', 5, 'finished', 'B', null),
  ('m5', '2026-11-05', 'v1', 5, 'finished', 'A', null),
  ('m4', '2026-10-29', 'v3', 5, 'finished', 'B', null),
  ('m3', '2026-10-22', 'v2', 5, 'finished', 'A', null),
  ('m2', '2026-10-15', 'v1', 5, 'finished', 'DRAW', null),
  ('m1', '2026-10-08', 'v3', 5, 'finished', 'A', null)
on conflict (id) do nothing;

insert into public.match_entries (match_id, player_id, team, score, goals, assists, is_mvp) values
  -- m10
  ('m10', 'p1', 'A', 9.0, 3, 1, true), ('m10', 'p4', 'A', 8.5, null, null, false), ('m10', 'p5', 'A', 7.5, null, null, false),
  ('m10', 'p8', 'A', 8.0, 2, null, false), ('m10', 'p9', 'A', 7.0, null, null, false), ('m10', 'p10', 'A', 7.5, null, 2, false),
  ('m10', 'p12', 'A', 7.5, 1, null, false), ('m10', 'p2', 'B', 8.5, 2, 1, false), ('m10', 'p3', 'B', 7.0, null, null, false),
  ('m10', 'p6', 'B', 8.0, 2, null, false), ('m10', 'p7', 'B', 7.0, null, null, false), ('m10', 'p11', 'B', 6.5, 1, null, false),
  ('m10', 'p13', 'B', 6.5, null, null, false), ('m10', 'p14', 'B', 8.0, null, null, false),
  -- m9
  ('m9', 'p1', 'A', 8.5, 2, null, false), ('m9', 'p3', 'A', 7.5, null, null, false), ('m9', 'p4', 'A', 8.0, null, null, false),
  ('m9', 'p6', 'A', 7.5, 2, null, false), ('m9', 'p13', 'A', 6.5, null, null, false), ('m9', 'p2', 'B', 9.0, 2, 1, true),
  ('m9', 'p5', 'B', 7.5, null, null, false), ('m9', 'p7', 'B', 7.5, null, null, false), ('m9', 'p8', 'B', 8.0, 1, null, false),
  ('m9', 'p11', 'B', 7.0, 1, null, false),
  -- m8
  ('m8', 'p2', 'A', 8.0, 1, null, false), ('m8', 'p3', 'A', 7.0, null, null, false), ('m8', 'p5', 'A', 6.5, null, null, false),
  ('m8', 'p7', 'A', 6.5, null, null, false), ('m8', 'p9', 'A', 6.0, null, null, false), ('m8', 'p11', 'A', 6.5, 1, null, false),
  ('m8', 'p14', 'A', 7.5, null, null, false), ('m8', 'p1', 'B', 9.0, 2, 2, true), ('m8', 'p4', 'B', 8.5, null, null, false),
  ('m8', 'p6', 'B', 8.5, 2, null, false), ('m8', 'p8', 'B', 8.0, 1, null, false), ('m8', 'p10', 'B', 7.5, null, null, false),
  ('m8', 'p12', 'B', 7.5, null, null, false), ('m8', 'p13', 'B', 7.0, null, null, false),
  -- m7
  ('m7', 'p1', 'A', 8.5, 3, null, false), ('m7', 'p4', 'A', 8.0, null, null, false), ('m7', 'p5', 'A', 7.5, null, null, false),
  ('m7', 'p10', 'A', 8.0, 1, 2, false), ('m7', 'p12', 'A', 8.0, 1, null, false), ('m7', 'p2', 'B', 8.5, 2, null, false),
  ('m7', 'p3', 'B', 7.0, null, null, false), ('m7', 'p7', 'B', 7.0, null, null, false), ('m7', 'p8', 'B', 7.5, 1, null, false),
  ('m7', 'p9', 'B', 6.5, null, null, false),
  -- m6
  ('m6', 'p3', 'A', 7.5, null, null, false), ('m6', 'p4', 'A', 8.0, null, null, false), ('m6', 'p6', 'A', 7.5, 2, null, false),
  ('m6', 'p9', 'A', 6.0, null, null, false), ('m6', 'p13', 'A', 6.0, null, null, false), ('m6', 'p1', 'B', 8.5, 2, 1, false),
  ('m6', 'p2', 'B', 9.0, 2, null, true), ('m6', 'p5', 'B', 7.5, null, null, false), ('m6', 'p11', 'B', 7.0, 1, null, false),
  ('m6', 'p14', 'B', 8.0, null, null, false),
  -- m5
  ('m5', 'p1', 'A', 8.5, 2, null, false), ('m5', 'p2', 'A', 8.5, null, 2, false), ('m5', 'p4', 'A', 8.5, null, null, false),
  ('m5', 'p5', 'A', 7.0, null, null, false), ('m5', 'p12', 'A', 7.5, 1, null, false), ('m5', 'p3', 'B', 7.5, null, null, false),
  ('m5', 'p6', 'B', 8.0, 2, null, false), ('m5', 'p7', 'B', 6.5, null, null, false), ('m5', 'p8', 'B', 7.5, null, null, false),
  ('m5', 'p10', 'B', 7.0, null, null, false),
  -- m4
  ('m4', 'p3', 'A', 7.0, null, null, false), ('m4', 'p4', 'A', 8.0, null, null, false), ('m4', 'p8', 'A', 7.5, 1, null, false),
  ('m4', 'p9', 'A', 6.5, null, null, false), ('m4', 'p11', 'A', 6.5, null, null, false), ('m4', 'p1', 'B', 8.5, 3, null, true),
  ('m4', 'p2', 'B', 8.5, 1, 2, false), ('m4', 'p5', 'B', 7.5, null, null, false), ('m4', 'p7', 'B', 7.0, null, null, false),
  ('m4', 'p10', 'B', 7.5, null, null, false),
  -- m3
  ('m3', 'p1', 'A', 8.5, 2, null, false), ('m3', 'p2', 'A', 8.5, 1, null, false), ('m3', 'p4', 'A', 8.5, null, null, false),
  ('m3', 'p6', 'A', 8.0, 2, null, false), ('m3', 'p9', 'A', 7.0, null, null, false), ('m3', 'p3', 'B', 7.5, null, null, false),
  ('m3', 'p5', 'B', 7.0, null, null, false), ('m3', 'p8', 'B', 7.5, 1, null, false), ('m3', 'p12', 'B', 7.5, 1, null, false),
  ('m3', 'p14', 'B', 8.0, null, null, false),
  -- m2
  ('m2', 'p1', 'A', 8.5, 2, null, false), ('m2', 'p3', 'A', 8.0, null, null, false), ('m2', 'p4', 'A', 8.0, null, null, false),
  ('m2', 'p7', 'A', 7.0, null, null, false), ('m2', 'p10', 'A', 7.5, 1, null, false), ('m2', 'p2', 'B', 8.5, 2, null, false),
  ('m2', 'p5', 'B', 7.5, null, null, false), ('m2', 'p6', 'B', 8.0, 1, null, false), ('m2', 'p8', 'B', 7.5, null, null, false),
  ('m2', 'p11', 'B', 7.0, null, null, false),
  -- m1
  ('m1', 'p1', 'A', 9.0, 3, null, true), ('m1', 'p2', 'A', 8.5, null, 2, false), ('m1', 'p4', 'A', 8.0, null, null, false),
  ('m1', 'p5', 'A', 7.0, null, null, false), ('m1', 'p8', 'A', 7.5, 1, null, false), ('m1', 'p3', 'B', 7.5, null, null, false),
  ('m1', 'p6', 'B', 7.5, 1, null, false), ('m1', 'p7', 'B', 7.0, null, null, false), ('m1', 'p10', 'B', 7.0, null, null, false),
  ('m1', 'p12', 'B', 7.5, 1, null, false)
on conflict (match_id, player_id) do nothing;
