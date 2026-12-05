import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const hardHints =
  /dynamic programming|graphs|shortest path|tries|advanced problem|segment trees|fenwick|network flow|distributed|kubernetes|transformers|cap theorem|consistent hashing|fine-tuning|spark|kafka|owasp|clean architecture|domain-driven|system design|sharding|microservices|jvm internals|garbage collection|advanced concurrency|multimodal|helm|terraform/i
const normalHints =
  /html$|css$|fundamentals|linux commands|percentages|ratios$|git & github$|self introduction|organize repositories|write readme|html$|css$/i

function difficulty(title, trackName) {
  if (hardHints.test(title) || /system design|advanced dsa|advanced java/i.test(trackName)) {
    if (/low-level design|distributed|segment|fenwick|network flow|cap theorem/i.test(title) || /advanced/i.test(trackName)) {
      return 'hard'
    }
  }
  if (hardHints.test(title)) return 'hard'
  if (normalHints.test(title)) return 'normal'
  return 'medium'
}

const phases = [
  {
    slug: 'phase-1',
    name: 'Phase 1: Core Tracks',
    description: 'Foundations for placement readiness across DSA, languages, full stack, AI, DevOps, core CS, system design, aptitude, and interviews.',
    tracks: [
      {
        slug: 'dsa',
        name: 'DSA & Competitive Programming',
        groups: [
          {
            label: null,
            topics: [
              'Time & Space Complexity',
              'Arrays',
              'Strings',
              'Sorting & Searching',
              'Hashing',
              'Two Pointers',
              'Sliding Window',
              'Binary Search',
              'Recursion',
              'Backtracking',
              'Linked Lists',
              'Stacks',
              'Queues',
              'Trees',
              'Binary Search Trees',
              'Heaps & Priority Queues',
              'Greedy Algorithms',
              'Graphs',
              'BFS & DFS',
              'Shortest Path Algorithms',
              'Dynamic Programming',
              'Tries',
              'Advanced Problem Solving',
              'LeetCode Practice',
              'CodeChef Practice',
              'Codeforces Practice',
              'Weekly Contests',
            ],
          },
        ],
      },
      {
        slug: 'languages',
        name: 'Programming Languages',
        groups: [
          { label: 'C++', topics: ['STL', 'Advanced C++', 'OOP in C++'] },
          {
            label: 'Python',
            topics: [
              'Fundamentals',
              'Functions',
              'OOP',
              'Collections',
              'File Handling',
              'Exception Handling',
              'NumPy',
              'Pandas',
              'Matplotlib',
            ],
          },
          {
            label: 'Java',
            topics: [
              'Fundamentals',
              'OOP',
              'Collections Framework',
              'Exception Handling',
              'Generics',
              'Java 8+ Features',
              'Streams & Lambda',
              'Multithreading',
              'JVM Basics',
            ],
          },
        ],
      },
      {
        slug: 'fullstack',
        name: 'Full Stack Development',
        groups: [
          { label: 'Frontend', topics: ['HTML', 'CSS', 'JavaScript', 'React.js', 'TypeScript'] },
          {
            label: 'Backend',
            topics: [
              'HTTP',
              'REST APIs',
              'Python FastAPI',
              'Authentication',
              'API Integration',
              'Backend Architecture',
            ],
          },
          { label: 'Databases', topics: ['SQL', 'PostgreSQL', 'MongoDB', 'Redis Basics'] },
        ],
      },
      {
        slug: 'ai-ml',
        name: 'AI & Machine Learning',
        groups: [
          { label: 'Mathematics', topics: ['Linear Algebra', 'Probability', 'Statistics', 'Calculus Fundamentals'] },
          { label: 'Data Science', topics: ['NumPy', 'Pandas', 'Matplotlib', 'Seaborn'] },
          {
            label: 'Machine Learning',
            topics: [
              'Supervised Learning',
              'Unsupervised Learning',
              'Regression',
              'Classification',
              'Decision Trees',
              'Random Forest',
              'SVM',
              'KNN',
              'Clustering',
              'Feature Engineering',
              'Model Evaluation',
            ],
          },
          { label: 'Deep Learning', topics: ['Neural Networks', 'CNN', 'RNN', 'Transformers', 'PyTorch'] },
          {
            label: 'Generative AI',
            topics: [
              'LLM Fundamentals',
              'Prompt Engineering',
              'Embeddings',
              'Vector Databases',
              'RAG',
              'Semantic Search',
              'AI Agents',
              'Tool Calling',
              'LangChain',
            ],
          },
          {
            label: 'AI Engineering',
            topics: [
              'Model Deployment',
              'FastAPI Integration',
              'AI Application Development',
              'Model Evaluation',
              'Monitoring',
            ],
          },
        ],
      },
      {
        slug: 'devops-cloud',
        name: 'DevOps & Cloud',
        groups: [
          {
            label: null,
            topics: [
              'Linux',
              'Linux Commands',
              'Git & GitHub',
              'Git Branching & Merging',
              'Docker',
              'Docker Images & Containers',
              'Dockerfile',
              'Docker Compose',
              'CI/CD',
              'GitHub Actions',
              'AWS Fundamentals',
              'EC2',
              'S3',
              'IAM',
              'Cloud Deployment',
              'Kubernetes',
              'Pods',
              'Deployments',
              'Services',
              'Logging & Monitoring',
            ],
          },
        ],
      },
      {
        slug: 'core-cs',
        name: 'Core Computer Science',
        groups: [
          {
            label: 'DBMS',
            topics: [
              'ER Model',
              'Keys & Constraints',
              'Normalization',
              'SQL Joins',
              'Subqueries',
              'Transactions',
              'ACID Properties',
              'Indexing',
              'Query Optimization',
            ],
          },
          {
            label: 'Operating Systems',
            topics: [
              'Processes & Threads',
              'CPU Scheduling',
              'Synchronization',
              'Deadlocks',
              'Memory Management',
              'Virtual Memory',
            ],
          },
          {
            label: 'Computer Networks',
            topics: ['OSI Model', 'TCP/IP', 'HTTP & HTTPS', 'DNS', 'TCP vs UDP', 'IP Addressing', 'Routing'],
          },
          {
            label: 'OOP',
            topics: ['Encapsulation', 'Inheritance', 'Polymorphism', 'Abstraction', 'Interfaces', 'SOLID Principles'],
          },
        ],
      },
      {
        slug: 'system-design',
        name: 'System Design',
        groups: [
          {
            label: null,
            topics: [
              'Client-Server Architecture',
              'Load Balancing',
              'Caching',
              'Database Scaling',
              'Replication',
              'Sharding',
              'Microservices',
              'Message Queues',
              'API Design',
              'Distributed Systems',
              'Low-Level Design',
            ],
          },
        ],
      },
      {
        slug: 'aptitude',
        name: 'Aptitude',
        groups: [
          {
            label: null,
            topics: [
              'Percentages',
              'Profit & Loss',
              'Ratios',
              'Time & Work',
              'Time, Speed & Distance',
              'Probability',
              'Permutations & Combinations',
              'Logical Reasoning',
              'Verbal Ability',
              'Data Interpretation',
            ],
          },
        ],
      },
      {
        slug: 'communication',
        name: 'Communication & Interviews',
        groups: [
          {
            label: null,
            topics: [
              'English Speaking',
              'Self Introduction',
              'Technical Communication',
              'Explain DSA Solutions',
              'Explain Projects',
              'HR Interview Questions',
              'Technical Interview Practice',
              'Mock Interviews',
            ],
          },
        ],
      },
    ],
  },
  {
    slug: 'phase-2',
    name: 'Phase 2: Advanced Skills',
    description: 'Deeper engineering skills across backend, DSA, cloud, AI, security, testing, and architecture.',
    tracks: [
      { slug: 'advanced-java', name: 'Advanced Java', groups: [{ label: null, topics: ['JVM Internals', 'Garbage Collection', 'Advanced Concurrency'] }] },
      { slug: 'backend-engineering', name: 'Backend Engineering', groups: [{ label: null, topics: ['Spring Boot', 'Hibernate', 'Spring Security', 'Microservices'] }] },
      { slug: 'advanced-dsa', name: 'Advanced DSA', groups: [{ label: null, topics: ['Segment Trees', 'Fenwick Trees', 'Advanced Dynamic Programming', 'Network Flow'] }] },
      { slug: 'advanced-system-design', name: 'Advanced System Design', groups: [{ label: null, topics: ['CAP Theorem', 'Consistent Hashing', 'Event-Driven Architecture', 'Distributed Systems'] }] },
      { slug: 'advanced-databases', name: 'Advanced Databases', groups: [{ label: null, topics: ['Query Optimization', 'Partitioning', 'Replication', 'Sharding'] }] },
      { slug: 'advanced-devops', name: 'Advanced DevOps', groups: [{ label: null, topics: ['Terraform', 'Ansible', 'Jenkins', 'Helm'] }] },
      { slug: 'advanced-cloud', name: 'Advanced Cloud Computing', groups: [{ label: null, topics: ['AWS Advanced Services', 'Serverless Computing', 'Cloud Architecture'] }] },
      { slug: 'advanced-ai', name: 'Advanced AI Engineering', groups: [{ label: null, topics: ['LLM Fine-Tuning', 'LLM Evaluation', 'Model Optimization', 'Multimodal AI'] }] },
      { slug: 'mlops', name: 'MLOps', groups: [{ label: null, topics: ['MLflow', 'Model Monitoring', 'Model Deployment', 'Experiment Tracking'] }] },
      { slug: 'data-engineering', name: 'Data Engineering', groups: [{ label: null, topics: ['Apache Kafka', 'Apache Spark', 'ETL Pipelines'] }] },
      { slug: 'security', name: 'Security', groups: [{ label: null, topics: ['OWASP Top 10', 'Application Security', 'Authentication', 'Authorization'] }] },
      { slug: 'software-testing', name: 'Software Testing', groups: [{ label: null, topics: ['JUnit', 'Mockito', 'Pytest', 'Integration Testing'] }] },
      { slug: 'software-architecture', name: 'Software Architecture', groups: [{ label: null, topics: ['Design Patterns', 'Clean Architecture', 'SOLID', 'Domain-Driven Design'] }] },
      { slug: 'advanced-networking', name: 'Advanced Networking', groups: [{ label: null, topics: ['Load Balancers', 'Reverse Proxies', 'CDN', 'API Gateways'] }] },
    ],
  },
  {
    slug: 'phase-3',
    name: 'Phase 3: Specialization',
    description: 'Independent specialization tracks. Choose a primary and secondary path.',
    tracks: [
      { slug: 'sde-backend', name: 'SDE / Backend Engineer', specialization: true, groups: [{ label: null, topics: ['Java', 'Spring Boot', 'Hibernate', 'Spring Security', 'Microservices', 'System Design', 'Distributed Systems'] }] },
      { slug: 'ai-engineer', name: 'AI Engineer', specialization: true, groups: [{ label: null, topics: ['Python', 'PyTorch', 'LLMs', 'Embeddings', 'RAG', 'Vector Databases', 'AI Agents', 'Model Deployment'] }] },
      { slug: 'ml-engineer', name: 'ML Engineer', specialization: true, groups: [{ label: null, topics: ['Python', 'Machine Learning', 'Deep Learning', 'PyTorch', 'Model Optimization', 'MLOps', 'ML Deployment'] }] },
      { slug: 'devops-engineer', name: 'DevOps / Cloud Engineer', specialization: true, groups: [{ label: null, topics: ['Linux', 'AWS', 'Docker', 'Kubernetes', 'Terraform', 'CI/CD', 'Jenkins', 'Monitoring'] }] },
      { slug: 'fullstack-engineer', name: 'Full Stack Engineer', specialization: true, groups: [{ label: null, topics: ['HTML', 'CSS', 'JavaScript', 'React', 'TypeScript', 'Java / Spring Boot', 'PostgreSQL', 'MongoDB', 'REST APIs', 'Docker', 'Cloud Deployment'] }] },
    ],
  },
  {
    slug: 'phase-4',
    name: 'Phase 4: Industry-Level Projects & Placements',
    description: 'Ship projects, polish your portfolio, and execute internship and placement preparation.',
    tracks: [
      {
        slug: 'project-development',
        name: 'Project Development',
        groups: [{
          label: null,
          topics: [
            'Build a Full Stack Project',
            'Build a Machine Learning Project',
            'Build an AI-powered Project',
            'Implement Authentication',
            'Implement Database Integration',
            'Build REST APIs',
            'Add Error Handling',
            'Write Unit Tests',
            'Implement Logging',
          ],
        }],
      },
      {
        slug: 'devops-deployment',
        name: 'DevOps & Deployment',
        groups: [{
          label: null,
          topics: [
            'GitHub Repository Management',
            'Dockerize Projects',
            'Docker Compose',
            'GitHub Actions CI/CD',
            'AWS Deployment',
            'Domain & Hosting',
            'Application Monitoring',
          ],
        }],
      },
      {
        slug: 'github-portfolio',
        name: 'GitHub Portfolio',
        groups: [{
          label: null,
          topics: [
            'Organize Repositories',
            'Write README Files',
            'Add Project Screenshots',
            'Document Technologies',
            'Maintain Contribution Activity',
          ],
        }],
      },
      {
        slug: 'resume-preparation',
        name: 'Resume Preparation',
        groups: [{
          label: null,
          topics: [
            'ATS-Friendly Resume',
            'Technical Skills Section',
            'Project Descriptions',
            'Internship Experience',
            'GitHub Profile',
            'LinkedIn Profile',
          ],
        }],
      },
      {
        slug: 'internship-preparation',
        name: 'Internship Preparation',
        groups: [{
          label: null,
          topics: [
            'Find Internship Opportunities',
            'Prepare Internship Resume',
            'Apply for Internships',
            'Practice Online Assessments',
            'Prepare for Technical Interviews',
          ],
        }],
      },
      {
        slug: 'placement-preparation',
        name: 'Placement Preparation',
        groups: [{
          label: null,
          topics: [
            'Company-Wise Preparation',
            'Coding Assessments',
            'DSA Interview Questions',
            'Core CS Interview Questions',
            'SQL Interview Questions',
            'Java Interview Questions',
            'Project-Based Interviews',
            'System Design Interviews',
            'HR Interviews',
            'Mock Interviews',
            'Apply to Product-Based Companies',
            'Apply to Service-Based Companies',
            'Apply to Startups',
          ],
        }],
      },
    ],
  },
]

