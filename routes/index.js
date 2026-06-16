const express = require('express');
const router = express.Router();
const db = require('../database');

// Health check — used by load balancers / uptime monitors to verify the
// app and database are responsive. Returns 200 only if a DB query succeeds.
router.get('/healthz', (req, res) => {
  db.get('SELECT 1', (err) => {
    if (err) return res.status(503).json({ status: 'error', db: 'unreachable' });
    res.status(200).json({ status: 'ok' });
  });
});

// Home page – with past events (photos)
router.get('/', (req, res) => {
    // Past events – you can replace with real data from a 'gallery' table
    const pastEvents = [
        { title: "Annual Legal Summit 2024", date: "Oct 15, 2024", imageUrl: "/images/summit.jpg" },
        { title: "Community Outreach – Legal Aid Camp", date: "Dec 10, 2024", imageUrl: "/images/outreach.jpg" },
        { title: "Moot Court Competition", date: "Jan 20, 2025", imageUrl: "/images/moot.jpg" },
    ];
    res.render('index', { user: req.session.user, pastEvents });
});

// About Us page
router.get('/about', (req, res) => {
    const vision = "To build a generation of bold, ethical, knowledgeable, and impactful legal minds committed to justice, leadership, and societal transformation.";
    const mission = "To empower students through legal education, advocacy, mentorship, leadership development, community outreach, and professional networking while fostering integrity, excellence, and service to society.";
    const values = ["Integrity", "Excellence", "Justice", "Leadership", "Service", "Unity", "Professionalism", "Innovation"];
    res.render('about', { user: req.session.user, vision, mission, values });
});

module.exports = router;