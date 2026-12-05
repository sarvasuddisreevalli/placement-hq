insert into public.achievements (slug, name, description, icon) values
  ('first-step', 'First Step', 'Complete your first topic.', 'footprints'),
  ('consistent-learner', 'Consistent Learner', 'Maintain a 7-day learning streak.', 'flame'),
  ('dsa-warrior', 'DSA Warrior', 'Complete the DSA & Competitive Programming track.', 'swords'),
  ('full-stack-developer', 'Full Stack Developer', 'Complete the Full Stack Development track.', 'layers'),
  ('ai-explorer', 'AI Explorer', 'Complete the AI & Machine Learning track.', 'brain'),
  ('cloud-beginner', 'Cloud Beginner', 'Complete the DevOps & Cloud track.', 'cloud'),
  ('phase-champion', 'Phase Champion', 'Complete an entire phase.', 'trophy'),
  ('placement-ready', 'Placement Ready', 'Complete the Placement Preparation track.', 'briefcase')
on conflict (slug) do update
set name = excluded.name,
    description = excluded.description,
    icon = excluded.icon;