function sqlStr(value) {
  if (value == null) return 'NULL'
  return `'${String(value).replaceAll("'", "''")}'`
}

const phaseRows = []
const trackRows = []
const topicRows = []
const specRows = []
let topicCount = 0
const titlesByTrack = new Map()

phases.forEach((phase, pi) => {
  phaseRows.push(`  (${sqlStr(phase.slug)}, ${sqlStr(phase.name)}, ${sqlStr(phase.description)}, ${pi + 1})`)
  phase.tracks.forEach((track, ti) => {
    trackRows.push(
      `  (${sqlStr(phase.slug)}, ${sqlStr(track.slug)}, ${sqlStr(track.name)}, ${ti + 1})`,
    )
    if (track.specialization) {
      specRows.push(`  (${sqlStr(phase.slug)}, ${sqlStr(track.slug)}, ${sqlStr(track.slug)}, ${sqlStr(track.name)})`)
    }
    const seen = new Set()
    let order = 0
    for (const group of track.groups) {
      for (const topic of group.topics) {
        const title = group.label ? `${group.label}: ${topic}` : topic
        if (seen.has(title)) {
          throw new Error(`Duplicate topic in ${track.slug}: ${title}`)
        }
        seen.add(title)
        order += 1
        topicCount += 1
        topicRows.push(
          `  (${sqlStr(phase.slug)}, ${sqlStr(track.slug)}, ${sqlStr(title)}, ${sqlStr(group.label)}, ${order}, ${sqlStr(difficulty(title, track.name))})`,
        )
      }
    }
    titlesByTrack.set(`${phase.slug}/${track.slug}`, seen.size)
  })
})

