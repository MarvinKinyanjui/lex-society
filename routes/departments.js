const express = require('express');
const router = express.Router();
const db = require('../database');
const { isAuthenticated } = require('../middleware/auth');
const { logAction } = require('../middleware/audit');

// ─── Rich content for populated departments ───────────────────────────────────
const DEPT_CONTENT = {
  'Travel hikes and Roadtrips': {
    image: 'travel_dept.jpeg',
    tagline: 'Explore. Connect. Discover.',
    slogan: 'Venture Out. Grow Together.',
    headline: 'Journeys That Inspire.',
    description: 'We organize exciting travels, hikes and roadtrips that bring members together, promote wellness, build lasting memories and broaden perspectives beyond the classroom.',
    badge: 'New Places. New Experiences. Stronger Bonds.',
    activities: [
      { icon: '🗺️', title: 'Explore New Places',   desc: 'Discover breathtaking destinations and hidden gems.' },
      { icon: '🥾', title: 'Hikes & Adventures',    desc: 'Promote physical wellness, teamwork and a spirit of adventure.' },
      { icon: '🚗', title: 'Roadtrips',             desc: 'Hit the road, create memories and enjoy unforgettable journeys together.' },
      { icon: '🤝', title: 'Build Connections',     desc: 'Strengthen friendships, create bonds and grow as a community.' },
      { icon: '📸', title: 'Capture Moments',       desc: 'Capture the moments that matter and cherish them forever.' },
    ],
    benefits: [
      { icon: '🌍', title: 'See the World',         desc: 'Visit breathtaking places with people who share your passion.' },
      { icon: '💪', title: 'Stay Active',            desc: 'Hikes and adventures keep you fit and energised.' },
      { icon: '🧭', title: 'New Perspectives',       desc: 'Travel broadens the mind beyond the classroom.' },
      { icon: '🏕️', title: 'Lasting Memories',      desc: 'Every trip becomes a story you will tell for years.' },
    ],
    heads: [
      { name: 'Joe',   email: 'joendolo72@gmail.com'   },
      { name: 'Erwan', email: 'markerwan2004@gmail.com' },
    ],
  },

  'Networking and Partnerships': {
    image: 'networking_dept.jpeg',
    tagline: 'Connect. Collaborate. Create Impact.',
    slogan: 'Stronger Together. Greater Impact.',
    headline: 'Building Bridges That Matter.',
    description: 'We build meaningful partnerships with organizations, institutions and individuals to advance community outreach services and drive impactful CSR initiatives for a better society.',
    badge: 'Together We Serve. Together We Inspire.',
    activities: [
      { icon: '🤝', title: 'Build Partnerships',   desc: 'Create and nurture strategic relationships with organizations and stakeholders.' },
      { icon: '🌱', title: 'Community Outreach',   desc: 'Coordinate outreach programs that educate, support and empower communities.' },
      { icon: '🌍', title: 'CSR Initiatives',      desc: 'Design and implement CSR projects that promote social responsibility and sustainable impact.' },
      { icon: '🔗', title: 'Collaborate & Engage', desc: 'Bridge opportunities for collaboration that create value and lasting change.' },
      { icon: '📢', title: 'Amplify Impact',       desc: 'Maximize our reach and influence for the greater good of society.' },
    ],
    benefits: [
      { icon: '🏆', title: 'Grow Your Network',    desc: 'Connect with leaders, organisations and like-minded peers.' },
      { icon: '💡', title: 'Drive Real Change',     desc: 'Be part of CSR initiatives that make a tangible difference.' },
      { icon: '🤲', title: 'Serve Your Community', desc: 'Give back through meaningful outreach programmes.' },
      { icon: '🚀', title: 'Amplify Your Impact',  desc: 'Turn your energy into lasting societal transformation.' },
    ],
    heads: [
      { name: 'Waziri Mkurungenzi', email: 'quincyshisala@gmail.com' },
    ],
  },




  'Finance and Administration': {
    image: 'logo.jpeg',
    tagline: 'Managing Resources. Driving Operations. Supporting Purpose.',
    slogan: 'We Plan. We Manage. We Empower.',
    headline: 'Smart Finance. Strong Systems. Sustainable Growth.',
    description: 'Through sound financial stewardship, efficient administration, and operational excellence, we ensure transparency, accountability, and smooth functioning across Lex Society.',
    badge: 'Smart Finance. Strong Systems. Sustainable Growth.',
    activities: [
      { icon: '💰', title: 'Financial Management',     desc: 'Oversee budgeting, accounting, reporting, and financial planning with integrity and accuracy.' },
      { icon: '📋', title: 'Administrative Operations',desc: 'Ensure efficient day-to-day operations, documentation, and compliance management.' },
      { icon: '🤝', title: 'Vendor & Resource Mgmt',  desc: 'Manage vendor relations, contracts, and resources to ensure value and timely delivery.' },
      { icon: '⚖️', title: 'Policy & Compliance',     desc: 'Maintain internal controls, ensure policy adherence, and support audit readiness.' },
      { icon: '📊', title: 'Strategic Support',        desc: 'Provide data-driven insights and operational support to drive informed decision-making.' },
    ],
    benefits: [
      { icon: '📈', title: 'Financial Acumen',         desc: 'Build real-world skills in budgeting, accounting and financial reporting.' },
      { icon: '🏛️', title: 'Operational Excellence',  desc: 'Learn how organisations run efficiently from the inside.' },
      { icon: '🔍', title: 'Audit & Compliance',       desc: 'Gain exposure to governance, controls and audit-readiness processes.' },
      { icon: '🚀', title: 'Strategic Impact',         desc: 'Contribute insights that shape how Lex Society grows and operates.' },
    ],
    heads: [
      { name: 'Reagan Adala', email: 'dr.adala25@gmail.com' },
    ],
    quote: 'Excellence in finance. Efficiency in administration. Strength in every detail.',
  },

  'Events and Hospitality': {
    image: 'logo.jpeg',
    tagline: 'Plan. Welcome. Execute.',
    slogan: 'We Host. We Welcome. We Make It Memorable.',
    headline: 'Creating Experiences That Connect.',
    description: 'From planning to execution, we ensure every event reflects excellence, professionalism, and the spirit of Lex Society. Our commitment is to create seamless experiences that inspire and unite.',
    badge: 'Every Detail Matters. Every Guest Counts.',
    activities: [
      { icon: '📋', title: 'Event Planning',        desc: 'Plan and coordinate society events from concept to completion.' },
      { icon: '🤝', title: 'Guest Reception',       desc: 'Handle hospitality and ensure warm reception of all guests.' },
      { icon: '✉️', title: 'Invitations',           desc: 'Manage invitations, communication, and event protocols.' },
      { icon: '🏟️', title: 'Venue Management',      desc: 'Coordinate venue preparation and ensure everything is in place.' },
      { icon: '🎯', title: 'Event Execution',       desc: 'Ensure smooth operations and a truly memorable experience.' },
    ],
    benefits: [
      { icon: '🎪', title: 'Real Experience',       desc: 'Gain hands-on event management skills valued across industries.' },
      { icon: '🌟', title: 'Build a Portfolio',     desc: 'Every event is a project you can proudly showcase.' },
      { icon: '🤝', title: 'Grow Your Network',     desc: 'Connect with guests, speakers, and fellow organisers.' },
      { icon: '🏆', title: 'Drive Excellence',      desc: 'Be part of a team that sets the standard for every Lex Society event.' },
    ],
    heads: [
      { name: 'Gloria Jeptoo', email: 'gjeptoo70@gmail.com'   },
      { name: 'David Baker',   email: 'davekaris40@gmail.com'  },
    ],
    quote: 'Great events don\'t just happen — they are planned with purpose and executed with passion.',
  },

  'Media and Podcasts': {
    image: 'logo.jpeg',
    tagline: 'Amplify. Connect. Inspire.',
    slogan: 'We Communicate. We Create. We Inspire.',
    headline: 'Telling Our Story. Shaping Our Impact.',
    description: 'Through powerful storytelling, strategic communication, and creative content, we give Lex Society a voice that informs, engages, and leaves a lasting impact.',
    badge: 'Your Voice. Our Platform. Our Impact.',
    activities: [
      { icon: '📣', title: 'Publicity & Branding',  desc: 'Manage society publicity and strengthen our brand identity.' },
      { icon: '🎙️', title: 'Podcast Production',   desc: 'Record and produce podcast content that educates and inspires.' },
      { icon: '📸', title: 'Photo & Video',         desc: 'Capture moments that tell our story through high-quality visuals.' },
      { icon: '🎨', title: 'Design & Promos',       desc: 'Design posters, graphics and creative materials that promote our events.' },
      { icon: '📱', title: 'Social Media',          desc: 'Manage social media platforms and drive engagement with our community.' },
    ],
    benefits: [
      { icon: '🎬', title: 'Create Real Content',   desc: 'Build a portfolio of actual podcasts, designs, and campaigns.' },
      { icon: '📢', title: 'Find Your Voice',       desc: 'Develop storytelling, presenting, and communication skills.' },
      { icon: '🌐', title: 'Shape the Brand',       desc: 'Be the voice and face behind Lex Society\'s public identity.' },
      { icon: '🏅', title: 'Leave a Legacy',        desc: 'Your content will outlive your tenure and tell the Lex Society story.' },
    ],
    heads: [
      { name: 'Becky Gitonga', email: 'gakiipamwel@gmail.com' },
    ],
    quote: 'We don\'t just share information — we create connection and spark conversations.',
  },

  'Parliamentary and civic engagement': {
    image: 'logo.jpeg',
    tagline: 'Inform. Engage. Influence.',
    slogan: 'Engage Today. Shape Tomorrow.',
    headline: 'Shaping Better Governance Together.',
    description: 'We bridge the gap between law, policy and the people. Through dialogue, advocacy, and civic participation, we promote transparent governance, uphold democratic values, and strengthen the voice of our community.',
    badge: 'Engage. Influence. Impact. Together.',
    activities: [
      { icon: '📜', title: 'Legislative Monitoring',    desc: 'Track and analyze laws, policies and legislative developments that impact our community.' },
      { icon: '🔬', title: 'Policy Research',           desc: 'Conduct research and provide evidence-based insights to inform policy and decision-making.' },
      { icon: '🤝', title: 'Stakeholder Engagement',   desc: 'Facilitate dialogue between citizens, leaders and institutions to promote inclusive governance.' },
      { icon: '📣', title: 'Advocacy & Education',     desc: 'Advocate for just laws and civic rights while educating the public on governance and their civic role.' },
      { icon: '⚖️', title: 'Court Attendance',         desc: 'Organize and facilitate attendances of court proceedings to promote legal awareness and access to justice.' },
      { icon: '🏛️', title: 'Parliamentary Visits',     desc: 'Organize parliamentary visits to expose members to the legislative process and civic responsibility.' },
    ],
    benefits: [
      { icon: '🗳️', title: 'Civic Empowerment',       desc: 'Understand your rights and how governance affects your daily life.' },
      { icon: '📊', title: 'Policy Skills',             desc: 'Build research and analytical skills valued in law and public service.' },
      { icon: '🌐', title: 'Real Engagement',           desc: 'Participate in actual court visits and parliamentary sessions.' },
      { icon: '🏆', title: 'Be a Change Maker',         desc: 'Influence policy and advocate for justice in your community.' },
    ],
    heads: [
      { name: 'Timan Mdamu', email: 'timanmdamu@gmail.com' },
    ],
    quote: 'Good laws are made stronger by active citizens.',
  },

  'Social impact and outreach': {
    image: 'logo.jpeg',
    tagline: 'Empowering Communities. Creating Lasting Change.',
    slogan: 'Service Today. Impact Forever.',
    headline: 'Building Partnerships That Matter.',
    description: 'We champion meaningful initiatives, build strategic partnerships, and drive CSR activities that uplift communities, promote equity, and create a better tomorrow for all.',
    badge: 'Partner. Give Back. Create Change. Together.',
    activities: [
      { icon: '🤝', title: 'Partnerships',              desc: 'Build and nurture partnerships with organizations, businesses, and stakeholders to drive social good.' },
      { icon: '🌱', title: 'CSR Initiatives',           desc: 'Design and implement impactful CSR programs that align with our values and community needs.' },
      { icon: '🌍', title: 'Community Outreach',        desc: 'Organize outreach programs that support education, health, environment, and social welfare.' },
      { icon: '📢', title: 'Awareness & Advocacy',     desc: 'Raise awareness on key social issues and advocate for positive change through meaningful actions.' },
      { icon: '🙋', title: 'Volunteer Engagement',      desc: 'Mobilize members to volunteer, participate, and make a tangible difference.' },
    ],
    benefits: [
      { icon: '💛', title: 'Give Back',                 desc: 'Be part of initiatives that uplift communities and create equity.' },
      { icon: '🚀', title: 'Drive Change',              desc: 'Turn your passion into programs that create lasting societal impact.' },
      { icon: '🤲', title: 'Build Partnerships',        desc: 'Connect with organisations working toward a better society.' },
      { icon: '🏅', title: 'Leave a Legacy',            desc: 'Be remembered for the change you helped create.' },
    ],
    heads: [
      { name: 'Irene Ibrahim',    email: 'irenesuntai578@gmail.com'   },
      { name: 'Kimberly Ochanda', email: 'kimberlyochanda@gmail.com'  },
    ],
    quote: 'Together, we can make a bigger impact than alone.',
  },

  'Merchandise and Branding': {
    image: 'tees.jpeg',
    tagline: 'Quality Merch. Strong Identity.',
    slogan: 'Brand It. Represent Together.',
    headline: 'Built for Our Community.',
    description: 'We create and offer high-quality merchandise that represents who we are, supports our community, and helps us stand out—together.',
    badge: 'Quality Gear. Strong Identity. Lasting Impact.',
    isMerchandise: true,
    activities: [
      { icon: '👕', title: 'Custom Apparel',            desc: 'Stylish, comfortable apparel that represents our mission and community.' },
      { icon: '🎨', title: 'Product Development',       desc: 'Design and source high-quality merchandise that meets our standards.' },
      { icon: '📣', title: 'Brand Promotion',           desc: 'Promote unity, pride, and a strong identity through branded products.' },
      { icon: '🤝', title: 'Member Support',            desc: 'Provide merchandise for events, initiatives, and member engagement.' },
      { icon: '📦', title: 'Merch Distribution',        desc: 'Manage inventory, orders, and delivery to keep the community connected.' },
    ],
    benefits: [
      { icon: '🛍️', title: 'Wear the Brand',           desc: 'Rep Lex Society with premium quality branded gear.' },
      { icon: '🎁', title: 'Event Ready',               desc: 'Access merch for every society event and initiative.' },
      { icon: '💼', title: 'Build Identity',            desc: 'Strengthen your connection to the Lex Society community.' },
      { icon: '🏆', title: 'Leave a Mark',              desc: 'Merch that represents — impact that remains.' },
    ],
    heads: [
      { name: 'Mike Ross', email: 'mikemisiko75@gmail.com' },
    ],
    quote: 'Merch that represents. Impact that remains.',
    products: [
      { id: 1, name: 'Trucker Cap – Tan',        image: 'cap2.jpeg',   price: 1500, category: 'Caps'  },
      { id: 2, name: 'Trucker Cap – Pink',       image: 'cap1.jpeg',   price: 1500, category: 'Caps'  },
      { id: 3, name: 'Trucker Cap – Black',      image: 'caps.jpeg',   price: 1500, category: 'Caps'  },
      { id: 4, name: 'Cap Collection Pack',      image: 'caps2.jpeg',  price: 4000, category: 'Caps'  },
      { id: 5, name: 'Charcoal Twill Cap',       image: 'cap3.jpeg',   price: 1800, category: 'Caps'  },
      { id: 6, name: 'Cowboy Hat – Tan',         image: 'cowboy1.jpeg',price: 2500, category: 'Hats'  },
      { id: 7, name: 'Cowboy Hat – Black',       image: 'cowboy2.jpeg',price: 2500, category: 'Hats'  },
      { id: 8, name: 'Cowboy Hat – Brown',       image: 'cowboys.jpeg',price: 2500, category: 'Hats'  },
      { id: 9, name: 'Tee – De Minimis',         image: 'tees.jpeg',   price: 1200, category: 'Tees'  },
      { id: 10,name: 'Tee – Supreme Law',        image: 'tee1.jpeg',   price: 1200, category: 'Tees'  },
      { id: 11,name: 'Sneaker – Pink AF1',       image: 'shoe1.jpeg',  price: 3500, category: 'Shoes' },
      { id: 12,name: 'Sneaker – Designer Print', image: 'shoe2.jpeg',  price: 3500, category: 'Shoes' },
      { id: 13,name: 'Sneaker – Hanging Pair',   image: 'shoe3.jpeg',  price: 3500, category: 'Shoes' },
      { id: 14,name: 'Sneaker – Mint Green',     image: 'shoe5.jpeg',  price: 3500, category: 'Shoes' },
      { id: 15,name: 'Sneaker – Beige GG',       image: 'shoe6.jpeg',  price: 3800, category: 'Shoes' },

      // Hoodies
      { id: 16,name: 'Hoodie – Lex Society Black',     image: 'Hoodie1.jpeg',   price: 2500, category: 'Hoodies' },
      { id: 17,name: 'Hoodie – Close the Cases',       image: 'Hoodie2.jpeg',   price: 2800, category: 'Hoodies' },
      { id: 18,name: 'Zip Hoodie – Lex Society',       image: 'Zip_hoodie.jpeg',price: 3000, category: 'Hoodies' },

      // Flasks & Drinkware
      { id: 19,name: 'Flask – Vacuum Insulated',       image: 'Flask_1.jpeg',   price: 1500, category: 'Flasks' },
      { id: 20,name: 'Travel Mug – Black & Gold',      image: 'Flask_2.jpeg',   price: 1400, category: 'Flasks' },
      { id: 21,name: 'Water Bottle – Stainless',       image: 'Bottle_1.jpeg',  price: 1200, category: 'Flasks' },
      { id: 22,name: 'Mug – Lex Society Classic',      image: 'mug_1.jpeg',     price: 900,  category: 'Flasks' },

      // Notebooks
      { id: 23,name: 'Notebook – Spiral Hardcover',    image: 'Notebook1.jpeg', price: 1000, category: 'Notebooks' },
      { id: 24,name: 'Notebook – Leatherbound A5',     image: 'Notebook2.jpeg', price: 1200, category: 'Notebooks' },
    ],
  },

  'Debate and public discourse': {
    image: 'debate_dept.jpeg',
    tagline: 'Speak. Argue. Persuade. Lead.',
    slogan: 'Where Ideas Clash and Minds Evolve.',
    headline: 'The Art of Reasoned Argument.',
    description: 'We are a community of thinkers, orators and changemakers, committed to the art of reasoned argument and meaningful dialogue.',
    badge: null,
    activities: [
      { icon: '🎤', title: 'Debates',         desc: 'Compete. Challenge. Convince. Hone your argument and critical thinking.' },
      { icon: '💬', title: 'Discussions',     desc: 'Engage in thought-provoking dialogues on contemporary issues.' },
      { icon: '🎙️', title: 'Public Speaking', desc: 'Build confidence. Sharpen your voice. Lead with impact.' },
      { icon: '📚', title: 'Workshops',       desc: 'Learn from experts. Master skills. Elevate every conversation.' },
    ],
    benefits: [
      { icon: '🏅', title: 'Build Confidence',      desc: 'Find your voice and own the room.' },
      { icon: '🤝', title: 'Make Connections',      desc: 'Collaborate with driven individuals.' },
      { icon: '🌍', title: 'Create Impact',          desc: 'Turn ideas into meaningful change.' },
      { icon: '🏛️', title: 'Be Part of a Legacy',   desc: 'Uphold the tradition of excellence.' },
    ],
    heads: [
      { name: 'Brian Kipkurui',  email: 'briankipkurui432@gmail.com' },
      { name: 'Rebecca Muhonj',  email: 'muhonjarebecca0@gmail.com'  },
    ],
  },
};

