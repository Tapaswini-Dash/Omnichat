import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Aurora from '../components/Aurora';
import BorderGlow from "../components/BorderGlow";
import heroVideo from '../assets/11104160-hd_1920_1080_25fps.mp4';
const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800&family=DM+Sans:ital,wght@0,300;0,400;0,500;1,300&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --bg: #0a0800;
    --bg2: #0f0c00;
    --surface: #141000;
    --surface2: #1c1600;
    --border: rgba(255,160,20,0.12);
    --amber: #f59e0b;
    --amber-bright: #fbbf24;
    --amber-dim: rgba(245,158,11,0.15);
    --amber-glow: rgba(245,158,11,0.08);
    --text: #fef3c7;
    --text-muted: rgba(254,243,199,0.45);
    --text-dim: rgba(254,243,199,0.25);
    --font-display: 'Syne', sans-serif;
    --font-body: 'DM Sans', sans-serif;
    --radius: 14px;
    --radius-lg: 22px;
  }

  html { scroll-behavior: smooth; }

  body {
    background: var(--bg);
    color: var(--text);
    font-family: var(--font-body);
    overflow-x: hidden;
    -webkit-font-smoothing: antialiased;
    margin: 0;
    padding: 0;
  }

  /* ── NOISE OVERLAY ── */
  .noise-overlay {
    position: fixed;
    inset: 0;
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E");
    opacity: 0.03;
    pointer-events: none;
    z-index: 9998;
  }

  /* ── NAV (SLIMMER) ── */
  .nav {
    position: fixed;
    top: 0; left: 0; right: 0;
    z-index: 100;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 60px;
    background: rgba(10,8,0,0.6);
    backdrop-filter: blur(16px);
    border-bottom: 1px solid var(--border);
  }
  .nav-logo {
    font-family: var(--font-display);
    font-weight: 700;
    font-size: 1.1rem;
    color: var(--amber-bright);
    letter-spacing: -0.02em;
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .nav-logo-dot {
    width: 5px; height: 5px;
    background: var(--amber);
    border-radius: 50%;
    box-shadow: 0 0 6px var(--amber);
    animation: pulse 2s ease-in-out infinite;
  }
  @keyframes pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.5;transform:scale(0.8)} }
  .nav-links {
    display: flex;
    gap: 28px;
    list-style: none;
  }
  .nav-links a {
    text-decoration: none;
    color: var(--text-muted);
    font-size: 0.8rem;
    font-weight: 400;
    letter-spacing: 0.02em;
    transition: color 0.2s;
  }
  .nav-links a:hover { color: var(--text); }
  .btn-primary {
    background: linear-gradient(135deg, #f59e0b, #d97706);
    color: #0a0800;
    border: none;
    padding: 6px 18px;
    border-radius: 6px;
    font-family: var(--font-display);
    font-weight: 600;
    font-size: 0.75rem;
    cursor: pointer;
    transition: all 0.2s;
    box-shadow: 0 0 16px rgba(245,158,11,0.25);
    letter-spacing: 0.01em;
  }
  .btn-primary:hover {
    transform: translateY(-1px);
    box-shadow: 0 0 24px rgba(245,158,11,0.4);
  }
  .btn-outline {
    background: transparent;
    color: var(--amber);
    border: 1px solid rgba(245,158,11,0.4);
    padding: 6px 18px;
    border-radius: 6px;
    font-family: var(--font-display);
    font-weight: 500;
    font-size: 0.75rem;
    cursor: pointer;
    transition: all 0.2s;
    letter-spacing: 0.01em;
  }
  .btn-outline:hover {
    background: var(--amber-dim);
    border-color: var(--amber);
  }

  /* Floating animation for dashboard mockup */
@keyframes float {
  0% {
    transform: translateY(0px);
  }
  50% {
    transform: translateY(-15px);
  }
  100% {
    transform: translateY(0px);
  }
}

.dashboard-mockup {
  animation: float 5s ease-in-out infinite;
  transition: all 0.3s ease;
}

/* Optional: Add subtle hover effect */
.dashboard-mockup:hover {
  animation-play-state: paused;
  transform: scale(1.01);
  transition: transform 0.3s ease;
}

/* Text reveal animations */
@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes slideInRight {
  from {
    opacity: 0;
    transform: translateX(-30px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

@keyframes scaleIn {
  from {
    opacity: 0;
    transform: scale(0.95);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

@property --angle {
  syntax: '<angle>';
  initial-value: 0deg;
  inherits: false;
}

@keyframes rotateBorder {
  from { --angle: 0deg; }
  to   { --angle: 360deg; }
}
/* Reveal animation classes */
.reveal-text {
  animation: fadeInUp 0.8s cubic-bezier(0.2, 0.9, 0.4, 1.1) forwards;
  opacity: 0;
}

.reveal-delay-1 { animation-delay: 0.1s; }
.reveal-delay-2 { animation-delay: 0.2s; }
.reveal-delay-3 { animation-delay: 0.3s; }
.reveal-delay-4 { animation-delay: 0.4s; }
.reveal-delay-5 { animation-delay: 0.5s; }

/* Stagger children animation */
.stagger-children > * {
  opacity: 0;
  animation: fadeInUp 0.5s cubic-bezier(0.2, 0.9, 0.4, 1.1) forwards;
}

.stagger-children > *:nth-child(1) { animation-delay: 0.1s; }
.stagger-children > *:nth-child(2) { animation-delay: 0.2s; }
.stagger-children > *:nth-child(3) { animation-delay: 0.3s; }
.stagger-children > *:nth-child(4) { animation-delay: 0.4s; }
.stagger-children > *:nth-child(5) { animation-delay: 0.5s; }

/* Letter by letter animation for hero heading */
.hero h1 {
  font-family: var(--font-display);
  font-size: clamp(1.4rem, 2.8vw, 2.4rem);
  font-weight: 700;
  line-height: 1.1;
  letter-spacing: -0.03em;
  max-width: 820px;
  margin-bottom: 12px;
  opacity: 0;
  animation: fadeInUp 0.6s cubic-bezier(0.2, 0.9, 0.4, 1.1) 0.2s forwards;
}



/* Badge reveal */
.hero-badge {
  animation: scaleIn 0.5s ease-out forwards;
  opacity: 0;
}

/* ===== HERO ANIMATIONS ===== */

/* Floating animation for dashboard */
@keyframes float {
  0% {
    transform: translateY(0px);
  }
  50% {
    transform: translateY(-15px);
  }
  100% {
    transform: translateY(0px);
  }
}

.dashboard-mockup {
  animation: float 5s ease-in-out infinite;
  transition: all 0.3s ease;
}

.dashboard-mockup:hover {
  animation-play-state: paused;
  transform: scale(1.01);
  transition: transform 0.3s ease;
}

/* Text reveal animations */
@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes slideInRight {
  from {
    opacity: 0;
    transform: translateX(-30px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

@keyframes scaleIn {
  from {
    opacity: 0;
    transform: scale(0.9);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

/* Reveal animation classes */
.reveal-text {
  animation: fadeInUp 0.8s cubic-bezier(0.2, 0.9, 0.4, 1.1) forwards;
  opacity: 0;
}

/* Stagger children animation */
.stagger-children {
  opacity: 0;
  animation: fadeInUp 0.6s cubic-bezier(0.2, 0.9, 0.4, 1.1) forwards;
}

.stagger-children > * {
  opacity: 0;
  animation: fadeInUp 0.4s cubic-bezier(0.2, 0.9, 0.4, 1.1) forwards;
}

.stagger-children > *:nth-child(1) { animation-delay: 0.1s; }
.stagger-children > *:nth-child(2) { animation-delay: 0.2s; }

/* Specific delays for hero elements */
.hero-badge {
  opacity: 0;
  animation: scaleIn 0.4s ease-out 0s forwards;
}

.hero h1 {
  opacity: 0;
  animation: fadeInUp 0.6s cubic-bezier(0.2, 0.9, 0.4, 1.1) 0.2s forwards;
}

.hero p {
  color: var(--text-muted);
  font-size: 0.82rem;
  max-width: 400px;
  line-height: 1.6;
  margin-bottom: 20px;
  font-weight: 300;
  opacity: 0;
  animation: fadeInUp 0.6s cubic-bezier(0.2, 0.9, 0.4, 1.1) 0.4s forwards;
}

.hero-cta {
  opacity: 0;
  animation: fadeInUp 0.6s cubic-bezier(0.2, 0.9, 0.4, 1.1) 0.6s forwards;
}

.dashboard-mockup {
  opacity: 0;
  animation: float 5s ease-in-out infinite, fadeInUp 0.6s ease-out 0.8s forwards;
}

/* Optional: Letter by letter animation for heading */
@keyframes letterReveal {
  0% {
    opacity: 0;
    transform: translateY(20px);
  }
  100% {
    opacity: 1;
    transform: translateY(0);
  }
}

.hero h1 span {
  display: inline-block;
  animation: letterReveal 0.4s cubic-bezier(0.2, 0.9, 0.4, 1.1) forwards;
  opacity: 0;
}



  /* ── HERO (SLIMMER TYPOGRAPHY) ── */
 .hero {
  position: relative;
  height: 100vh;
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  text-align: left;
  padding: 80px 60px 40px;
  overflow: hidden;
  gap: 40px;
}
  .hero-glow {
    position: absolute;
    top: -10%;
    left: 50%;
    transform: translateX(-50%);
    width: 900px;
    height: 500px;
    background: radial-gradient(ellipse at center, rgba(245,158,11,0.15) 0%, rgba(180,83,9,0.06) 40%, transparent 70%);
    pointer-events: none;
  }
  .hero-glow2 {
    position: absolute;
    bottom: 0;
    left: 50%;
    transform: translateX(-50%);
    width: 600px;
    height: 300px;
    background: radial-gradient(ellipse at center, rgba(245,158,11,0.08) 0%, transparent 70%);
    pointer-events: none;
  }
  .hero-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    background: rgba(245,158,11,0.08);
    border: 1px solid rgba(245,158,11,0.2);
    border-radius: 99px;
    padding: 4px 12px;
    font-size: 0.7rem;
    color: var(--amber);
    margin-bottom: 20px;
    font-weight: 500;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  .hero-badge-dot {
    width: 4px; height: 4px;
    background: var(--amber);
    border-radius: 50%;
    box-shadow: 0 0 5px var(--amber);
    animation: pulse 2s ease-in-out infinite;
  }

  .hero h1 em {
    font-style: italic;
    font-weight: 700;
    background: linear-gradient(135deg, #fbbf24, #f59e0b, #d97706);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

 .hero-cta {
  display: flex;
  gap: 10px;
  align-items: center;
  flex-wrap: wrap;
  margin-bottom: 20px;
}
  .hero-cta .btn-primary { padding: 10px 26px; font-size: 0.85rem; }
  .hero-cta .btn-outline { padding: 10px 26px; font-size: 0.85rem; }

  /* Dashboard mockup */
  .dashboard-mockup {
    position: relative;
    width: 100%;
    max-width: 860px;
    background: linear-gradient(160deg, #1a1400 0%, #0f0c00 100%);
    border: 1px solid rgba(245,158,11,0.2);
    border-radius: 16px;
    overflow: hidden;
    box-shadow: 0 30px 100px rgba(0,0,0,0.6), 0 0 60px rgba(245,158,11,0.05);
  }
  .mockup-bar {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 10px 16px;
    border-bottom: 1px solid var(--border);
    background: rgba(245,158,11,0.03);
  }
  .mockup-dot { width: 8px; height: 8px; border-radius: 50%; }
  .mockup-dot:nth-child(1) { background: #ff5f57; }
  .mockup-dot:nth-child(2) { background: #febc2e; }
  .mockup-dot:nth-child(3) { background: #28c840; }
  .mockup-content {
    display: flex;
    height: 260px;
  }
  .mockup-sidebar {
    width: 180px;
    border-right: 1px solid var(--border);
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    flex-shrink: 0;
  }
  .sidebar-item {
    padding: 6px 10px;
    border-radius: 6px;
    font-size: 0.7rem;
    color: var(--text-muted);
    cursor: pointer;
    transition: all 0.2s;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .sidebar-item.active {
    background: var(--amber-dim);
    color: var(--amber-bright);
    border: 1px solid rgba(245,158,11,0.2);
  }
  .sidebar-icon { font-size: 0.8rem; }
  .mockup-main {
    flex: 1;
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    overflow: hidden;
  }
  .chat-bubble {
    display: flex;
    gap: 8px;
    align-items: flex-start;
  }
  .bubble-avatar {
    width: 24px;height: 24px;
    border-radius: 50%;
    background: linear-gradient(135deg, #f59e0b, #92400e);
    flex-shrink: 0;
    display: flex; align-items: center; justify-content: center;
    font-size: 0.55rem; font-weight: 700; color: #0a0800;
  }
  .bubble-text {
    background: var(--surface2);
    border: 1px solid var(--border);
    border-radius: 4px 10px 10px 10px;
    padding: 6px 10px;
    font-size: 0.68rem;
    color: var(--text-muted);
    line-height: 1.5;
    max-width: 380px;
  }
  .bubble-text.user {
    background: linear-gradient(135deg, rgba(245,158,11,0.12), rgba(217,119,6,0.08));
    border-color: rgba(245,158,11,0.2);
    color: var(--text);
    margin-left: auto;
    border-radius: 10px 4px 10px 10px;
  }
  .chat-bubble.right { flex-direction: row-reverse; }
  .stats-row {
    display: flex;
    gap: 8px;
    margin-top: auto;
  }
  .stat-chip {
    background: var(--surface2);
    border: 1px solid var(--border);
    border-radius: 6px;
    padding: 6px 10px;
    flex: 1;
    text-align: center;
  }
  .stat-chip .val {
    font-family: var(--font-display);
    font-size: 0.9rem;
    font-weight: 600;
    color: var(--amber);
  }
  .stat-chip .lbl { font-size: 0.6rem; color: var(--text-dim); }
  .mockup-glow {
    position: absolute;
    bottom: -20px; left: 50%;
    transform: translateX(-50%);
    width: 600px; height: 200px;
    background: radial-gradient(ellipse, rgba(245,158,11,0.1) 0%, transparent 70%);
    pointer-events: none;
  }

  /* ── SECTION COMMONS (SLIMMER) ── */
  section { padding: 80px 60px; }
  .section-label {
    display: inline-block;
    font-size: 0.65rem;
    font-weight: 600;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--amber);
    margin-bottom: 12px;
    background: var(--amber-dim);
    padding: 3px 12px;
    border-radius: 99px;
    border: 1px solid rgba(245,158,11,0.2);
  }
  .section-title {
    font-family: var(--font-display);
    font-size: clamp(1.8rem, 3.5vw, 2.8rem);
    font-weight: 700;
    letter-spacing: -0.03em;
    line-height: 1.15;
    margin-bottom: 12px;
  }
  .section-title em {
    font-style: italic;
    background: linear-gradient(135deg, #fbbf24, #d97706);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }
  .section-sub {
    color: var(--text-muted);
    font-size: 0.85rem;
    line-height: 1.6;
    max-width: 500px;
    font-weight: 300;
  }
  .section-head { text-align: center; margin-bottom: 48px; }
  .section-head .section-sub { margin: 0 auto; }
  .divider {
    height: 1px;
    background: linear-gradient(90deg, transparent, var(--border), transparent);
    margin: 0 60px;
  }

  /* ── FEATURES (SLIMMER) ── */
  .features { background: transparent; }
  .features-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 16px;
    max-width: 1100px;
    margin: 0 auto;
  }
  .feature-card {
    background: linear-gradient(145deg, #141000, #0f0c00);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding: 24px;
    transition: all 0.3s;
    position: relative;
    overflow: hidden;
  }
  .feature-card::before {
    content: '';
    position: absolute;
    top: 0; left: 0; right: 0;
    height: 1px;
    background: linear-gradient(90deg, transparent, rgba(245,158,11,0.4), transparent);
    opacity: 0;
    transition: opacity 0.3s;
  }
  .feature-card:hover { transform: translateY(-3px); border-color: rgba(245,158,11,0.3); }
  .feature-card:hover::before { opacity: 1; }
  .feature-card.wide { grid-column: span 2; }
  .feature-icon {
    width: 36px; height: 36px;
    background: linear-gradient(135deg, rgba(245,158,11,0.2), rgba(217,119,6,0.1));
    border: 1px solid rgba(245,158,11,0.3);
    border-radius: 10px;
    display: flex; align-items: center; justify-content: center;
    font-size: 1rem;
    margin-bottom: 14px;
  }
  .feature-card h3 {
    font-family: var(--font-display);
    font-size: 0.9rem;
    font-weight: 600;
    margin-bottom: 8px;
    letter-spacing: -0.01em;
  }
  .feature-card p {
    font-size: 0.75rem;
    color: var(--text-muted);
    line-height: 1.6;
    font-weight: 300;
  }

  /* ── HOW IT WORKS (SLIMMER) ── */
  .how { background: transparent; }
  .steps {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0;
    max-width: 1000px;
    margin: 0 auto;
    position: relative;
  }
  .steps::before {
    content: '';
    position: absolute;
    top: 24px;
    left: 15%;
    right: 15%;
    height: 1px;
    background: linear-gradient(90deg, var(--amber), rgba(245,158,11,0.3), var(--amber));
  }
  .step {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    padding: 0 24px;
    position: relative;
  }
  .step-num {
    width: 44px; height: 44px;
    background: linear-gradient(135deg, #f59e0b, #92400e);
    border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    font-family: var(--font-display);
    font-size: 1rem;
    font-weight: 700;
    color: #0a0800;
    margin-bottom: 18px;
    position: relative;
    z-index: 1;
    box-shadow: 0 0 24px rgba(245,158,11,0.35);
  }
  .step h3 {
    font-family: var(--font-display);
    font-size: 0.9rem;
    font-weight: 600;
    margin-bottom: 8px;
    letter-spacing: -0.01em;
  }
  .step p {
    font-size: 0.75rem;
    color: var(--text-muted);
    line-height: 1.6;
    font-weight: 300;
  }

  /* ── TESTIMONIALS (SLIMMER) ── */
  .testimonials { background: transparent; }
  .testimonials-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 16px;
    max-width: 1100px;
    margin: 0 auto;
  }
  .testi-card {
    background: linear-gradient(145deg, #141000, #0f0c00);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding: 22px;
    transition: all 0.3s;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .testi-card:hover { border-color: rgba(245,158,11,0.25); transform: translateY(-2px); }
  .testi-stars { color: var(--amber); font-size: 0.7rem; letter-spacing: 2px; }
  .testi-text {
    font-size: 0.78rem;
    color: var(--text-muted);
    line-height: 1.65;
    font-weight: 300;
    font-style: italic;
    flex: 1;
  }
  .testi-author {
    display: flex;
    align-items: center;
    gap: 10px;
    border-top: 1px solid var(--border);
    padding-top: 12px;
  }
  .testi-avatar {
    width: 30px; height: 30px;
    border-radius: 50%;
    background: linear-gradient(135deg, #f59e0b, #92400e);
    display: flex; align-items: center; justify-content: center;
    font-size: 0.7rem;
    font-weight: 600;
    color: #0a0800;
    flex-shrink: 0;
  }
  .testi-name { font-size: 0.75rem; font-weight: 600; }
  .testi-role { font-size: 0.65rem; color: var(--text-dim); }

  /* ── PRICING (SLIMMER) ── */
  .pricing { background: transparent; }
  .pricing-tabs {
    display: flex;
    gap: 4px;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 99px;
    padding: 3px;
    width: fit-content;
    margin: 0 auto 40px;
  }
  .pricing-tab {
    padding: 6px 18px;
    border-radius: 99px;
    font-size: 0.75rem;
    font-weight: 500;
    cursor: pointer;
    border: none;
    background: transparent;
    color: var(--text-muted);
    transition: all 0.2s;
    font-family: var(--font-body);
  }
  .pricing-tab.active {
    background: var(--amber);
    color: #0a0800;
    font-weight: 600;
  }
  .pricing-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 16px;
    max-width: 960px;
    margin: 0 auto;
    align-items: start;
  }
  .pricing-card {
    background: linear-gradient(145deg, #141000, #0f0c00);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding: 24px;
    transition: all 0.3s;
  }
  .pricing-card.featured {
    background: linear-gradient(145deg, #1c1500, #141000);
    border-color: rgba(245,158,11,0.4);
    box-shadow: 0 0 40px rgba(245,158,11,0.06), inset 0 1px 0 rgba(245,158,11,0.12);
    transform: scale(1.02);
  }
  .pricing-badge {
    background: var(--amber);
    color: #0a0800;
    font-size: 0.6rem;
    font-weight: 700;
    padding: 2px 8px;
    border-radius: 99px;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    display: inline-block;
    margin-bottom: 12px;
  }
  .pricing-name {
    font-family: var(--font-display);
    font-size: 0.9rem;
    font-weight: 600;
    color: var(--text-muted);
    margin-bottom: 8px;
  }
  .pricing-price {
    font-family: var(--font-display);
    font-size: 2.2rem;
    font-weight: 700;
    letter-spacing: -0.04em;
    color: var(--amber-bright);
    line-height: 1;
    margin-bottom: 5px;
  }
  .pricing-price span { font-size: 0.9rem; color: var(--text-muted); font-weight: 400; }
  .pricing-desc { font-size: 0.7rem; color: var(--text-dim); margin-bottom: 20px; }
  .pricing-features { list-style: none; display: flex; flex-direction: column; gap: 8px; margin-bottom: 22px; }
  .pricing-features li { font-size: 0.72rem; color: var(--text-muted); display: flex; align-items: center; gap: 8px; }
  .pricing-features li::before { content: '✓'; color: var(--amber); font-weight: 700; font-size: 0.8rem; flex-shrink: 0; }
  .pricing-features li.muted { color: var(--text-dim); }
  .pricing-features li.muted::before { content: '–'; color: var(--text-dim); }
  .pricing-btn {
    width: 100%;
    padding: 10px;
    border-radius: 8px;
    font-family: var(--font-display);
    font-weight: 600;
    font-size: 0.78rem;
    cursor: pointer;
    transition: all 0.2s;
    letter-spacing: 0.01em;
  }

  /* ── FAQ (SLIMMER) ── */
  .faq { background: transparent; }
  .faq-container {
    max-width: 720px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .faq-item {
    background: linear-gradient(145deg, #141000, #0f0c00);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    overflow: hidden;
    transition: border-color 0.2s;
  }
  .faq-item.open { border-color: rgba(245,158,11,0.3); }
  .faq-q {
    width: 100%;
    background: none;
    border: none;
    padding: 16px 20px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    cursor: pointer;
    text-align: left;
    gap: 12px;
  }
  .faq-q-text {
    font-family: var(--font-display);
    font-size: 0.85rem;
    font-weight: 600;
    color: var(--text);
    letter-spacing: -0.01em;
  }
  .faq-icon {
    color: var(--amber);
    font-size: 1rem;
    flex-shrink: 0;
    transition: transform 0.3s;
    line-height: 1;
  }
  .faq-item.open .faq-icon { transform: rotate(45deg); }
  .faq-a {
    max-height: 0;
    overflow: hidden;
    transition: max-height 0.35s ease;
  }
  .faq-item.open .faq-a { max-height: 180px; }
  .faq-a-inner {
    padding: 0 20px 16px;
    font-size: 0.78rem;
    color: var(--text-muted);
    line-height: 1.65;
    font-weight: 300;
    border-top: 1px solid var(--border);
    padding-top: 14px;
  }

  /* ── CTA BANNER (SLIMMER) ── */
  .cta-section {
    padding: 50px 60px;
    background: transparent;
  }
  .cta-inner {
    background: linear-gradient(135deg, #1c1400 0%, #0f0c00 50%, #1a1000 100%);
    border: 1px solid rgba(245,158,11,0.3);
    border-radius: 24px;
    padding: 60px 60px;
    text-align: center;
    position: relative;
    overflow: hidden;
    max-width: 1100px;
    margin: 0 auto;
    box-shadow: inset 0 0 80px rgba(245,158,11,0.04);
  }
  .cta-glow-l {
    position: absolute;
    top: 50%; left: -100px;
    transform: translateY(-50%);
    width: 400px; height: 400px;
    background: radial-gradient(circle, rgba(245,158,11,0.12) 0%, transparent 70%);
    pointer-events: none;
  }
  .cta-glow-r {
    position: absolute;
    top: 50%; right: -100px;
    transform: translateY(-50%);
    width: 400px; height: 400px;
    background: radial-gradient(circle, rgba(217,119,6,0.1) 0%, transparent 70%);
    pointer-events: none;
  }
  .cta-inner h2 {
    font-family: var(--font-display);
    font-size: clamp(1.8rem, 3.5vw, 2.8rem);
    font-weight: 700;
    letter-spacing: -0.03em;
    line-height: 1.15;
    margin-bottom: 14px;
    position: relative;
    z-index: 1;
  }
  .cta-inner h2 em {
    font-style: italic;
    background: linear-gradient(135deg, #fbbf24, #d97706);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }
  .cta-inner p {
    color: var(--text-muted);
    font-size: 0.85rem;
    margin-bottom: 28px;
    font-weight: 300;
    position: relative;
    z-index: 1;
  }
  .cta-btns {
    display: flex;
    gap: 12px;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    position: relative;
    z-index: 1;
  }
  .cta-btns .btn-primary { padding: 10px 28px; font-size: 0.85rem; }
  .cta-btns .btn-outline { padding: 10px 28px; font-size: 0.85rem; }

  /* ── FOOTER (SLIMMER) ── */
  footer {
    background: transparent;
    border-top: 1px solid var(--border);
    padding: 48px 60px 32px;
  }
  .footer-grid {
    display: grid;
    grid-template-columns: 2fr 1fr 1fr 1fr;
    gap: 40px;
    max-width: 1100px;
    margin: 0 auto 40px;
  }
  .footer-brand p {
    font-size: 0.75rem;
    color: var(--text-dim);
    line-height: 1.6;
    margin-top: 10px;
    max-width: 260px;
    font-weight: 300;
  }
  .footer-col h4 {
    font-family: var(--font-display);
    font-size: 0.7rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--text-muted);
    margin-bottom: 14px;
  }
  .footer-col ul { list-style: none; display: flex; flex-direction: column; gap: 8px; }
  .footer-col a {
    text-decoration: none;
    font-size: 0.75rem;
    color: var(--text-dim);
    transition: color 0.2s;
  }
  .footer-col a:hover { color: var(--amber); }
  .footer-bottom {
    max-width: 1100px;
    margin: 0 auto;
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-top: 1px solid var(--border);
    padding-top: 24px;
  }
  .footer-copy {
    font-size: 0.7rem;
    color: var(--text-dim);
  }
  .footer-socials {
    display: flex;
    gap: 12px;
  }
  .social-link {
    width: 28px; height: 28px;
    background: var(--surface2);
    border: 1px solid var(--border);
    border-radius: 6px;
    display: flex; align-items: center; justify-content: center;
    text-decoration: none;
    font-size: 0.75rem;
    color: var(--text-dim);
    transition: all 0.2s;
  }
  .social-link:hover {
    background: var(--amber-dim);
    border-color: var(--amber);
    color: var(--amber);
  }

  /* Main content wrapper */
  .main-content {
    position: relative;
    z-index: 10;
  }

  @media (max-width: 900px) {
    .nav { padding: 10px 24px; }
    .nav-links { display: none; }
    section { padding: 50px 24px; }
    .features-grid { grid-template-columns: 1fr; }
    .feature-card.wide { grid-column: span 1; }
    .steps { grid-template-columns: 1fr; }
    .steps::before { display: none; }
    .testimonials-grid { grid-template-columns: 1fr; }
    .pricing-grid { grid-template-columns: 1fr; }
    .pricing-card.featured { transform: none; }
    .footer-grid { grid-template-columns: 1fr 1fr; }
    .footer-bottom { flex-direction: column; gap: 12px; }
    .cta-section { padding: 30px 24px; }
    .cta-inner { padding: 40px 24px; }
    .divider { margin: 0 24px; }
    .hero { flex-direction: column !important; text-align: center !important; }
    .hero-cta { justify-content: center !important; }
  }
`;

const features = [
  { icon: "🧠", title: "Intelligent Workflow Orchestration", desc: "Omni analyzes tasks in real-time and intelligently routes, prioritizes and executes them with unmatched precision — eliminating repetitive manual effort.", wide: true },
  { icon: "📡", title: "Adaptive Insight Engine", desc: "Surfaces emerging trends and predicts outcomes before they happen using live data." },
  { icon: "💬", title: "Conversational Automation", desc: "Human-like chat that handles customer queries, internal support and routine communications seamlessly." },
  { icon: "🔗", title: "Seamless Integrations", desc: "Connect instantly to your existing apps — CRMs, ERPs, cloud storage — so OmniChat fits your stack." },
  { icon: "🔁", title: "Continuous Self-Learning", desc: "Models evolve from your patterns, ensuring AI recommendations, keywords and automations keep improving." },
  { icon: "🛡️", title: "Enterprise-Grade Security", desc: "End-to-end encryption, role-based access, and AI-driven threat detection safeguard every byte of your data at all times.", wide: true },
];

const steps = [
  { num: "01", title: "Connect Your Workspace", desc: "Integrate OmniChat with your existing tools and data sources in minutes — no engineering required." },
  { num: "02", title: "Train & Customize", desc: "OmniChat learns your workflows, tone, and preferences to deliver contextually perfect responses." },
  { num: "03", title: "Deploy & Scale", desc: "Go live instantly and watch OmniChat handle thousands of conversations with zero friction." },
];

const testimonials = [
  { stars: 5, text: "OmniChat transformed how our support team operates. Response times dropped by 80% and customer satisfaction scores hit an all-time high.", name: "Sarah Chen", role: "Head of CX, Finloop", initials: "SC" },
  { stars: 5, text: "The adaptive learning is genuinely impressive. It understood our product terminology within days and now handles complex queries better than we expected.", name: "Marcus Webb", role: "CTO, Arklabs", initials: "MW" },
  { stars: 5, text: "We evaluated five AI chat platforms. OmniChat was the only one that felt built for real enterprise workflows rather than just demos.", name: "Priya Nair", role: "VP Operations, NovaTech", initials: "PN" },
  { stars: 5, text: "The integrations are seamless. OmniChat connected to our Salesforce, Notion and Slack in under an hour. It just works.", name: "Tom Rivera", role: "Product Manager, Zephyr", initials: "TR" },
  { stars: 5, text: "Security was our top concern. OmniChat's enterprise controls gave our compliance team everything they needed to sign off fast.", name: "Leila Hassan", role: "CISO, Meridian Bank", initials: "LH" },
  { stars: 5, text: "ROI was visible within the first month. The automation coverage is extraordinary for a platform that takes hours to set up, not weeks.", name: "James Park", role: "Founder, Gridwork", initials: "JP" },
];

const plans = [
  {
    name: "Free Plan",
    price: "$0",
    per: "",
    desc: "Perfect to explore OmniChat",
    features: ["500 messages / month", "1 workspace", "Basic integrations", "Community support"],
    muted: ["Advanced analytics", "Custom AI training", "Priority support"],
    featured: false,
  },
  {
    name: "Pro Plan",
    price: "$16",
    per: "/mo",
    desc: "For growing teams that need more power",
    features: ["Unlimited messages", "Up to 10 users", "All integrations", "Advanced AI models", "Analytics dashboard", "Priority support"],
    muted: [],
    featured: true,
    badge: "Most Popular",
  },
  {
    name: "Enterprise Plan",
    price: "$29",
    per: "/mo",
    desc: "Full control for large organizations",
    features: ["Everything in Pro", "Unlimited users", "Dedicated AI training", "SSO & SAML", "99.9% SLA", "24/7 phone support"],
    muted: [],
    featured: false,
  },
];

const faqs = [
  { q: "How does OmniChat learn my workflow preferences?", a: "OmniChat uses a proprietary adaptive learning engine that analyzes your interaction patterns, language style, and workflow data to continuously refine its responses — improving accuracy and relevance over time without manual tuning." },
  { q: "How does OmniChat improve my workflow?", a: "By orchestrating tasks intelligently across your connected tools, OmniChat reduces context-switching, automates repetitive queries, and surfaces actionable insights — freeing your team to focus on high-value work." },
  { q: "Can I integrate OmniChat into my existing tools?", a: "Yes. OmniChat connects natively with 100+ tools including Slack, Salesforce, Notion, HubSpot, Google Workspace, Jira and more. Custom API integrations are also supported on Pro and Enterprise plans." },
  { q: "How quickly can I see results after using OmniChat?", a: "Most teams report measurable improvements within the first 48–72 hours after setup. Full productivity gains typically compound over 2–4 weeks as the model personalizes to your environment." },
  { q: "Is my data secure with OmniChat?", a: "Absolutely. OmniChat uses end-to-end encryption, role-based access control, SOC 2 Type II compliance, and AI-powered threat detection to ensure your data is always protected at every layer." },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const [billing, setBilling] = useState("monthly");
  const [openFaq, setOpenFaq] = useState(null);
  const [hoveredLink, setHoveredLink] = useState(null);
  return (
    <>
      <style>{styles}</style>

      {/* AURORA BACKGROUND */}
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 0,
        pointerEvents: 'none'
      }}>
        <Aurora
          colorStops={["#df1111", "#f26202", "#ff5429"]}
          blend={0.51}
          amplitude={0.8}
          speed={0.8}
        />
      </div>

      {/* DARK OVERLAY FOR READABILITY */}
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 1,
        pointerEvents: 'none',
        background: 'radial-gradient(circle at center, transparent 30%, rgba(0,0,0,0.35) 100%)'
      }} />

      {/* NOISE OVERLAY */}
      <div className="noise-overlay" />

      {/* MAIN CONTENT */}
      <div className="main-content">
     <nav className="nav" style={{ 
  borderBottom: 'none',
  background: 'transparent', // Make navbar transparent
  backdropFilter: 'none', // Remove blur if any
  backgroundColor: 'transparent', // Ensure no background color
}}>
  {/* Logo */}
  <div className="nav-logo">
    <div className="nav-logo-dot" />
    OmniChat
  </div>
  
  {/* Navigation Links with individual BorderGlow */}
  <ul className="nav-links" style={{ display: 'flex', gap: '28px', listStyle: 'none', margin: 0, padding: 0 }}>
    {["Solutions", "Features", "Pricing", "Blog"].map((link) => (
      <li key={link}>
        <BorderGlow
          borderRadius={8}
          colors={['#ff6b35', '#f7931e', '#ffd700']}
          borderWidth={1}
        >
          <a 
            href={`#${link.toLowerCase()}`}
            style={{
              display: 'inline-block',
              padding: '6px 16px',
              textDecoration: 'none',
              color: 'var(--text-muted)',
              fontSize: '0.8rem',
              fontWeight: 500,
              transition: 'color 0.2s',
              borderRadius: '8px',
              background: 'transparent',
            }}
            onMouseEnter={(e) => e.target.style.color = '#ffd700'}
            onMouseLeave={(e) => e.target.style.color = 'var(--text-muted)'}
          >
            {link}
          </a>
        </BorderGlow>
      </li>
    ))}
  </ul>
  
  {/* Buttons with BorderGlow */}
  <div style={{ display: "flex", gap: 8 }}>
    <BorderGlow borderRadius={6} colors={['#ff6b35', '#f7931e']} borderWidth={1}>
      <button 
        className="btn-outline" 
        style={{ 
          background: 'transparent',
          padding: '6px 18px',
          fontSize: '0.75rem',
        }}
        onClick={() => navigate("/auth")}
      >
        Sign In
      </button>
    </BorderGlow>
    
    <BorderGlow borderRadius={6} colors={['#ff6b35', '#f7931e', '#ffd700']} borderWidth={1}>
      <button className="btn-primary" onClick={() => navigate("/auth")}>Try Free</button>
    </BorderGlow>
  </div>
</nav>
        {/* HERO */}
  <section className="hero" id="solutions">
  <div className="hero-glow" />
  <div className="hero-glow2" />

  {/* LEFT COLUMN */}
  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 16, zIndex: 2 }}>

    <div className="hero-badge" style={{ animationDelay: '0s' }}>
      <div className="hero-badge-dot" />
      Advanced AI. Real Human Impact.
    </div>

    <h1 className="reveal-text" style={{ animationDelay: '0.2s' }}>
      Revolutionize Your<br />
      Workflow With <em>OmniChat</em>
    </h1>

    <p className="reveal-text" style={{ animationDelay: '0.4s' }}>
      Work with AI that learns your preferences and delivers results you never thought possible.
    </p>

    <div className="hero-cta stagger-children" style={{ justifyContent: 'flex-start' }}>
      <button className="btn-primary" onClick={() => navigate("/auth")}>Get Started</button>
      <button className="btn-outline">See How It Works</button>
    </div>

    {/* Stats row */}
    <div style={{ display: 'flex', gap: 20, paddingTop: 8, opacity: 0, animation: 'fadeInUp 0.6s ease 0.6s forwards' }}>
      {[['10k+','Teams onboarded'],['80%','Faster responses'],['4.9★','Satisfaction']].map(([v, l], i) => (
        <div key={l} style={{ display: 'flex', alignItems: 'stretch', gap: 20 }}>
          {i > 0 && <div style={{ width: 1, background: 'rgba(245,158,11,0.15)' }} />}
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', color: 'var(--amber-bright)', fontWeight: 700 }}>{v}</div>
            <div style={{ fontSize: '0.62rem', color: 'var(--text-dim)' }}>{l}</div>
          </div>
        </div>
      ))}
    </div>

  </div>
  {/* END LEFT COLUMN */}

{/* RIGHT COLUMN */}
<div style={{ flex: '1.15', position: 'relative', zIndex: 2, opacity: 0, animation: 'fadeInUp 0.7s ease 0.5s forwards' }}>
  <BorderGlow
    borderRadius={12}
    colors={['#df1111', '#f26202', '#ff5429']}
    borderWidth={1}
    alwaysOn={true}
  >
    <div style={{ position: 'relative', borderRadius: '12px', overflow: 'hidden' }}>
      <video
        src={heroVideo}
        autoPlay muted loop playsInline
        style={{
          width: '100%',
          display: 'block',
          maxHeight: 'calc(100vh - 160px)',
          objectFit: 'cover',
        }}
      />
      <div style={{
        position: 'absolute',
        inset: 0,
        background: `
          linear-gradient(to right, #0a0800 0%, transparent 25%, transparent 75%, #0a0800 100%),
          linear-gradient(to bottom, #0a0800 0%, transparent 15%, transparent 80%, #0a0800 100%)
        `,
        pointerEvents: 'none',
      }} />
    </div>
  </BorderGlow>
</div>

</section>

        <div className="divider" />

        {/* FEATURES */}
        <section className="features" id="features">
          <div className="section-head">
            <div className="section-label">✦ Features</div>
            <h2 className="section-title">Key AI Insights<br />Driving Your <em>Success</em></h2>
            <p className="section-sub">Actionable intelligence that turns complex data into strategic decisions.</p>
          </div>
          <div className="features-grid">
            {features.map(f => (
              <div key={f.title} className={`feature-card ${f.wide ? "wide" : ""}`}>
                <div className="feature-icon">{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="divider" />

        {/* HOW IT WORKS */}
        <section className="how" id="how-it-works">
          <div className="section-head">
            <div className="section-label">✦ How It Works</div>
            <h2 className="section-title">How <em>OmniChat</em><br />Simplifies Complexity</h2>
            <p className="section-sub">Transforming overwhelming workflows into streamlined growth and innovation.</p>
          </div>
          <div className="steps">
            {steps.map(s => (
              <div key={s.num} className="step">
                <div className="step-num">{s.num}</div>
                <h3>{s.title}</h3>
                <p>{s.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="divider" />

        {/* TESTIMONIALS */}
        <section className="testimonials">
          <div className="section-head">
            <div className="section-label">✦ Loved By Teams</div>
            <h2 className="section-title">What Our Users<br />Are <em>Saying</em></h2>
            <p className="section-sub">Thousands of teams trust OmniChat to power their most important conversations.</p>
          </div>
          <div className="testimonials-grid">
            {testimonials.map(t => (
              <div key={t.name} className="testi-card">
                <div className="testi-stars">{"★".repeat(t.stars)}</div>
                <p className="testi-text">"{t.text}"</p>
                <div className="testi-author">
                  <div className="testi-avatar">{t.initials}</div>
                  <div>
                    <div className="testi-name">{t.name}</div>
                    <div className="testi-role">{t.role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="divider" />

        {/* PRICING */}
        <section className="pricing" id="pricing">
          <div className="section-head">
            <div className="section-label">✦ Pricing</div>
            <h2 className="section-title">Intelligent Paths,<br /><em>Infinite</em> Innovation</h2>
            <p className="section-sub">Empower your team with the driver plan built for clarity, scale, and efficiency.</p>
          </div>
          <div className="pricing-tabs">
            {["monthly","yearly"].map(b => (
              <button key={b} className={`pricing-tab ${billing === b ? "active" : ""}`} onClick={() => setBilling(b)}>
                {b.charAt(0).toUpperCase() + b.slice(1)}
                {b === "yearly" && <span style={{ marginLeft: 5, fontSize: "0.6rem", background: "rgba(245,158,11,0.2)", padding: "2px 5px", borderRadius: 99, color: "var(--amber)" }}>Save 20%</span>}
              </button>
            ))}
          </div>
          <div className="pricing-grid">
            {plans.map(plan => (
              <div key={plan.name} className={`pricing-card ${plan.featured ? "featured" : ""}`}>
                {plan.badge && <div className="pricing-badge">{plan.badge}</div>}
                <div className="pricing-name">{plan.name}</div>
                <div className="pricing-price">
                  {billing === "yearly" && plan.price !== "$0" 
                    ? `$${parseInt(plan.price.replace("$","")) * 10}`
                    : plan.price}
                  <span>{plan.per}{billing === "yearly" && plan.price !== "$0" ? "/yr" : ""}</span>
                </div>
                <div className="pricing-desc">{plan.desc}</div>
                <ul className="pricing-features">
                  {plan.features.map(f => <li key={f}>{f}</li>)}
                  {plan.muted.map(f => <li key={f} className="muted">{f}</li>)}
                </ul>
                <button
                  className={`pricing-btn ${plan.featured ? "btn-primary" : "btn-outline"}`}
                  style={plan.featured ? {} : { color: "var(--text-muted)", borderColor: "var(--border)" }}
                >
                  {plan.price === "$0" ? "Get Started Free" : "Get It Now"}
                </button>
              </div>
            ))}
          </div>
        </section>

        <div className="divider" />

        {/* FAQ */}
        <section className="faq">
          <div className="section-head">
            <div className="section-label">✦ FAQ</div>
            <h2 className="section-title">Frequently Asked<br /><em>Questions</em></h2>
            <p className="section-sub">We've got answers to the things you might need to know right away.</p>
          </div>
          <div className="faq-container">
            {faqs.map((f, i) => (
              <div key={i} className={`faq-item ${openFaq === i ? "open" : ""}`}>
                <button className="faq-q" onClick={() => setOpenFaq(openFaq === i ? null : i)}>
                  <span className="faq-q-text">{f.q}</span>
                  <span className="faq-icon">+</span>
                </button>
                <div className="faq-a">
                  <div className="faq-a-inner">{f.a}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <div className="cta-section">
          <div className="cta-inner">
            <div className="cta-glow-l" />
            <div className="cta-glow-r" />
            <div className="section-label" style={{ marginBottom: 16 }}>✦ Get Started</div>
            <h2>Ready To <em>Revolutionize</em><br />Your Workflow?</h2>
            <p>Experience the future of AI-powered productivity. Join thousands already transforming the way they work.</p>
            <div className="cta-btns">
              <button className="btn-primary">Start Free Trial</button>
              <button className="btn-outline">Schedule a Demo</button>
            </div>
          </div>
        </div>

        {/* FOOTER */}
        <footer>
          <div className="footer-grid">
            <div className="footer-brand">
              <div className="nav-logo">
                <div className="nav-logo-dot" />
                OmniChat
              </div>
              <p>Work with AI that learns your preferences and delivers results you never thought possible — at enterprise scale.</p>
            </div>
            {[
              { title: "Product", links: ["Features", "Integrations", "Pricing", "Changelog"] },
              { title: "Company", links: ["About", "Blog", "Careers", "Press"] },
              { title: "Support", links: ["Documentation", "Help Center", "Status", "Contact Us"] },
            ].map(col => (
              <div key={col.title} className="footer-col">
                <h4>{col.title}</h4>
                <ul>{col.links.map(l => <li key={l}><a href="#">{l}</a></li>)}</ul>
              </div>
            ))}
          </div>
          <div className="footer-bottom">
            <div className="footer-copy">© 2026 OmniChat. All rights reserved.</div>
            <div className="footer-socials">
              {["𝕏", "in", "gh", "yt"].map(s => (
                <a key={s} href="#" className="social-link">{s}</a>
              ))}
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}