const sql = `-- Auto-generated roadmap seed. Do not edit by hand; run: node scripts/generate-seed.mjs
-- Topics: ${topicCount}

insert into public.phases (slug, name, description, sort_order) values
${phaseRows.join(',\n')}
on conflict (slug) do update
set name = excluded.name,
    description = excluded.description,
    sort_order = excluded.sort_order;

insert into public.tracks (phase_id, slug, name, sort_order)
select p.id, v.slug, v.name, v.sort_order
from (values
${trackRows.join(',\n')}
) as v(phase_slug, slug, name, sort_order)
join public.phases p on p.slug = v.phase_slug
on conflict (phase_id, slug) do update
set name = excluded.name,
    sort_order = excluded.sort_order;

insert into public.topics (track_id, title, group_label, sort_order, default_difficulty)
select t.id, v.title, v.group_label, v.sort_order, v.difficulty
from (values
${topicRows.join(',\n')}
) as v(phase_slug, track_slug, title, group_label, sort_order, difficulty)
join public.phases p on p.slug = v.phase_slug
join public.tracks t on t.slug = v.track_slug and t.phase_id = p.id
on conflict (track_id, group_key, title) do update
set group_label = excluded.group_label,
    sort_order = excluded.sort_order,
    default_difficulty = excluded.default_difficulty;

insert into public.specializations (track_id, slug, name)
select t.id, v.slug, v.name
from (values
${specRows.join(',\n')}
) as v(phase_slug, track_slug, slug, name)
join public.phases p on p.slug = v.phase_slug
join public.tracks t on t.slug = v.track_slug and t.phase_id = p.id
on conflict (slug) do update
set name = excluded.name;
`

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
writeFileSync(join(root, 'supabase/seed/004_roadmap.sql'), sql)
writeFileSync(
  join(root, 'src/data/roadmap-meta.json'),
  JSON.stringify({ topicCount, tracks: Object.fromEntries(titlesByTrack) }, null, 2),
)
console.log(`Wrote seed with ${topicCount} topics across ${trackRows.length} tracks.`)
