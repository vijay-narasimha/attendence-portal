
import React, { useState, useEffect, useRef } from 'react';

import {
  Code2,
  Smartphone,
  Megaphone,
  Monitor,
  Headset,
  Layers,
  Wifi,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
} from 'lucide-react';
import cloverLogo from '../assets/clover.png';
import './login.css';

const services = [
  { label: 'Web Development', icon: Code2 },
  { label: 'App Development', icon: Smartphone },
  { label: 'Digital Marketing', icon: Megaphone },
  { label: 'Custom Software', icon: Monitor },
  { label: 'BPO', icon: Headset },
  { label: 'Domestic', icon: Layers },
  { label: 'International', icon: Wifi },
  { label: 'Designing', icon: Monitor },
];

export default function Login({ login, setLogin, submit, loading = false }) {
  const [showPassword, setShowPassword] = useState(false);

  const bubbleRefs = useRef([]);
  const positions = useRef([]);
  const animationRef = useRef(null);

  useEffect(() => {
    const scene = document.querySelector('.login-scene');
    if (!scene) return;

    const initialize = () => {
      const width = scene.clientWidth;
      const height = scene.clientHeight;
      const card = scene.querySelector('.login-card');

      const cardLeft = card.offsetLeft;
      const cardRight = card.offsetLeft + card.offsetWidth;

      // Split the screen into two movement zones
      const leftZone = {
        minX: 0,
        maxX: Math.max(0, cardLeft - 20),
      };

      const rightZone = {
        minX: Math.min(width, cardRight + 20),
        maxX: width,
      };

      // 4x4 positioning grid
      const grid = [
  { side: 'left', row: 0, col: 0 },
  { side: 'right', row: 0, col: 3 },
  { side: 'left', row: 1, col: 1 },
  { side: 'right', row: 1, col: 2 },
  { side: 'left', row: 2, col: 2 },
  { side: 'right', row: 2, col: 1 },
  { side: 'left', row: 3, col: 3 },
  { side: 'right', row: 3, col: 0 },
];

      positions.current = services.map((_, i) => {
        const el = bubbleRefs.current[i];
        const radius = el
          ? Math.max(el.offsetWidth, el.offsetHeight) / 2
          : 60;
        if (!grid[i]) return null;
        const layout = grid[i];
        const zone = layout.side === 'left' ? leftZone : rightZone;

        const zoneWidth = Math.max(1, zone.maxX - zone.minX);
        const usableWidth = Math.max(1, zoneWidth - radius * 2);

        // Spread initial locations across a 4x4 layout
        const cellWidth = usableWidth / 4;
        const cellHeight = Math.max(1, height - radius * 2) / 4;

        let x =
          zone.minX +
          radius +
          cellWidth * layout.col +
          cellWidth / 2;

        let y =
          radius +
          cellHeight * layout.row +
          cellHeight / 2;

        // Keep initial positions inside the zone
        x = Math.max(zone.minX + radius, Math.min(x, zone.maxX - radius));
        y = Math.max(radius, Math.min(y, height - radius));

        return {
          x,
          y,
          vx: (Math.random() - 0.5) * 1.5,
          vy: (Math.random() - 0.5) * 1.5,
          radius,
          side: layout.side,
          zone,
        };
      });
    };

    initialize();

    const animate = () => {
      const width = scene.clientWidth;
      const height = scene.clientHeight;
      const items = positions.current;

      // Repulsion between bubbles on the same side
      for (let i = 0; i < items.length; i++) {
        for (let j = i + 1; j < items.length; j++) {
          const a = items[i];
          const b = items[j];

          if (a.side !== b.side) continue;

          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const distance = Math.sqrt(dx * dx + dy * dy) || 0.01;
         const minDistance = a.radius + b.radius + 22;

if (distance < minDistance) {
  const nx = dx / distance;
  const ny = dy / distance;
  const overlap = minDistance - distance;
  const force = overlap * 0.025;

            a.vx -= nx * force;
            a.vy -= ny * force;
            b.vx += nx * force;
            b.vy += ny * force;
          }
        }
      }

      items.forEach((p, i) => {
       // Smooth natural drift
p.vx += (Math.random() - 0.5) * 0.008;
p.vy += (Math.random() - 0.5) * 0.008;

// Keep movement smooth
const speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
const maxSpeed = 1.25;

        if (speed > maxSpeed) {
          p.vx = (p.vx / speed) * maxSpeed;
          p.vy = (p.vy / speed) * maxSpeed;
        }

        p.x += p.vx;
        p.y += p.vy;

        // Horizontal zone boundaries
        // Horizontal zone boundaries with extra breathing space
const padding = 12;
const minX = p.zone.minX + p.radius + padding;
const maxX = p.zone.maxX - p.radius - padding;

        if (p.x < minX) {
          p.x = minX;
          p.vx = Math.abs(p.vx);
        }

        if (p.x > maxX) {
          p.x = maxX;
          p.vx = -Math.abs(p.vx);
        }

        // Vertical screen boundaries
        if (p.y - p.radius < 0) {
          p.y = p.radius;
          p.vy = Math.abs(p.vy);
        }

        if (p.y + p.radius > height) {
          p.y = height - p.radius;
          p.vy = -Math.abs(p.vy);
        }

        const el = bubbleRefs.current[i];

        if (el) {
          el.style.transform = `translate(${p.x - p.radius}px, ${p.y - p.radius}px)`;
        }
      });

      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(animationRef.current);
  }, []);

  const handleSubmit = (e) => {
  submit(e);
};

  return (
    <div className="login-scene">
      <div className="login-orbit orbit-one"></div>
      <div className="login-orbit orbit-two"></div>

      {services.map(({ label, icon: Icon }, index) => (
        <div
          key={label}
          ref={(el) => (bubbleRefs.current[index] = el)}
          className="service-bubble"
        >
          <Icon size={28} strokeWidth={1.8} />
          <span>{label}</span>
        </div>
      ))}

     <div className="login-card">
  <div className="login-brand">
    <div className="login-brand-mark">
      <img src={cloverLogo} alt="Pravishree Design Co. Logo" />
    </div>
    <h1>Pravishree Design Co.</h1>
    <span>Workforce suite</span>
  </div>

        <div className="login-heading">
          <h2>Welcome back</h2>
          <p>Sign in to your attendance portal</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="login-input-group">
            <label>Email address</label>
            <div className="login-input-wrapper">
              <Mail size={18} />
              <input
                type="email"
                placeholder="Enter your email"
                value={login.email}
                onChange={(e) =>
                  setLogin({ ...login, email: e.target.value })
                }
                required
              />
            </div>
          </div>

          <div className="login-input-group">
            <label>Password</label>
            <div className="login-input-wrapper">
              <LockKeyhole size={18} />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                value={login.password}
                onChange={(e) =>
                  setLogin({ ...login, password: e.target.value })
                }
                required
              />
              <button
                type="button"
                className="login-password-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button type="submit" className="login-submit" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="login-footer">
          Secure employee access
        </div>
      </div>
    </div>
  );
}
