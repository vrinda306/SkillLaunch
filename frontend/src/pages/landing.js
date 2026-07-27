import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../utils/api';

// Animated counter hook
function useCounter(target, duration = 2000, start = false) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!start || target === 0) return;
    let startTime = null;
    const step = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 3);
      setCount(Math.floor(ease * target));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [target, duration, start]);
  return count;
}

export default function Landing() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({ learners: 0, providers: 0, content: 0 });
  const [animate, setAnimate] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const statsRef = useRef(null);

  const learnerCount = useCounter(stats.learners, 1800, animate);
  const providerCount = useCounter(stats.providers, 1800, animate);
  const contentCount = useCounter(stats.content, 1800, animate);

  useEffect(() => {
    // Public endpoint — no auth needed
    API.get('/stats/public')
      .then(res => {
        const { userStats, contentStats } = res.data.data;
        const learners = userStats.find(u => u.role === 'Learner')?.count || 0;
        const providers = userStats.find(u => u.role === 'ContentProvider')?.count || 0;
        const content = contentStats[0]?.count || 0;
        setStats({ learners, providers, content });
      })
      .catch(() => {
        setStats({ learners: 0, providers: 0, content: 0 });
      });

    setTimeout(() => setLoaded(true), 100);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setAnimate(true); },
      { threshold: 0.3 }
    );
    if (statsRef.current) observer.observe(statsRef.current);
    return () => observer.disconnect();
  }, []);

  // Shows (n-1)+ so 100 learners → "99+"
  const formatStat = (n) => {
    if (n === 0) return '0';
    return (n - 1) + '+';
  };

  return (
    <div style={styles.root}>
      {/* Noise texture overlay */}
      <div style={styles.noise} />

      {/* Grid background */}
      <div style={styles.grid} />

      {/* Floating orbs */}
      <div style={{ ...styles.orb, ...styles.orb1 }} />
      <div style={{ ...styles.orb, ...styles.orb2 }} />
      <div style={{ ...styles.orb, ...styles.orb3 }} />

      {/* NAV */}
      <nav style={styles.nav}>
        <div style={styles.navLogo}>
          <span style={styles.logoMark}>⬡</span>
          <span style={styles.logoText}>SkillLaunch</span>
        </div>
        <div style={styles.navLinks}>
          <button style={styles.navSignIn} onClick={() => navigate('/login')}>Sign In</button>
          <button style={styles.navSignUp} onClick={() => navigate('/register')}>Get Started</button>
        </div>
      </nav>

      {/* HERO */}
      <section style={{ ...styles.hero, opacity: loaded ? 1 : 0, transform: loaded ? 'translateY(0)' : 'translateY(30px)', transition: 'all 0.8s cubic-bezier(0.16,1,0.3,1)' }}>
        <div style={styles.eyebrow}>
          <span style={styles.eyebrowDot} />
          Your Placement Partner
        </div>

        <h1 style={styles.heroTitle}>
          <span style={styles.heroLine1}>Launch Your</span>
          <br />
          <span style={styles.heroLine2}>Dream Career</span>
        </h1>

        <p style={styles.heroSub}>
          Real journeys. Real prep. From people who've been there.
          <br />
          Everything you need to crack your placement — in one place.
        </p>

        <div style={styles.heroBtns}>
          <button
            style={styles.primaryBtn}
            onClick={() => navigate('/register')}
            onMouseEnter={e => e.target.style.transform = 'translateY(-2px)'}
            onMouseLeave={e => e.target.style.transform = 'translateY(0)'}
          >
            Start for Free
            <span style={styles.btnArrow}>→</span>
          </button>
          <button
            style={styles.ghostBtn}
            onClick={() => navigate('/login')}
            onMouseEnter={e => { e.target.style.background = 'rgba(255,255,255,0.08)'; e.target.style.borderColor = 'rgba(255,255,255,0.4)'; }}
            onMouseLeave={e => { e.target.style.background = 'transparent'; e.target.style.borderColor = 'rgba(255,255,255,0.18)'; }}
          >
            Sign In
          </button>
        </div>
      </section>

      {/* STATS */}
      <section ref={statsRef} style={styles.statsSection}>
        <p style={styles.statLine}>
          <span style={styles.statHighlight}>{formatStat(learnerCount)} Learners</span>
          <span style={styles.statDot}>·</span>
          <span style={styles.statHighlight}>{formatStat(providerCount)} Mentors</span>
        </p>
        <p style={styles.statLine2}>
          <span style={styles.statHighlight}>{formatStat(contentCount)} Resources</span>
          <span style={styles.statSuffix}> and growing every day</span>
        </p>
      </section>

      {/* FEATURES */}
      <section style={styles.featuresSection}>
        <p style={styles.sectionLabel}>WHAT YOU GET</p>
        <div style={styles.featuresGrid}>
          {[
            { icon: '🗺️', title: 'Placement Journeys', desc: 'Stories from students who cracked top companies — their prep, mistakes, and wins.' },
            { icon: '📖', title: 'Study Materials', desc: 'Handpicked resources for DSA, aptitude, HR rounds, and domain-specific prep.' },
            { icon: '⚡', title: 'Coding Questions', desc: 'Company-specific questions with solutions and patterns to crack any round.' },
          ].map((f, i) => (
            <div
              key={i}
              style={styles.featureCard}
              onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-6px)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)'; }}
              onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)'; }}
            >
              <div style={styles.featureIconWrap}>{f.icon}</div>
              <h3 style={styles.featureTitle}>{f.title}</h3>
              <p style={styles.featureDesc}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA BANNER */}
      <section style={styles.ctaBanner}>
        <div style={styles.ctaInner}>
          <h2 style={styles.ctaTitle}>Ready to launch?</h2>
          <p style={styles.ctaSub}>Join thousands of students already preparing smarter.</p>
          <button
            style={styles.ctaBtn}
            onClick={() => navigate('/register')}
            onMouseEnter={e => e.target.style.background = '#fff'}
            onMouseLeave={e => e.target.style.background = '#e2ff5d'}
          >
            Create Free Account →
          </button>
        </div>
      </section>

      {/* FOOTER */}
      <footer style={styles.footer}>
        <span style={styles.footerLogo}>⬡ SkillLaunch</span>
        <span style={styles.footerText}>© 2026 · Built for placement warriors</span>
      </footer>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:wght@300;400;500&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #080c14; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: #080c14; }
        ::-webkit-scrollbar-thumb { background: #1e3a5f; border-radius: 3px; }

        @keyframes float1 { 0%,100% { transform: translate(0,0) scale(1); } 50% { transform: translate(30px,-40px) scale(1.1); } }
        @keyframes float2 { 0%,100% { transform: translate(0,0) scale(1); } 50% { transform: translate(-20px,30px) scale(0.95); } }
        @keyframes float3 { 0%,100% { transform: translate(0,0); } 50% { transform: translate(20px,20px); } }
      `}</style>
    </div>
  );
}

const styles = {
  root: {
    minHeight: '100vh',
    background: '#080c14',
    color: '#fff',
    fontFamily: "'DM Sans', sans-serif",
    position: 'relative',
    overflowX: 'hidden',
  },
  noise: {
    position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none',
    backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.03'/%3E%3C/svg%3E")`,
    opacity: 0.4,
  },
  grid: {
    position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none',
    backgroundImage: 'linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px)',
    backgroundSize: '60px 60px',
  },
  orb: { position: 'fixed', borderRadius: '50%', filter: 'blur(80px)', pointerEvents: 'none', zIndex: 0 },
  orb1: { width: '500px', height: '500px', background: 'radial-gradient(circle, rgba(13,115,119,0.25), transparent 70%)', top: '-100px', right: '-100px', animation: 'float1 12s ease-in-out infinite' },
  orb2: { width: '400px', height: '400px', background: 'radial-gradient(circle, rgba(30,58,95,0.4), transparent 70%)', bottom: '100px', left: '-100px', animation: 'float2 15s ease-in-out infinite' },
  orb3: { width: '300px', height: '300px', background: 'radial-gradient(circle, rgba(226,255,93,0.06), transparent 70%)', top: '40%', left: '40%', animation: 'float3 10s ease-in-out infinite' },

  // NAV
  nav: { position: 'relative', zIndex: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '24px 48px', borderBottom: '1px solid rgba(255,255,255,0.05)' },
  navLogo: { display: 'flex', alignItems: 'center', gap: '10px' },
  logoMark: { fontSize: '22px', color: '#e2ff5d' },
  logoText: { fontFamily: "'Syne', sans-serif", fontWeight: '800', fontSize: '20px', letterSpacing: '-0.5px' },
  navLinks: { display: 'flex', gap: '12px', alignItems: 'center' },
  navSignIn: { padding: '9px 20px', background: 'transparent', border: '1px solid rgba(255,255,255,0.18)', borderRadius: '8px', color: '#fff', fontSize: '14px', cursor: 'pointer', fontFamily: "'DM Sans', sans-serif" },
  navSignUp: { padding: '9px 20px', background: '#e2ff5d', border: 'none', borderRadius: '8px', color: '#080c14', fontSize: '14px', fontWeight: '700', cursor: 'pointer', fontFamily: "'DM Sans', sans-serif" },

  // HERO
  hero: { position: 'relative', zIndex: 1, textAlign: 'center', padding: '100px 24px 80px', maxWidth: '800px', margin: '0 auto' },
  eyebrow: { display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '100px', padding: '6px 16px', fontSize: '12px', color: 'rgba(255,255,255,0.6)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '32px' },
  eyebrowDot: { width: '6px', height: '6px', borderRadius: '50%', background: '#4ade80', display: 'inline-block', boxShadow: '0 0 8px #4ade80' },
  heroTitle: { fontFamily: "'Syne', sans-serif", lineHeight: 1.05, marginBottom: '24px' },
  heroLine1: { fontSize: 'clamp(48px, 8vw, 80px)', fontWeight: '400', color: 'rgba(255,255,255,0.75)', display: 'block' },
  heroLine2: { fontSize: 'clamp(52px, 9vw, 88px)', fontWeight: '800', background: 'linear-gradient(135deg, #e2ff5d, #4ade80)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', display: 'block' },
  heroSub: { fontSize: '17px', color: 'rgba(255,255,255,0.5)', lineHeight: '1.7', marginBottom: '44px', fontWeight: '300' },
  heroBtns: { display: 'flex', gap: '14px', justifyContent: 'center', flexWrap: 'wrap' },
  primaryBtn: { display: 'inline-flex', alignItems: 'center', gap: '10px', padding: '15px 32px', background: '#e2ff5d', color: '#080c14', border: 'none', borderRadius: '10px', fontSize: '16px', fontWeight: '700', cursor: 'pointer', transition: 'transform 0.2s', fontFamily: "'DM Sans', sans-serif" },
  btnArrow: { fontSize: '18px' },
  ghostBtn: { padding: '15px 32px', background: 'transparent', color: '#fff', border: '1px solid rgba(255,255,255,0.18)', borderRadius: '10px', fontSize: '16px', fontWeight: '500', cursor: 'pointer', transition: 'all 0.2s', fontFamily: "'DM Sans', sans-serif" },

  // STATS
  statsSection: { position: 'relative', zIndex: 1, padding: '0 24px 80px', textAlign: 'center' },
  statLine: { fontFamily: "'Syne', sans-serif", fontSize: 'clamp(22px, 4vw, 36px)', fontWeight: '700', marginBottom: '10px', lineHeight: 1.3 },
  statLine2: { fontFamily: "'Syne', sans-serif", fontSize: 'clamp(22px, 4vw, 36px)', fontWeight: '700', lineHeight: 1.3 },
  statHighlight: { background: 'linear-gradient(135deg, #e2ff5d, #4ade80)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' },
  statDot: { color: 'rgba(255,255,255,0.25)', margin: '0 16px' },
  statSuffix: { color: 'rgba(255,255,255,0.35)', fontWeight: '400', fontSize: 'clamp(16px, 2.5vw, 24px)' },

  // FEATURES
  featuresSection: { position: 'relative', zIndex: 1, padding: '0 24px 100px', maxWidth: '1000px', margin: '0 auto' },
  sectionLabel: { textAlign: 'center', fontSize: '11px', letterSpacing: '0.2em', color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', marginBottom: '40px' },
  featuresGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' },
  featureCard: { background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '16px', padding: '32px 24px', transition: 'transform 0.3s ease, border-color 0.3s ease', cursor: 'default' },
  featureIconWrap: { fontSize: '32px', marginBottom: '20px' },
  featureTitle: { fontFamily: "'Syne', sans-serif", fontSize: '17px', fontWeight: '700', marginBottom: '12px', color: '#fff' },
  featureDesc: { fontSize: '14px', color: 'rgba(255,255,255,0.45)', lineHeight: '1.7', fontWeight: '300' },

  // CTA
  ctaBanner: { position: 'relative', zIndex: 1, padding: '0 24px 100px', maxWidth: '800px', margin: '0 auto' },
  ctaInner: { background: 'linear-gradient(135deg, rgba(13,115,119,0.3), rgba(30,58,95,0.3))', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '24px', padding: '60px 40px', textAlign: 'center', backdropFilter: 'blur(20px)' },
  ctaTitle: { fontFamily: "'Syne', sans-serif", fontSize: '36px', fontWeight: '800', marginBottom: '12px' },
  ctaSub: { color: 'rgba(255,255,255,0.5)', fontSize: '16px', marginBottom: '32px', fontWeight: '300' },
  ctaBtn: { padding: '15px 36px', background: '#e2ff5d', color: '#080c14', border: 'none', borderRadius: '10px', fontSize: '16px', fontWeight: '700', cursor: 'pointer', transition: 'background 0.2s', fontFamily: "'DM Sans', sans-serif" },

  // FOOTER
  footer: { position: 'relative', zIndex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '24px 48px', borderTop: '1px solid rgba(255,255,255,0.05)' },
  footerLogo: { fontFamily: "'Syne', sans-serif", fontWeight: '700', fontSize: '15px', color: 'rgba(255,255,255,0.4)' },
  footerText: { fontSize: '13px', color: 'rgba(255,255,255,0.25)' },
};