// helper: fuzzy-match dept name to a content key
function getContent(deptName) {
  if (!deptName) return null;
  const lower = deptName.toLowerCase().trim();
  // Try exact key match first
  for (const key of Object.keys(DEPT_CONTENT)) {
    if (lower === key.toLowerCase()) return DEPT_CONTENT[key];
  }
  // Try substring match — both directions
  for (const key of Object.keys(DEPT_CONTENT)) {
    const kl = key.toLowerCase();
    if (lower.includes(kl) || kl.includes(lower)) return DEPT_CONTENT[key];
  }
  // Try matching on first two significant words
  const words = lower.split(' ').filter(w => w.length > 2);
  for (const key of Object.keys(DEPT_CONTENT)) {
    const kwords = key.toLowerCase().split(' ').filter(w => w.length > 2);
    const matches = words.filter(w => kwords.some(kw => kw.startsWith(w) || w.startsWith(kw)));
    if (matches.length >= 2) return DEPT_CONTENT[key];
  }
  return null;
}

// ─── View a department ────────────────────────────────────────────────────────
router.get('/:id', (req, res) => {
  const deptId = req.params.id;

  // Increment legacy counter + insert live view record
  db.run(`UPDATE departments SET view_count = view_count + 1 WHERE id = ?`, [deptId]);
  const visitorIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
  const viewUserId = req.session.user ? req.session.user.id : null;
  db.run(`INSERT INTO page_views (department_id, visitor_ip, user_id) VALUES (?,?,?)`, [deptId, visitorIp, viewUserId]);

  db.get(`SELECT * FROM departments WHERE id = ?`, [deptId], (err, dept) => {
    if (!dept) return res.status(404).send('Department not found');

    db.all(`SELECT * FROM events WHERE department_id = ? ORDER BY event_date ASC`, [dept.id], (err, events) => {
      db.get(`SELECT name, email FROM users WHERE id = ?`, [dept.head_user_id], (err, head) => {

        // Merge hardcoded rich content
        const rich = getContent(dept.name);
        if (rich) Object.assign(dept, rich);

        // If merch dept, load products from DB instead of hardcoded array
        const isMerch = dept.name.toLowerCase().includes('merch');

        function renderDept(alreadySigned) {
          if (isMerch) {
            db.all(`SELECT * FROM merchandise WHERE in_stock = 1 ORDER BY category, name`, (err, dbProducts) => {
              if (dbProducts && dbProducts.length > 0) {
                dept.products = dbProducts.map(function(p, i) {
                  return { id: p.id, name: p.name, image: p.image, price: p.price, category: p.category };
                });
              }
              res.render('department', { dept, events, head, user: req.session.user || null, alreadySigned });
            });
          } else {
            res.render('department', { dept, events, head, user: req.session.user || null, alreadySigned });
          }
        }

        if (req.session.user) {
          db.get(
            `SELECT * FROM department_signups WHERE user_id = ? AND department_id = ?`,
            [req.session.user.id, deptId],
            (err, row) => renderDept(!!row)
          );
        } else {
          renderDept(false);
        }
      });
    });
  });
});

// ─── Sign up ──────────────────────────────────────────────────────────────────
router.post('/:id/signup', isAuthenticated, (req, res) => {
  const deptId = req.params.id;
  const userId = req.session.user.id;
  db.run(
    `INSERT OR IGNORE INTO department_signups (user_id, department_id) VALUES (?, ?)`,
    [userId, deptId],
    function(err) {
      if (err) { console.error(err); return res.redirect(`/departments/${deptId}`); }

      // Log only when a NEW signup row was actually inserted (avoid duplicate logs on re-click)
      if (this.changes > 0) {
        db.get(`SELECT name FROM departments WHERE id = ?`, [deptId], (err2, dept) => {
          logAction(req, 'JOIN_DEPARTMENT', 'department', deptId,
            `Joined department "${dept ? dept.name : deptId}"`);
        });
      }

      res.redirect(`/departments/${deptId}`);
    }
  );
});

module.exports = router;